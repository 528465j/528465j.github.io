"""Matches every chunk of the made-up guides with every question, for the Azure OpenAI assistant demo.

    pip install numpy onnxruntime "tokenizers<1"
    python scripts/embed-guides.py

It writes scores.json and numbers.json in src/demos/rag, in under a minute. The site only reads those files, so nothing
here runs when the site is built. Run it again after any change to guides.json or questions.json in that folder, and once
more after scripts/record-answers.mjs: it scores every recorded answer against the one that a person checked.

The model is all-MiniLM-L6-v2 (Apache 2.0), in the copy that the Chroma database publishes. The first run downloads it,
83 MB, and checks it against the checksum in Chroma's own code. The real assistant used Azure OpenAI.
"""

import base64
import hashlib
import json
import sys
import tarfile
import urllib.request
from pathlib import Path

import numpy as np

DEMO = Path(__file__).resolve().parent.parent / "src" / "demos" / "rag"
sys.path.insert(0, str(DEMO))
from embed import closeness, embed, load  # noqa: E402  (it sits beside the demo)
from rule import cut  # noqa: E402

MODEL = "https://chroma-onnx-models.s3.amazonaws.com/all-MiniLM-L6-v2/onnx.tar.gz"
CHECKSUM = "913d7300ceae3b2dbc2c50d1de4baacab4be7b9380491c27fab7418616a16ec3"
KEPT = Path.home() / ".cache" / "guide-embeddings"
LENGTHS = range(20, 151, 10)
SHARES = (0, 10, 20)
# How many chunks are kept for each question, best first. The page never reads more than five, and last year's may be among them.
DEPTH = 12
# The demonstration at the top of the page cuts the guides one way.
LENGTH, SHARE = 60, 20


def fetch() -> str:
    """The model's folder, downloaded once and never opened unless it is the file it should be."""
    folder = KEPT / "onnx"
    if not folder.exists():
        KEPT.mkdir(parents=True, exist_ok=True)
        archive = KEPT / "onnx.tar.gz"
        urllib.request.urlretrieve(MODEL, archive)
        if hashlib.sha256(archive.read_bytes()).hexdigest() != CHECKSUM:
            archive.unlink()
            sys.exit("The download is not the file that was expected, so it was deleted.")
        with tarfile.open(archive) as files:
            files.extractall(KEPT, filter="data")
    return str(folder)


def chunks(pages: list[dict], length: int, share: int) -> list[str]:
    """Each page cut on its own, with its name in front of every chunk."""
    texts = []
    for page in pages:
        words = page["text"].split()
        texts += [f"{page['title']}. {' '.join(words[first:last + 1])}" for first, last in cut(0, len(words) - 1, length, share)]
    return texts


def packed(numbers: np.ndarray) -> str:
    return base64.b64encode(numbers.tobytes()).decode()


def signed(rows: np.ndarray) -> np.ndarray:
    """A signed byte for each number, with the largest in its row as 127."""
    return np.round(rows / np.abs(rows).max(axis=1, keepdims=True) * 127).astype(np.int8)


def leaders(asked: np.ndarray, rows: np.ndarray) -> np.ndarray:
    """For each question, the chunks that come closest, best first: a byte for the chunk and two for its score. In a tie, the earlier one."""
    scores = np.round(closeness(asked, rows).clip(0, 1) * 65535).astype(int)
    order = np.argsort(-scores, axis=1, kind="stable")[:, :DEPTH]
    close = np.take_along_axis(scores, order, axis=1)
    return np.stack([order, close >> 8, close & 255], axis=2).astype(np.uint8)


if __name__ == "__main__":
    guides = json.loads((DEMO / "guides.json").read_text(encoding="utf-8"))
    questions = json.loads((DEMO / "questions.json").read_text(encoding="utf-8"))
    tools = load(fetch())
    asked = embed([q[way] for way in ("ask", "other") for q in questions["questions"]], *tools)
    cuts = []
    for share in SHARES:
        for length in LENGTHS:
            texts = chunks(guides["pages"], length, share) + chunks(guides["old"], length, share)
            cuts.append({"share": share, "length": length, "best": packed(leaders(asked, embed(texts, *tools)))})
    lines = ",\n  ".join(json.dumps(c) for c in cuts)
    (DEMO / "scores.json").write_text(f'{{\n "model": "all-MiniLM-L6-v2",\n "depth": {DEPTH},\n "cuts": [\n  {lines}\n ]\n}}\n', encoding="utf-8")
    print(f"{len(cuts)} ways to cut the guides, matched with {len(asked)} questions")

    # The numbers themselves, for the way of cutting that the demonstration shows, and last of all the page that was missing.
    rows = embed(chunks([*guides["pages"], questions["missing"]], LENGTH, SHARE), *tools)
    numbers = {"wide": rows.shape[1], "chunks": packed(signed(rows)), "questions": packed(signed(asked))}
    (DEMO / "numbers.json").write_text(json.dumps(numbers, indent=1) + "\n", encoding="utf-8")
    print(f"{len(rows)} chunks and {len(asked)} questions, {rows.shape[1]} numbers each")

    # How close each recorded answer comes to the one that a person checked, by the same cosine similarity
    file = DEMO / "answers.json"
    if not file.exists():
        sys.exit()
    answers = json.loads(file.read_text(encoding="utf-8"))
    good = embed([q["good"] for q in questions["questions"]] + [questions["missing"]["good"]], *tools)
    given = embed([text for _, text, *_ in answers["said"].values()], *tools)
    # The first checked answer with one wrong price in it, to show what this score can't see
    slip = embed([questions["questions"][0]["good"].replace("$12", "$10")], *tools)[0]
    for row, entry in zip(given, answers["said"].values()):
        entry[2:] = [round(float(row @ good[entry[0]]), 3)]
    parts = [f' "{name}": {{\n' + ",\n".join(f"  {json.dumps(key)}: {json.dumps(value, ensure_ascii=False, separators=(',', ':'))}" for key, value in answers[name].items()) + "\n }" for name in ("said", "next")]
    file.write_text(f'{{\n "model": {json.dumps(answers["model"])},\n "slip": {float(slip @ good[0]):.3f},\n' + ",\n".join(parts) + "\n}\n", encoding="utf-8")
    print(f"{len(given)} answers scored")
