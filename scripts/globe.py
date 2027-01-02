"""Squeezes 384 numbers into a place on a globe, for the picture of the vector database in the Azure OpenAI assistant demo.

    python scripts/globe.py

Run it after embed-guides.py. It writes globe.json in src/demos/rag, in under a minute. No three numbers can keep every
distance that 384 can, so it keeps what the picture is about: chunks that the search links stand near each other, and the
three chunks that come closest to a question are the three that stand nearest to it. A test holds it to the second one.
The search on the page never uses these places. It always compares all 384 numbers.
"""

import base64
import json
import sys
from pathlib import Path

import numpy as np

DEMO = Path(__file__).resolve().parent.parent / "src" / "demos" / "rag"
ROOM = 0.27  # No two chunks stand closer than this, in radians, so that their numbers can be read
TURNS = 240
SEEDS = (3, 12)


def unit(rows: np.ndarray) -> np.ndarray:
    return rows / np.linalg.norm(rows, axis=1, keepdims=True)


def linked(alike: np.ndarray) -> np.ndarray:
    """Which chunks the search links: up to four near ones each, in different directions. The page makes the same links."""
    links = np.zeros_like(alike, bool)
    for i, row in enumerate(alike):
        own: list[int] = []
        for j in np.argsort(-row, kind="stable"):
            if j != i and len(own) < 4 and all(row[j] > alike[j, o] for o in own):
                own.append(j)
        links[i, own] = links[own, i] = True
    return links


def spots(at: np.ndarray, best: np.ndarray, chance: np.random.Generator, tries: int) -> tuple[np.ndarray, np.ndarray]:
    """The best place for each question where the chunks stand now, and by how much its best three are the nearest."""
    places = unit(chance.normal(size=(tries, 3)))
    near = places @ at.T
    found, margins = [], []
    for own in best:
        margin = near[:, own].min(axis=1) - np.delete(near, own, axis=1).max(axis=1)
        first = near[:, own[0]] >= near[:, own].max(axis=1)
        i = (np.minimum(margin, 0.06) + 0.02 * first + 0.15 * near[:, own].mean(axis=1)).argmax()
        found.append(places[i])
        margins.append(margin[i])
    return np.array(found), np.array(margins)


def globe(links: np.ndarray, best: np.ndarray, seed: int) -> tuple[float, np.ndarray]:
    chance = np.random.default_rng(seed)
    guide = np.arange(len(links)) // 3
    same = guide[:, None] == guide[None]
    at = unit(unit(chance.normal(size=(guide[-1] + 1, 3)))[guide] + 0.15 * chance.normal(size=(len(links), 3)))
    pull, size = np.zeros_like(at), np.zeros_like(at)
    care = np.ones(len(best))
    kept = (1e9, at)
    for turn in range(TURNS):
        asked = None
        if turn >= 6:
            asked, margins = spots(at, best, chance, 2500)
            care = np.where(margins < 0.03, care * 1.15, np.maximum(1, care * 0.97))
            # Few links that reach far round, and chunks on every side
            apart = np.arccos(np.clip(at @ at.T, -1, 1))[links].mean()
            lean = np.linalg.eigvalsh(at.T @ at / len(at)).max() + np.linalg.norm(at.mean(axis=0))
            score = 10 * (margins <= 0).sum() + apart + 3 * lean - 4 * min(margins.min(), 0.05)
            if score < kept[0]:
                kept = (score, at.copy())
        for _ in range(40):
            near = np.clip(at @ at.T, -0.9999, 0.9999)
            np.fill_diagonal(near, -0.9999)
            far = np.arccos(near)
            # Together: one guide's chunks, and the chunks that are linked. Apart: everything, and most of all what is too close
            slope = np.where(same, 9 * (far - 0.36), 0) + np.where(links & ~same, 1.5 * (far - 0.6), 0)
            slope += -1.5 / (far + 0.05) ** 2 - 60 * np.maximum(0, ROOM - far)
            np.fill_diagonal(slope, 0)
            step = (-slope / np.sqrt(1 - near * near)) @ at
            if asked is not None:
                for q, close in enumerate(asked @ at.T):
                    others = np.setdiff1d(np.arange(len(at)), best[q])
                    low, high = close[best[q]].min(), close[others].max()
                    step[others[close[others] > low - 0.05]] += 5 * care[q] * asked[q]
                    step[best[q][close[best[q]] < high + 0.05]] -= 5 * care[q] * asked[q]
            step -= (step * at).sum(axis=1, keepdims=True) * at
            pull, size = 0.9 * pull + 0.1 * step, 0.99 * size + 0.01 * step**2
            at = unit(at - 0.012 * pull / (np.sqrt(size) + 1e-8))
    return kept


if __name__ == "__main__":
    numbers = json.loads((DEMO / "numbers.json").read_text(encoding="utf-8"))
    vectors = {name: unit(np.frombuffer(base64.b64decode(numbers[name]), np.int8).reshape(-1, numbers["wide"]).astype(float)) for name in ("chunks", "questions")}
    chunks = vectors["chunks"][:-1]  # The last one is the guide that is written later, and it isn't on the globe
    best = np.argsort(-(vectors["questions"] @ chunks.T), axis=1, kind="stable")[:, :3]
    links = linked(chunks @ chunks.T)
    made = []
    for seed in SEEDS:
        made.append(globe(links, best, seed))
        print(f"Seed {seed}: {made[-1][0]:.2f}", flush=True)
    at = min(made, key=lambda x: x[0])[1].round(3)
    asked, margins = spots(unit(at), best, np.random.default_rng(1), 40000)
    print(f"{(margins > 0).sum()} of {len(best)} questions have their best three nearest")
    if (margins <= 0).any():
        sys.exit("Every question should. Try other seeds.")
    places = {"chunks": at.ravel().tolist(), "questions": asked.round(3).ravel().tolist()}
    (DEMO / "globe.json").write_text(json.dumps(places).replace(", ", ",") + "\n", encoding="utf-8")
