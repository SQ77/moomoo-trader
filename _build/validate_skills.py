import hashlib
import io
import json
import re
import zipfile
from pathlib import Path
from urllib.parse import unquote

import yaml

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
DIST = ROOT.parent / "dist"

NAME_RE = re.compile(r"^[a-z0-9][a-z0-9_-]*$")
LINK_RE = re.compile(r"!?\[[^\]]*\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")
EXCLUDED = (".git/", ".DS_Store", "__MACOSX", "Thumbs.db", "__pycache__", ".env", ".pyc", ".pyo")
LIMIT = 50 * 1024 * 1024

report = {"skills": [], "errors": [], "warnings": []}


def err(skill, msg):
    report["errors"].append(f"{skill}: {msg}")


def warn(skill, msg):
    report["warnings"].append(f"{skill}: {msg}")


for zip_path in sorted(DIST.glob("*.zip")):
    skill = zip_path.stem
    entry = {"skill": skill, "zip": str(zip_path), "checks": {}, "files": [], "links": []}
    report["skills"].append(entry)

    try:
        zf = zipfile.ZipFile(zip_path)
    except Exception as e:
        err(skill, f"cannot open zip: {e}")
        continue

    with zf:
        bad = zf.testzip()
        if bad:
            err(skill, f"corrupt member: {bad}")
        entry["checks"]["zip_integrity"] = "ok" if not bad else "FAIL"

        infos = zf.infolist()
        names = [i.filename for i in infos]
        if len(names) != len(set(names)):
            err(skill, "duplicate entries in zip")
        entry["checks"]["duplicate_entries"] = "none" if len(names) == len(set(names)) else "FAIL"

        archive_size = zip_path.stat().st_size
        uncompressed = sum(i.file_size for i in infos)
        entry["checks"]["archive_bytes"] = archive_size
        entry["checks"]["uncompressed_bytes"] = uncompressed
        if archive_size > LIMIT:
            err(skill, f"archive exceeds 50 MB: {archive_size}")
        if uncompressed > LIMIT:
            err(skill, f"uncompressed content exceeds 50 MB: {uncompressed}")

        tops = set()
        unsafe = []
        for n in names:
            if "\\" in n or n.startswith("/") or re.match(r"^[A-Za-z]:", n):
                unsafe.append(n)
            parts = n.split("/")
            tops.add(parts[0])
            if ".." in parts:
                unsafe.append(n)
        if unsafe:
            err(skill, f"unsafe paths: {unsafe}")
        entry["checks"]["single_top_dir"] = "ok" if tops == {skill} else f"FAIL {sorted(tops)}"
        if tops != {skill}:
            err(skill, f"top-level dirs {sorted(tops)} != {skill}")

        if f"{skill}/SKILL.md" not in names:
            err(skill, "missing SKILL.md at top level")
            continue

        for n in names:
            low = n.lower()
            for ex in EXCLUDED:
                if ex.lower().strip("/") in low.split("/") or low.endswith(ex.lower()):
                    err(skill, f"excluded entry present: {n}")

        data = zf.read(f"{skill}/SKILL.md")
        try:
            text = data.decode("utf-8")
        except UnicodeDecodeError as e:
            err(skill, f"SKILL.md not UTF-8: {e}")
            continue

        m = re.match(r"^---\r?\n(.*?)\r?\n---\r?\n", text, re.S)
        if not m:
            err(skill, "SKILL.md does not start with YAML frontmatter")
            continue
        try:
            fm = yaml.safe_load(m.group(1))
            if not isinstance(fm, dict):
                raise ValueError("frontmatter is not a mapping")
            entry["checks"]["yaml"] = "ok"
        except Exception as e:
            err(skill, f"YAML parse failed: {e}")
            continue

        name = fm.get("name")
        desc = fm.get("description")
        entry["checks"]["name"] = name
        entry["checks"]["description_length"] = len(desc) if isinstance(desc, str) else None
        if not isinstance(name, str) or not name:
            err(skill, "missing/empty name")
        elif not NAME_RE.fullmatch(name):
            err(skill, f"name fails regex: {name!r}")
        elif len(name) > 64:
            err(skill, f"name > 64 chars: {len(name)}")
        elif name != skill:
            err(skill, f"name {name!r} != folder/zip name {skill!r}")
        if not isinstance(desc, str) or not desc.strip():
            err(skill, "missing/empty description")
        elif len(desc) > 5120:
            err(skill, f"description > 5120 chars: {len(desc)}")
        entry["checks"]["folder_name_match"] = name == skill

        files = [n for n in names if not n.endswith("/")]
        entry["files"] = files
        for n in files:
            info = zf.getinfo(n)
            entry.setdefault("file_sizes", {})[n] = info.file_size

        # local markdown links
        for n in files:
            if not n.lower().endswith(".md"):
                continue
            try:
                md = zf.read(n).decode("utf-8")
            except UnicodeDecodeError as e:
                err(skill, f"{n} not UTF-8: {e}")
                continue
            base = n.rsplit("/", 1)[0]
            for target in LINK_RE.findall(md):
                if target.startswith(("http://", "https://", "mailto:", "#")):
                    continue
                clean = unquote(target.split("#", 1)[0].split("?", 1)[0])
                if not clean:
                    continue
                resolved_parts = []
                for part in (base + "/" + clean).split("/"):
                    if part in ("", "."):
                        continue
                    if part == "..":
                        if resolved_parts:
                            resolved_parts.pop()
                    else:
                        resolved_parts.append(part)
                resolved = "/".join(resolved_parts)
                exists = resolved in names
                entry["links"].append({"in": n, "target": target, "resolves_to": resolved, "exists": exists})
                if not exists:
                    err(skill, f"broken local link in {n}: {target} -> {resolved}")

    entry["checks"]["file_count"] = len(files)

