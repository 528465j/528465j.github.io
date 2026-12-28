"""Runs the sparse random projection page's Python on every set of scans, with the demo's own mixes."""

from common import finish, given, rule

page = rule("srp")

import numpy as np  # noqa: E402  (after rule(), which says how to install it if it is missing)

different = []
for case in given():
    scans = np.array(case["scans"], dtype=float)
    mix = np.zeros((len(case["mix"]), scans.shape[1]))
    for number, pixels in enumerate(case["mix"]):
        for pixel, sign in pixels:
            mix[number, pixel] = sign
    before = page.distances(scans)
    for kept, want in case["moved"]:
        after = page.distances(page.shrink(scans, mix, kept))
        if abs(page.nine_in_ten(before, after) - want) > 1e-9:
            different.append(f"{case['name']}, {kept} numbers")
    for limit, want in case["fewest"]:
        if page.fewest(scans, mix, limit / 100) != want:
            different.append(f"{case['name']}, a limit of {limit}%")
    # Its own random draw can't match the demo's, but it must use the same share of pixels, half of them added.
    drawn = page.draw(scans.shape[1], len(mix), seed=1)
    share = 1 / round(scans.shape[1] ** 0.5)
    if abs((drawn != 0).mean() / share - 1) > 0.05 or abs((drawn > 0).mean() / share - 0.5) > 0.03:
        different.append(f"{case['name']}, how many pixels a mix uses")
finish(different)
