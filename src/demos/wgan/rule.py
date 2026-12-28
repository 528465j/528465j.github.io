import numpy as np


def frechet(a: np.ndarray, b: np.ndarray) -> float:
    """The sum inside FID, where each row is an image's 2,048 features."""
    gap = a.mean(axis=0) - b.mean(axis=0)
    spread_a = np.cov(a, rowvar=False, bias=True)
    spread_b = np.cov(b, rowvar=False, bias=True)
    # The trace of a matrix's square root is the sum of the square
    # roots of its eigenvalues. Rounding can leave one just below zero.
    roots = np.linalg.eigvals(spread_a @ spread_b).real.clip(min=0) ** 0.5
    return gap @ gap + np.trace(spread_a + spread_b) - 2 * roots.sum()


def held(points: np.ndarray, middles: np.ndarray, close: float) -> np.ndarray:
    """How many points are inside each group."""
    apart = np.linalg.norm(points[:, None] - middles, axis=2)
    return (apart <= close).sum(axis=0)


def good_enough(
    points: np.ndarray, middles: np.ndarray, close: float, limit: float
) -> bool:
    """Every group holds a fifth of its fair share, and enough of
    the points are inside one."""
    inside = held(points, middles, close)
    fair = len(points) / len(middles)
    return bool((inside >= fair / 5).all() and inside.sum() >= limit * len(points))


def stop_at(checks: dict, middles: np.ndarray, close: float, limit: float):
    """The first training step whose points are good enough."""
    good = (s for s, p in checks.items() if good_enough(p, middles, close, limit))
    return min(good, default=None)