# diff packaged vs originals for SKILL.md and copied refs
report["diffs"] = {}
for skill_md in sorted((SRC / "skills").glob("*/*/SKILL.md")):
    name = skill_md.parent.name
    z = DIST / f"{name}.zip"
    if not z.exists():
        continue
    with zipfile.ZipFile(z) as zf:
        import difflib
        orig = skill_md.read_text(encoding="utf-8").splitlines(keepends=True)
        new = zf.read(f"{name}/SKILL.md").decode("utf-8").splitlines(keepends=True)
        d = list(difflib.unified_diff(orig, new, fromfile=f"orig/{name}/SKILL.md", tofile=f"zip/{name}/SKILL.md"))
        if d:
            report["diffs"][f"{name}/SKILL.md"] = "".join(d)

# ref file diffs
for name in ("moomoo-quote",):
    with zipfile.ZipFile(DIST / f"{name}.zip") as zf:
        import difflib
        orig = (SRC / "docs/websocket-quote-push.md").read_text(encoding="utf-8").splitlines(keepends=True)
        new = zf.read(f"{name}/references/websocket-quote-push.md").decode("utf-8").splitlines(keepends=True)
        d = list(difflib.unified_diff(orig, new, fromfile="orig/docs/websocket-quote-push.md", tofile=f"zip/{name}/references/websocket-quote-push.md"))
        if d:
            report["diffs"][f"{name}/references/websocket-quote-push.md"] = "".join(d)

orig_cli = (SRC / "skills/unusual-skills/references/cli-runtime.md").read_text(encoding="utf-8").splitlines(keepends=True)
for name in ("moomoo-unusual-capital-flows", "moomoo-unusual-derivatives-activity", "moomoo-unusual-technical-signal-alerts"):
    with zipfile.ZipFile(DIST / f"{name}.zip") as zf:
        import difflib
        new = zf.read(f"{name}/references/cli-runtime.md").decode("utf-8").splitlines(keepends=True)
        d = list(difflib.unified_diff(orig_cli, new, fromfile="orig/skills/unusual-skills/references/cli-runtime.md", tofile=f"zip/{name}/references/cli-runtime.md"))
        if d:
            report["diffs"][f"{name}/references/cli-runtime.md"] = "".join(d)

# hash comparison for all untouched files
for skill_md in sorted((SRC / "skills").glob("*/*/SKILL.md")):
    name = skill_md.parent.name
    z = DIST / f"{name}.zip"
    with zipfile.ZipFile(z) as zf:
        for n in zf.namelist():
            rel = n[len(name) + 1:]
            orig_path = skill_md.parent / rel
            if orig_path.exists():
                if hashlib.sha256(orig_path.read_bytes()).hexdigest() != hashlib.sha256(zf.read(n)).hexdigest():
                    report.setdefault("modified_from_original", []).append(n)

print(json.dumps(report, indent=2, ensure_ascii=False))
print("\nERRORS:", len(report["errors"]))
for e in report["errors"]:
    print(" -", e)
print("WARNINGS:", len(report["warnings"]))
for w in report["warnings"]:
    print(" -", w)
