"""Runs the GA4 page's Python on every date range. Called by checks/rules.mjs, which sends the rows.

Prints the ranges that differ from the demo as JSON. Exits 0 if there are none, 1 if there are some.
"""

import json
import sys
from pathlib import Path

try:
    import pandas as pd
except ImportError:
    print("pandas is not installed. Run: pip install pandas", file=sys.stderr)
    sys.exit(3)

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src" / "demos" / "ga4"))
sys.dont_write_bytecode = True
from rule import rate_pages  # noqa: E402

given = json.load(sys.stdin)
page_days = pd.DataFrame(given["rows"], columns=given["columns"])
different = []
for r in given["ranges"]:
    rated = rate_pages(page_days, r["from"], r["to"])
    got = {
        page: f"{sessions} {group} {'yes' if clicked else 'no'}"
        for page, sessions, group, clicked in zip(rated.index, rated["sessions"], rated["page_group"], rated["well_clicked"])
    }
    if got != r["pages"]:
        different.append(f"{r['from']} to {r['to']}")
print(json.dumps(different))
sys.exit(1 if different else 0)
