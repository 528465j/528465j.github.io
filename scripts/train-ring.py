"""Trains the small models behind the Wasserstein GAN demo and saves what they made at every check.

    pip install torch
    python scripts/train-ring.py

It writes src/demos/wgan/runs.json. Two minutes on four processors. The site only reads that file, so nothing here
runs when the site is built. Another version of PyTorch can give slightly different points.

The training step itself is in src/demos/wgan/train.py, which the page shows. The points are a ring of eight groups,
the usual small test for a GAN. The critic's five steps, the batch of 256, Adam's 0.5 and 0.9 and the penalty of 0.1
are the ones published for that test:
https://github.com/igul222/improved_wgan_training/blob/master/gan_toy.py
The networks are smaller than those and learn ten times as fast, so that each run takes seconds.
"""

import base64
import json
import math
import sys
from multiprocessing import Pool
from pathlib import Path

import torch
from torch import nn

DEMO = Path(__file__).resolve().parent.parent / "src" / "demos" / "wgan"
sys.path.insert(0, str(DEMO))
from train import plain_step, wasserstein_step  # noqa: E402  (it sits beside the demo)

GROUPS, RADIUS, SPREAD = 8, 10.0, 0.6
STEPS, EVERY = 3000, 250
NOISE, WIDTH, BATCH, RATE = 8, 64, 256, 1e-3
SHOWN = 160


def ring(n: int, draw: torch.Generator) -> torch.Tensor:
    """Points from the ring, scaled so the networks see numbers near 1."""
    turn = torch.randint(GROUPS, (n,), generator=draw) * (2 * math.pi / GROUPS)
    points = torch.stack([turn.cos(), turn.sin()], 1) * RADIUS + SPREAD * torch.randn(n, 2, generator=draw)
    return points / RADIUS


def network(inputs: int, outputs: int) -> nn.Sequential:
    return nn.Sequential(nn.Linear(inputs, WIDTH), nn.ReLU(), nn.Linear(WIDTH, WIDTH), nn.ReLU(), nn.Linear(WIDTH, outputs))


def train(run: tuple[str, int, float | None]) -> dict:
    model, start, penalty = run
    torch.set_num_threads(1)
    torch.manual_seed(start)
    draw = torch.Generator().manual_seed(1000 + start)
    shown = torch.randn(SHOWN, NOISE, generator=torch.Generator().manual_seed(7))
    generator, critic = network(NOISE, 2), network(2, 1)
    optimisers = [torch.optim.Adam(net.parameters(), lr=RATE, betas=(0.5, 0.9)) for net in (generator, critic)]
    parts = (generator, critic, *optimisers, lambda: ring(BATCH, draw), lambda: torch.randn(BATCH, NOISE))
    saved = bytearray()
    for step in range(STEPS + 1):
        if step % EVERY == 0:
            with torch.no_grad():
                points = generator(shown) * RADIUS
            # A byte for each coordinate: eighths, from -16 to 15.875.
            saved += bytes(((points + 16) * 8).round().clamp(0, 255).to(torch.uint8).flatten().tolist())
        plain_step(*parts) if model == "plain" else wasserstein_step(*parts, penalty=penalty)
    return {"model": model, "start": start, "penalty": penalty, "points": base64.b64encode(saved).decode()}


if __name__ == "__main__":
    runs = [(model, start, penalty) for start in range(1, 9) for model, penalty in (("wasserstein", 0.1), ("plain", None))]
    runs += [("wasserstein", 1, 0.0), ("wasserstein", 1, 10.0)]
    with Pool() as pool:
        done = pool.map(train, runs, chunksize=1)
    lines = ",\n  ".join(json.dumps(run) for run in done)
    head = json.dumps({"torch": torch.__version__, "every": EVERY, "shown": SHOWN})[1:-1]
    (DEMO / "runs.json").write_text(f'{{\n {head},\n "runs": [\n  {lines}\n ]\n}}\n', encoding="utf-8")
    print(f"{len(done)} runs saved to {DEMO / 'runs.json'}")
