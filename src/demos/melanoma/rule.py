import numpy as np


def tally(score: np.ndarray, melanoma: np.ndarray, cutoff: int):
    """Flag every image that scores the cut-off or more, then count."""
    flagged = score >= cutoff
    found = int((flagged & melanoma).sum())
    missed = int((~flagged & melanoma).sum())
    needless = int((flagged & ~melanoma).sum())
    return found, missed, needless


def cheapest(score: np.ndarray, melanoma: np.ndarray, miss_cost: int) -> int:
    """The cut-off with the lowest total, counted in needless checks."""

    def cost(cutoff: int) -> int:
        _, missed, needless = tally(score, melanoma, cutoff)
        return missed * miss_cost + needless

    # min() keeps the first of a tie: the lower cut-off, which finds more.
    return min(range(1, 101), key=cost)


def auc(score: np.ndarray, melanoma: np.ndarray) -> float:
    """How often a melanoma outscores a harmless image. A tie is half."""
    ahead = score[melanoma][:, None] - score[~melanoma]
    return float((ahead > 0).mean() + (ahead == 0).mean() / 2)
