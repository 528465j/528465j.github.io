"""Runs the segmentation page's Python on every set of customers."""

from common import finish, given, rule

page = rule("segments")

import numpy as np  # noqa: E402  (after rule(), which says how to install it if it is missing)

sent = given()
customers = [np.array(x, dtype=float) for x in sent["customers"]]
different = []
for case in sent["cases"]:
    raw = customers[case["which"]]
    # The demo works from the average. It changes no distance, but it keeps the numbers small.
    people = page.scale(raw) if case["scaled"] else raw - raw.mean(axis=0)
    name = f"set {case['which']}, {'one scale' if case['scaled'] else 'no scale'}"
    if len(page.segment(people)[1]) != case["stop"]:
        different.append(f"{name}: stops at {len(page.segment(people)[1])} groups, not {case['stop']}")
    for k, (want, explained) in enumerate(zip(case["groups"], case["explained"]), start=1):
        # With nothing to stop it, the rule goes on to the number of groups asked for.
        group, centres, got = page.segment(people, stop=0, most=k)
        place = centres[:, 0].argsort().argsort()
        if not np.array_equal(place[group], want) or abs(got - explained) > 1e-9:
            different.append(f"{name}, {k} groups")
finish(different)
