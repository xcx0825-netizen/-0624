# 医师定期考核刷题网页应用

一个基于 React + Vite + TypeScript + Tailwind CSS 的本地刷题应用，支持题库解析、顺序刷题、随机刷题、模拟考试、错题本、收藏题、搜索、导出/导入学习记录。

## 项目特点

- 从当前目录的 `.docx` 题库自动解析生成 `public/questions.json`
- 题目、错题、收藏、考试记录全部保存在 `localStorage`
- 支持手机端和电脑端浏览
- 支持顺序刷题、随机刷题、模拟考试、错题本、收藏题、搜索题目

## 环境要求

- Node.js
- Python 3
- 建议使用内置的 Codex 工作区运行时或本机已安装环境

## 安装依赖

```bash
npm install
```

如果你的环境没有 `npm`，也可以用 `pnpm install`，但本项目脚本仍按 `npm run ...` 方式使用。

## 解析 Word 题库

```bash
python scripts/parse_docx_to_json.py
```

脚本会自动查找当前目录下的 `.docx` 文件，生成：

- `public/questions.json`
- `parse_report.md`

## 本地运行

```bash
npm run dev
```

## 构建

```bash
npm run build
```

## 预览构建结果

```bash
npm run preview
```

## 如何重新替换题库

1. 将新的 `.docx` 题库文件放到项目根目录或子目录。
2. 运行：

```bash
python scripts/parse_docx_to_json.py
```

3. 刷新页面即可加载新的 `public/questions.json`。

## 如何部署到 Vercel

1. 将项目推到 GitHub。
2. 在 Vercel 新建项目并导入仓库。
3. 构建命令填写：`npm run build`
4. 输出目录填写：`dist`
5. 部署完成后即可访问。

## 如何部署到 GitHub Pages

1. 仓库根目录已经包含 `.github/workflows/deploy-pages.yml`。
2. 把项目推送到 GitHub 的 `main` 或 `master` 分支。
3. 在 GitHub 仓库设置里打开 `Settings -> Pages -> Build and deployment -> Source -> GitHub Actions`。
4. 每次推送后，GitHub Actions 会自动运行：
   - 先把题库分片还原成 `public/questions.json`
   - 构建前端
   - 发布到 GitHub Pages
5. 如果你重新解析了题库，先在本地运行 `python scripts/parse_docx_to_json.py`，再把更新后的题库分片同步到仓库。
6. 由于项目使用了相对路径构建，适合部署到 `https://<username>.github.io/<repo>/`。

如果你后续把仓库改成自定义域名，记得同步调整 Pages 配置。

## 常见问题

### 题库解析数量不对怎么办？

- 检查 `.docx` 是否被正确放在当前项目目录。
- 检查文档是否存在非常规表格、文本框或大量图片化文字。
- 运行 `python scripts/parse_docx_to_json.py` 后查看 `parse_report.md`。

### 页面没有题目怎么办？

- 先确认 `public/questions.json` 是否存在。
- 再确认已经执行过题库解析脚本。
- 如果浏览器缓存了旧数据，建议刷新页面或清空缓存。

### 如何清空学习记录？

- 在首页点击“清空学习记录”。
- 所有答题、错题、收藏和考试历史都会被重置。

### 如何备份学习记录？

- 在首页点击“导出学习记录”。
- 会下载一个 JSON 文件，后续可通过“导入学习记录”恢复。

## 目录说明

- `scripts/parse_docx_to_json.py`：解析 Word 题库并生成 JSON
- `public/questions.json`：题库数据
- `src/`：前端页面、组件和工具函数
