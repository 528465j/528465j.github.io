"""Runs the Wasserstein GAN page's Python on every set of points the models made."""

from common import finish, given, rule

page = rule("wgan")

import numpy as np  # noqa: E402  (after rule(), which says how to install it if it is missing)

case = given()
real, middles, close = np.array(case["real"]), np.array(case["middles"]), case["close"]
different = []
for run in case["runs"]:
    checks = {step: np.array(points) for step, points in run["points"]}
    for (step, points), want in zip(checks.items(), run["judged"]):
        name = f"{run['name']}, step {step}"
        if abs(page.frechet(points, real) - want["score"]) > 1e-6:
            different.append(f"{name}: the score")
        if page.held(points, middles, close).tolist() != want["counts"]:
            different.append(f"{name}: the points in each group")
    for limit, want in run["stops"]:
        if page.stop_at(checks, middles, close, limit / 100) != want:
            different.append(f"{run['name']}, a limit of {limit}%")
finish(different)
