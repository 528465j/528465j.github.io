"""Scores every passage of the made-up handbook against every question, for the Azure OpenAI assistant demo.

    pip install numpy onnxruntime "tokenizers<1"
    python scripts/embed-handbook.py

It writes src/demos/rag/scores.json in under a minute. The site only reads that file, so nothing here runs when the
site is built. Run it again after any change to src/demos/rag/handbook.json.

The model is all-MiniLM-L6-v2 (Apache 2.0), in the copy that the Chroma database publishes. The first run downloads it,
83 MB, and checks it against the checksum in Chroma's own code. The project itself used Azure OpenAI.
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
KEPT = Path.home() / ".cache" / "handbook-embeddings"
LENGTHS = range(20, 201, 10)
SHARES = (0, 10, 20)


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


def words(pages: list[dict]) -> list[str]:
    return " ".join(f"{page['title']}. {page['text']}" for page in pages).split()


if __name__ == "__main__":
    handbook = json.loads((DEMO / "handbook.json").read_text(encoding="utf-8"))
    tools = load(fetch())
    asked = embed([q[way] for way in ("ask", "other") for q in handbook["questions"]], *tools)
    cuts = []
    for share in SHARES:
        for length in LENGTHS:
            texts = []
            for pages in (handbook["pages"], handbook["old"]):
                said = words(pages)
                texts += [" ".join(said[first:last + 1]) for first, last in cut(0, len(said) - 1, length, share)]
            # A byte for each score. All of them are between 0 and 1, or a hair below 0.
            scores = np.clip(np.round(closeness(asked, embed(texts, *tools)) * 255), 0, 255).astype(np.uint8)
            cuts.append({"share": share, "length": length, "scores": base64.b64encode(scores.tobytes()).decode()})
    lines = ",\n  ".join(json.dumps(c) for c in cuts)
    (DEMO / "scores.json").write_text(f'{{\n "model": "all-MiniLM-L6-v2",\n "cuts": [\n  {lines}\n ]\n}}\n', encoding="utf-8")
    print(f"{len(cuts)} ways to cut the handbook, scored for {len(asked)} questions")
