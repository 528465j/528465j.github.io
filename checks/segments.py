"""Runs the segmentation page's Python on every set of customers. Called by checks/rules.mjs, which sends them.

Prints the cases that differ from the demo as JSON. Exits 0 if there are none, 1 if there are some.
"""

import json
import sys
from pathlib import Path

try:
    import numpy as np
except ImportError:
    print("numpy is not installed. Run: pip install numpy", file=sys.stderr)
    sys.exit(3)

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src" / "demos" / "segments"))
sys.dont_write_bytecode = True
from rule import scale, segment  # noqa: E402

given = json.load(sys.stdin)
customers = [np.array(x, dtype=float) for x in given["customers"]]
different = []
for case in given["cases"]:
    raw = customers[case["which"]]
    # The demo works from the average. It changes no distance, but it keeps the numbers small.
    people = scale(raw) if case["scaled"] else raw - raw.mean(axis=0)
    name = f"set {case['which']}, {'one scale' if case['scaled'] else 'no scale'}"
    if len(segment(people)[1]) != case["stop"]:
        different.append(f"{name}: stops at {len(segment(people)[1])} groups, not {case['stop']}")
    for k, (want, explained) in enumerate(zip(case["groups"], case["explained"]), start=1):
        # With nothing to stop it, the rule goes on to the number of groups asked for.
        group, centres, got = segment(people, stop=0, most=k)
        place = centres[:, 0].argsort().argsort()
        if not np.array_equal(place[group], want) or abs(got - explained) > 1e-9:
            different.append(f"{name}, {k} groups")
print(json.dumps(different))
sys.exit(1 if different else 0)
