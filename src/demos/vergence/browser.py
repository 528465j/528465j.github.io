"""Runs the public Vergence code inside the page. Loaded by live.ts."""

import contextlib
import csv
import importlib
import io
import json
import os
import shutil
import sys
from pathlib import Path

from scenarios import change

HOME = Path("/home/pyodide/vergence")
sys.path.insert(0, str(HOME))


def begin(package: str, name: str) -> None:
    """A fresh copy of the repository, with nothing approved, and one change to its ledgers."""
    shutil.rmtree(HOME, ignore_errors=True)
    shutil.unpack_archive(package, HOME)
    change(name, HOME / "data")
    os.chdir(HOME)


def call(module: str, *args: str) -> str:
    """The same command the README gives, and everything it prints."""
    out = io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
        code = importlib.import_module(f"src.{module}").main(["--client", "CLIENT_A", *args])
    return json.dumps([code, out.getvalue()])


def register() -> str:
    """The differences it wrote down: check, amount and words."""
    with open("out/exception_register.csv", encoding="utf-8", newline="") as file:
        return json.dumps([[x["control_id"], x["value"], x["evidence"]] for x in csv.DictReader(file)])


def mapping() -> str:
    """How many columns came from the record, from rules and from the model."""
    with open("out/run_log.json", encoding="utf-8") as file:
        found = json.load(file)["mapping"]["by_dataset"].values()
    return json.dumps([sum(x[tier] for x in found) for tier in ("tier1", "tier2", "tier3")])
