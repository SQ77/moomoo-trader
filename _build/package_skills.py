import json
import os
import re
import shutil
import sys
import zipfile
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
STAGE = ROOT / "stage"
DIST = ROOT.parent / "dist"

EXCLUDE_NAMES = {".git", ".DS_Store", "__MACOSX", "Thumbs.db", "__pycache__", ".env"}
EXCLUDE_SUFFIXES = {".pyc", ".pyo"}

HUB_BLOB = "https://github.com/MoomooOpen/moomoo-agent-hub/blob/main/docs/"
FUTU_BLOB = "https://github.com/MoomooOpen/futu-agent-hub/blob/main/docs/"


def copy_tree(src: Path, dst: Path) -> None:
    dst.mkdir(parents=True, exist_ok=True)
    for entry in src.iterdir():
        if entry.name in EXCLUDE_NAMES or entry.suffix in EXCLUDE_SUFFIXES:
            continue
        if entry.is_dir():
            copy_tree(entry, dst / entry.name)
        elif entry.is_file():
            shutil.copy2(entry, dst / entry.name)


def replace_exact(path: Path, replacements: list[tuple[str, str]]) -> None:
    raw = path.read_bytes()
    text = raw.decode("utf-8")
    for old, new in replacements:
        if old not in text:
            raise SystemExit(f"EXPECTED STRING MISSING in {path}: {old!r}")
        text = text.replace(old, new)
    if text.encode("utf-8") != raw:
        path.write_bytes(text.encode("utf-8"))


def build() -> None:
    if STAGE.exists():
        shutil.rmtree(STAGE)
    STAGE.mkdir()
    DIST.mkdir(exist_ok=True)

    unusual_shared = SRC / "skills/unusual-skills/references/cli-runtime.md"
    websocket_shared = SRC / "docs/websocket-quote-push.md"

    results = []
    for skill_md in sorted((SRC / "skills").glob("*/*/SKILL.md")):
        src_dir = skill_md.parent
        text = skill_md.read_text(encoding="utf-8")
        fm = yaml.safe_load(re.match(r"^---\r?\n(.*?)\r?\n---\r?\n", text, re.S).group(1))
        name = fm["name"]

        dst_dir = STAGE / name
        copy_tree(src_dir, dst_dir)
        injected = []

        if name.startswith("moomoo-unusual-"):
            ref_dir = dst_dir / "references"
            ref_dir.mkdir(exist_ok=True)
            dst_ref = ref_dir / "cli-runtime.md"
            shutil.copy2(unusual_shared, dst_ref)
            injected.append(str(dst_ref.relative_to(dst_dir)))
            replace_exact(
                dst_dir / "SKILL.md",
                [("[CLI runtime](../references/cli-runtime.md)",
                  "[CLI runtime](references/cli-runtime.md)")],
            )
            replace_exact(
                dst_ref,
                [("see `docs/migration-gaps-and-rest-api.md`",
                  f"see [migration-gaps-and-rest-api.md]({HUB_BLOB}migration-gaps-and-rest-api.md)")],
            )
            if name == "moomoo-unusual-technical-signal-alerts":
                replace_exact(
                    dst_dir / "SKILL.md",
                    [("see repo `docs/migration-gaps-and-rest-api.md`",
                      f"see [migration-gaps-and-rest-api.md]({HUB_BLOB}migration-gaps-and-rest-api.md)")],
                )

        if name == "moomoo-quote":
            ref_dir = dst_dir / "references"
            ref_dir.mkdir(exist_ok=True)
            dst_doc = ref_dir / "websocket-quote-push.md"
            shutil.copy2(websocket_shared, dst_doc)
            injected.append(str(dst_doc.relative_to(dst_dir)))
            replace_exact(
                dst_dir / "SKILL.md",
                [("[websocket-quote-push.md](../../../../docs/websocket-quote-push.md)",
                  "[websocket-quote-push.md](references/websocket-quote-push.md)")],
            )
            replace_exact(
                dst_dir / "references/websocket-push.md",
                [("[`docs/websocket-quote-push.md`](../../../../docs/websocket-quote-push.md)",
                  "[websocket-quote-push.md](websocket-quote-push.md)")],
            )
            replace_exact(
                dst_doc,
                [
                    ("[Futu hub guide](../futu-agent-hub/docs/websocket-quote-push.md)",
                     f"[Futu hub guide]({FUTU_BLOB}websocket-quote-push.md)"),
                    ("[upgrade-from-opend.md](./upgrade-from-opend.md)",
                     f"[upgrade-from-opend.md]({HUB_BLOB}upgrade-from-opend.md)"),
                    ("[migration-gaps-and-rest-api.md](./migration-gaps-and-rest-api.md)",
                     f"[migration-gaps-and-rest-api.md]({HUB_BLOB}migration-gaps-and-rest-api.md)"),
                ],
            )

        zip_path = DIST / f"{name}.zip"
        if zip_path.exists():
            zip_path.unlink()
        with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
            for path in sorted(dst_dir.rglob("*")):
                if path.is_file():
                    arcname = f"{name}/{path.relative_to(dst_dir).as_posix()}"
                    zf.write(path, arcname)

        results.append({"name": name, "zip": str(zip_path), "injected": injected})

    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    build()
