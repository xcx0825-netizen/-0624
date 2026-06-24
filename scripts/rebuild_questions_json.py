#!/usr/bin/env python3
from __future__ import annotations

import base64
import gzip
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parents[1]
CHUNK_DIR = BASE_DIR / "data" / "questions_chunks"
OUTPUT_FILE = BASE_DIR / "public" / "questions.json"


def main() -> int:
    chunk_paths = sorted(CHUNK_DIR.glob("part_*.b64"))
    if not chunk_paths:
        raise SystemExit(f"No chunk files found in {CHUNK_DIR}")

    encoded = "".join(path.read_text(encoding="utf-8").strip() for path in chunk_paths)
    compressed = base64.b64decode(encoded.encode("ascii"))
    raw = gzip.decompress(compressed)
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_FILE.write_bytes(raw)
    print(f"Restored {OUTPUT_FILE} from {len(chunk_paths)} chunks")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
