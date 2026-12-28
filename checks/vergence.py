"""Records what the public Vergence repository says, for the demo on its page.

    python checks/vergence.py path/to/vergence          check the files on the page
    python checks/vergence.py path/to/vergence --write  write them again

Needs the packages in the repository's requirements.txt. Runs the committed
code, unchanged, on the sample ledgers and on each change in scenarios.py, and
stops if a difference can't be traced to exactly one cause.
"""

from __future__ import annotations

import ast
import csv
import io
import json
import re
import subprocess
import sys
import tarfile
import tempfile
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
DEMO = HERE / "src" / "demos" / "vergence"
PACKAGE = HERE / "public" / "engines" / "vergence" / "vergence.zip"
NEEDS = ["src", "config", "data", "registry", "LICENSE"]
sys.path.insert(0, str(DEMO))
sys.dont_write_bytecode = True
from scenarios import change  # noqa: E402

# What each change should set off, as (control, account, journal). The amounts
# come from the run, so a new amount or a new difference stops the script.
ADDED = {
    "asis": [],
    "journal": [("DEDUPE", "3000", "J-1010"), ("DEDUPE", "1000", "J-1010"), ("C2", "3000", ""), ("C2", "1000", "")],
    "garble": [("C1", "", "J-1007"), ("C2", "2000", "")],
    "both": [],
}


def git(repo: Path, *args: str) -> bytes:
    return subprocess.run(["git", "-C", str(repo), *args], check=True, capture_output=True).stdout


def call(work: Path, module: str, *args: str) -> tuple[int, str]:
    done = subprocess.run(
        [sys.executable, "-m", f"src.{module}", "--client", "CLIENT_A", *args],
        cwd=work, capture_output=True, text=True, encoding="utf-8",
    )
    return done.returncode, done.stdout + done.stderr


def steady(text: str) -> str:
    """Leave out the parts that differ from one run to the next."""
    text = re.sub(r"RUN-\d{8}T\d{6}Z-[0-9a-f]{6}", "RUN-(date)-(id)", text)
    return re.sub(r"(Duration +: )[\d.]+ s", r"\1(time)", text).rstrip() + "\n"


def planted(work: Path) -> dict[tuple[str, str, str], str]:
    manifest = json.loads((work / "data" / "defects_manifest.json").read_text(encoding="utf-8"))
    causes = {}
    for defect in manifest["defects"]:
        for x in defect["expected_exceptions"]:
            causes[(x["control_id"], x["account_code"] or "", x["journal_id"] or "")] = defect["id"]
    return causes


def record(source: Path, name: str) -> tuple[dict, dict]:
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp) / "vergence"
        with tarfile.open(fileobj=io.BytesIO(git(source, "archive", "HEAD", *NEEDS))) as tar:
            tar.extractall(work, filter="data")
        causes = planted(work) | {key: name for key in ADDED[name]}
        change(name, work / "data")

        held, first = call(work, "run")
        assert held == 2, f"{name}: the first run should stop for a person, not exit {held}"
        queue = json.loads((work / "out" / "review_queue.json").read_text(encoding="utf-8"))
        code, approved = call(work, "approve", "--approve-all")
        assert code == 0, approved
        code, second = call(work, "run")
        assert code == 0, second

        with (work / "out" / "exception_register.csv").open(encoding="utf-8", newline="") as file:
            register = list(csv.DictReader(file))
        log = json.loads((work / "out" / "run_log.json").read_text(encoding="utf-8"))

    found = []
    for x in register:
        key = (x["control_id"], x["account_code"], x["journal_id"])
        assert key in causes, f"{name}: nothing explains {key}"
        found.append({"check": x["control_id"], "value": x["value"], "cause": causes[key], "says": x["evidence"]})
    assert len({(x["control_id"], x["account_code"], x["journal_id"]) for x in register}) == len(register), "a difference is repeated"
    assert {x["cause"] for x in found} == set(causes.values()), f"{name}: a cause set nothing off"
    assert log["control_total_holds"], f"{name}: the row counts don't add up"

    counts = log["counters"]
    run = {
        "received": counts["rows_received"],
        "accepted": counts["rows_accepted"],
        "aside": counts["rows_quarantined"],
        "ledger": counts["gl_lines"],
        "found": found,
        "set_aside": log["quarantine"],
        "says": steady(second),
    }
    gate = {
        "columns": counts["columns_mapped"],
        "waiting": [
            {"file": file, "from": x["source_column"], "to": x["canonical_field"], "confidence": x["confidence"], "why": x["rationale"]}
            for file, block in queue["datasets"].items()
            for x in block["review"]
        ],
        "first": steady(first),
        "approved": steady(approved),
    }
    return run, gate


def control_c2(source: Path) -> str:
    """The ledger to trial balance check, copied out of the repository word for word."""
    text = git(source, "show", "HEAD:src/s4_reconcile.py").decode("utf-8")
    node = next(n for n in ast.parse(text).body if isinstance(n, ast.FunctionDef) and n.name == "control_c2")
    return "\n".join(text.splitlines()[node.lineno - 1 : node.end_lineno]) + "\n"


def main() -> int:
    source = Path(sys.argv[1]).resolve()
    runs, gates = {}, []
    for name in ADDED:
        runs[name], gate = record(source, name)
        gates.append(gate)
    assert all(gate == gates[0] for gate in gates), "the changes should not affect the column names"

    made = {
        DEMO / "runs.json": json.dumps(
            {"commit": git(source, "rev-parse", "HEAD").decode().strip(), "gate": gates[0], "runs": runs}, indent=1, ensure_ascii=False
        ) + "\n",
        DEMO / "rule.py": control_c2(source),
    }
    package = git(source, "archive", "--format=zip", "-9", "HEAD", *NEEDS)

    if "--write" in sys.argv:
        for path, text in made.items():
            path.write_text(text, encoding="utf-8", newline="\n")
        PACKAGE.parent.mkdir(parents=True, exist_ok=True)
        PACKAGE.write_bytes(package)
        print("Wrote", ", ".join(p.name for p in [*made, PACKAGE]))
        return 0

    old = [path.name for path, text in made.items() if not path.is_file() or path.read_text(encoding="utf-8") != text]
    inside = lambda raw: {i.filename: zipfile.ZipFile(io.BytesIO(raw)).read(i) for i in zipfile.ZipFile(io.BytesIO(raw)).infolist()}  # noqa: E731
    if not PACKAGE.is_file() or inside(PACKAGE.read_bytes()) != inside(package):
        old.append(PACKAGE.name)
    print(f"{', '.join(old)}: out of date" if old else "The Vergence page matches the repository.")
    return 1 if old else 0


if __name__ == "__main__":
    sys.exit(main())
