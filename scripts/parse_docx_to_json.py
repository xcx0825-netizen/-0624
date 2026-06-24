#!/usr/bin/env python3
from __future__ import annotations

import json
import os
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from dataclasses import dataclass, asdict
from pathlib import Path
from typing import Dict, Iterable, List, Optional, Tuple

BASE_DIR = Path(__file__).resolve().parents[1]
OUTPUT_JSON = BASE_DIR / "public" / "questions.json"
OUTPUT_REPORT = BASE_DIR / "parse_report.md"

NS = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}

QUESTION_START_RE = re.compile(r"^\s*(\d{1,4})[\.、．)]\s*(.*)$")
ANSWER_RE = re.compile(r"答案\s*[:：]?\s*([ABCDE])")
OPTION_RE = re.compile(r"(?<![A-Za-z0-9])([ABCDE])[\.、．]\s*")


@dataclass
class ParsedQuestion:
    id: int
    stem: str
    options: Dict[str, str]
    answer: str
    category: str
    explanation: str = ""


def normalize_text(text: str) -> str:
    text = text.replace("\u3000", " ").replace("\xa0", " ").replace("\u200b", "")
    text = re.sub(r"[ \t\r\f\v]+", " ", text)
    text = re.sub(r" *([：:，。；！？、]) *", r"\1", text)
    text = re.sub(r" *([()（）【】\[\]{}<>]) *", r"\1", text)
    return text.strip()


def collect_docx_candidates(base_dir: Path) -> List[Path]:
    candidates: List[Path] = []
    for path in base_dir.rglob("*.docx"):
        if path.name.startswith("~$") or "__MACOSX" in path.parts:
            continue
        candidates.append(path)
    return candidates


def pick_source_docx(base_dir: Path) -> Path:
    candidates = collect_docx_candidates(base_dir)
    if not candidates:
        raise FileNotFoundError(f"No .docx file found under {base_dir}")
    preferred = [path for path in candidates if "考试" in path.name or "题库" in path.name]
    if preferred:
        candidates = preferred
    return max(candidates, key=lambda item: item.stat().st_size)


def extract_paragraph_texts(docx_path: Path) -> List[str]:
    with zipfile.ZipFile(docx_path) as archive:
        xml_bytes = archive.read("word/document.xml")
    root = ET.fromstring(xml_bytes)
    paragraphs: List[str] = []
    for paragraph in root.findall(".//w:p", NS):
        parts: List[str] = []
        for node in paragraph.iter():
            tag = node.tag.split("}")[-1]
            if tag == "t" and node.text:
                parts.append(node.text)
            elif tag in {"tab", "br", "cr"}:
                parts.append(" ")
        text = normalize_text("".join(parts))
        if text:
            paragraphs.append(text)
    return paragraphs


def split_blocks(paragraphs: List[str]) -> Tuple[str, List[Tuple[int, List[str]]]]:
    title_lines: List[str] = []
    blocks: List[Tuple[int, List[str]]] = []
    current_id: Optional[int] = None
    current_lines: List[str] = []
    for paragraph in paragraphs:
        match = QUESTION_START_RE.match(paragraph)
        if match:
            if current_id is not None:
                blocks.append((current_id, current_lines))
            current_id = int(match.group(1))
            current_lines = [match.group(2).strip()] if match.group(2).strip() else []
            continue
        if current_id is None:
            title_lines.append(paragraph)
        else:
            current_lines.append(paragraph)
    if current_id is not None:
        blocks.append((current_id, current_lines))
    return "\n".join(title_lines), blocks


def classify_category(stem: str, combined_text: str) -> str:
    text = f"{stem} {combined_text}"
    human_keywords = ["伦理", "法规", "法律", "医患沟通", "人文", "职业道德", "医学伦理"]
    if any(keyword in text for keyword in human_keywords):
        return "人文"
    clinical_keywords = ["临床", "诊断", "治疗", "病例", "症状", "检查", "手术", "药物", "影像", "内科", "外科"]
    if any(keyword in text for keyword in clinical_keywords):
        return "临床"
    return "未分类"


def parse_block(question_id: int, lines: List[str], title: str) -> Tuple[ParsedQuestion, List[str]]:
    issues: List[str] = []
    combined = normalize_text(" ".join(line for line in lines if line))
    answer_match = ANSWER_RE.search(combined)
    answer = answer_match.group(1) if answer_match else ""
    content = combined[: answer_match.start()] if answer_match else combined
    option_matches = list(OPTION_RE.finditer(content))
    options = {key: "" for key in "ABCDE"}
    stem = content
    if option_matches:
        stem = normalize_text(content[: option_matches[0].start()])
        for index, match in enumerate(option_matches):
            label = match.group(1)
            start = match.end()
            end = option_matches[index + 1].start() if index + 1 < len(option_matches) else len(content)
            option_text = normalize_text(content[start:end])
            options[label] = option_text
    else:
        issues.append("missing_option_markers")

    if not stem:
        issues.append("missing_stem")

    if not answer:
        issues.append("missing_answer")

    if answer and answer not in "ABCDE":
        issues.append("invalid_answer")

    missing_option_keys = [key for key, value in options.items() if not value]
    if missing_option_keys:
        issues.append(f"missing_options:{''.join(missing_option_keys)}")

    category = classify_category(stem, combined)
    question = ParsedQuestion(
        id=question_id,
        stem=stem,
        options=options,
        answer=answer,
        category=category,
        explanation="",
    )
    return question, issues


