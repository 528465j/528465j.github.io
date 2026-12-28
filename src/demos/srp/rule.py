import numpy as np


def draw(pixels: int, most: int, seed: int) -> np.ndarray:
    """Random mixes: 1 adds a pixel, -1 takes it away, 0 skips it."""
    share = 1 / round(pixels**0.5) / 2
    rng = np.random.default_rng(seed)
    odds = [share, 1 - 2 * share, share]
    return rng.choice([-1, 0, 1], size=(most, pixels), p=odds)


def shrink(scans: np.ndarray, mix: np.ndarray, kept: int) -> np.ndarray:
    """Hold the mix in scipy.sparse for real images, to skip its zeros."""
    every = round(scans.shape[1] ** 0.5)
    return scans @ mix[:kept].T * (every / kept) ** 0.5


def distances(scans: np.ndarray) -> np.ndarray:
    one, two = np.triu_indices(len(scans), k=1)
    return np.linalg.norm(scans[one] - scans[two], axis=1)


def nine_in_ten(before: np.ndarray, after: np.ndarray) -> float:
    """Nine in ten distances moved by this share or less."""
    moved = np.sort(np.abs(after / before - 1))
    return moved[int(0.9 * len(moved)) - 1]


def fewest(scans: np.ndarray, mix: np.ndarray, limit: float):
    """The fewest numbers that hold the limit, there and at every
    higher count. None, if even all of them are too few."""
    before = distances(scans)
    kept = len(mix)
    while kept and (
        nine_in_ten(before, distances(shrink(scans, mix, kept))) <= limit
    ):
        kept -= 1
    return kept + 1 if kept < len(mix) else None
