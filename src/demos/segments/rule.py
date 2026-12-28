import numpy as np


def scale(customers: np.ndarray) -> np.ndarray:
    """Years and dollars, each in its own standard deviation."""
    return (customers - customers.mean(axis=0)) / customers.std(axis=0)


def distance(people: np.ndarray, centres: np.ndarray) -> np.ndarray:
    """Squared distance from every person to every centre."""
    return ((people[:, None] - centres) ** 2).sum(axis=2)


def settle(people: np.ndarray, centres: np.ndarray):
    """K-means: join the nearest centre, move it to the middle, repeat."""
    while True:
        apart = distance(people, centres)
        group = apart.argmin(axis=1)
        moved = np.array(
            [people[group == g].mean(axis=0) for g in range(len(centres))]
        )
        if np.array_equal(moved, centres):
            return group, centres, apart.min(axis=1)
        centres = moved


def segment(people: np.ndarray, stop: float = 0.05, most: int = 10):
    """Add groups until one more would explain too little."""
    group, centres, near = settle(people, people[:1])
    everything = near.sum()
    while len(centres) < most:
        # Start the next group where it would cut the distances most.
        tries = people[::5]
        saved = np.maximum(near[:, None] - distance(people, tries), 0)
        start = tries[saved.sum(axis=0).argmax()]
        trial = settle(people, np.vstack([centres, start]))
        if (near.sum() - trial[2].sum()) / everything < stop:
            break
        group, centres, near = trial
    return group, centres, 1 - near.sum() / everything


# group, centres, explained = segment(scale(age_and_income))