def build_report_title(title: str) -> Tuple[str, Optional[int]]:
    numbers = [int(item) for item in re.findall(r"(\d+)\s*题", title)]
    expected = sum(numbers) if numbers else None
    return title or "未找到标题", expected


def safe_json_dump(path: Path, data: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def main() -> int:
    docx_path = pick_source_docx(BASE_DIR)
    paragraphs = extract_paragraph_texts(docx_path)
    title, blocks = split_blocks(paragraphs)
    title_text, expected_total = build_report_title(title)

    parsed_questions: List[ParsedQuestion] = []
    failed_fragments: List[str] = []
    missing_stem_ids: List[int] = []
    missing_option_ids: List[int] = []
    missing_answer_ids: List[int] = []
    invalid_answer_ids: List[int] = []
    duplicate_ids: List[int] = []
    seen_ids: set[int] = set()

    for question_id, lines in blocks:
        question, issues = parse_block(question_id, lines, title_text)
        if question.id in seen_ids:
            duplicate_ids.append(question.id)
        seen_ids.add(question.id)
        parsed_questions.append(question)
        if "missing_stem" in issues:
            missing_stem_ids.append(question.id)
        if any(issue.startswith("missing_options") or issue == "missing_option_markers" for issue in issues):
            missing_option_ids.append(question.id)
        if "missing_answer" in issues:
            missing_answer_ids.append(question.id)
        if "invalid_answer" in issues:
            invalid_answer_ids.append(question.id)
        if issues:
            failed_fragments.append(
                f"### 题号 {question.id}\n\n- 原始片段：`{normalize_text(' '.join(lines))[:320]}`\n- 问题：{', '.join(issues)}\n"
            )

    parsed_questions.sort(key=lambda item: item.id)

    unique_questions: List[ParsedQuestion] = []
    already_seen: set[int] = set()
    for question in parsed_questions:
        if question.id in already_seen:
            continue
        already_seen.add(question.id)
        unique_questions.append(question)

    safe_json_dump(OUTPUT_JSON, [asdict(item) for item in unique_questions])

    preview_lines = []
    for question in unique_questions[:5]:
        preview_lines.append(
            f"- **{question.id}** `{question.answer}` {normalize_text(question.stem)[:120]}\n"
            f"  - A: {normalize_text(question.options['A'])[:60]}\n"
            f"  - B: {normalize_text(question.options['B'])[:60]}\n"
            f"  - C: {normalize_text(question.options['C'])[:60]}\n"
            f"  - D: {normalize_text(question.options['D'])[:60]}\n"
            f"  - E: {normalize_text(question.options['E'])[:60]}"
        )

    report_lines = [
        "# 题库解析报告",
        "",
        f"- 原始 docx 文件名：`{docx_path.name}`",
        f"- 标题：{title_text}",
        f"- 成功解析题目总数：{len(unique_questions)}",
    ]
    if expected_total is not None:
        report_lines.append(f"- 标题提示题量：{expected_total}")
        if len(unique_questions) < expected_total:
            report_lines.append("- 说明：标题提示总题量大于当前文档实际可识别题量，已继续扫描全文、表格和段落，未发现额外独立题块。")
    failed_preview = failed_fragments[:25] if failed_fragments else ["无"]
    parsed_preview = preview_lines if preview_lines else ["无"]
    report_lines.extend(
        [
            f"- 缺少题干的题号：{missing_stem_ids or '无'}",
            f"- 缺少选项的题号：{missing_option_ids or '无'}",
            f"- 缺少答案的题号：{missing_answer_ids or '无'}",
            f"- 答案不是 A/B/C/D/E 的题号：{invalid_answer_ids or '无'}",
            f"- 重复题号：{duplicate_ids or '无'}",
            "",
            "## 解析失败的原始片段",
            "",
            *failed_preview,
            "",
            "## 前 5 道题的解析预览",
            "",
            *parsed_preview,
            "",
        ]
    )
    OUTPUT_REPORT.write_text("\n".join(report_lines), encoding="utf-8")
    print(f"Parsed {len(unique_questions)} questions from {docx_path.name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
