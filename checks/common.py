"""What the Python checks share. checks/rules.mjs sends each one its cases and reads back the ones that differ.

Each check prints them as JSON. It exits 0 if there are none, 1 if there are some, and 3 if a package is missing.
"""

import importlib
import json
import sys
from pathlib import Path


def rule(demo: str):
    """The Python shown on that demo's page."""
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src" / "demos" / demo))
    try:
        return importlib.import_module("rule")
    except ModuleNotFoundError as missing:
        print(f"{missing.name} is not installed. Run: pip install {missing.name}", file=sys.stderr)
        sys.exit(3)


def given():
    return json.load(sys.stdin)


def finish(different: list) -> None:
    print(json.dumps(different))
    sys.exit(1 if different else 0)
