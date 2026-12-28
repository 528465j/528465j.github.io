"""Runs the melanoma page's Python at every cut-off, on every set of images."""

from common import finish, given, rule

page = rule("melanoma")

import numpy as np  # noqa: E402  (after rule(), which says how to install it if it is missing)

different = []
for case in given():
    score, melanoma = np.array(case["score"]), np.array(case["melanoma"], dtype=bool)
    for cutoff, want in enumerate(case["tallies"], start=1):
        if list(page.tally(score, melanoma, cutoff)) != want:
            different.append(f"{case['name']}, cut-off {cutoff}")
    for miss_cost, want in case["cheapest"]:
        if page.cheapest(score, melanoma, miss_cost) != want:
            different.append(f"{case['name']}, a miss worth {miss_cost} checks")
    if abs(page.auc(score, melanoma) - case["auc"]) > 1e-12:
        different.append(f"{case['name']}, AUC")
finish(different)
