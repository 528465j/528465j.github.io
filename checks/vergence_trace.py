"""What each stage of Vergence sees and says, for the demonstration on its page.

checks/vergence.py runs this inside a fresh copy of the public repository. It
calls the repository's own functions, in the order the repository calls them,
and prints what they return. It works nothing out for itself.
"""

from __future__ import annotations

import io
import json
import sys
from collections import defaultdict
from contextlib import redirect_stdout
from pathlib import Path

sys.path.insert(0, str(Path.cwd()))

import yaml  # noqa: E402
from src.models import parse_money  # noqa: E402
from src.run import CONFIG_DIR, DATA_DIR, DATASET_MODELS, REGISTRY_PATH, SYNONYMS_PATH, CountedModel, load_dataset, reconcile, resolve_dataset  # noqa: E402
from src.s0_ingest import digest_and_size  # noqa: E402
from src.s1_mapping import StubMappingLLM, load_registry, load_synonyms  # noqa: E402
from src.s3_dedupe import exact_key  # noqa: E402
from src.s4_reconcile import account_totals, as_date  # noqa: E402

FILES = {"gl": ("CLIENT_A", "gl"), "tb": ("CLIENT_A", "tb"), "b": ("CLIENT_B", "gl")}
# One digit of one amount in the ledger, for the fingerprint to notice.
NUDGE = {"row": 0, "column": "Amount DR", "from": "52000.00", "to": "52000.01"}


def config(client: str) -> dict:
    return yaml.safe_load((CONFIG_DIR / f"{client.lower()}.yaml").read_text(encoding="utf-8"))


def names(client: str, dataset: str, model: bool = True) -> tuple[dict, object, list]:
    """How each column name in one file is settled, and whether it waits for a person."""
    asked = CountedModel(StubMappingLLM() if model else None)
    path = DATA_DIR / f"{client.lower()}_{dataset}.csv"
    found, rows = resolve_dataset(dataset, path, config(client), load_registry(REGISTRY_PATH), load_synonyms(SYNONYMS_PATH), asked)
    by = {p.source_column: (p, False) for p in found.resolved} | {p.source_column: (p, True) for p in found.review}
    columns = [
        {"from": h, "to": p.canonical_field, "tier": p.source_tier, "sure": p.confidence, "why": p.rationale, "waits": waits}
        for h in found.headers
        for p, waits in [by[h]]
    ]
    return {"columns": columns, "calls": asked.calls}, found, rows


def main() -> None:
    first = len(sys.argv) > 1 and sys.argv[1] == "first"
    if first:
        # Before anyone has approved anything
        files, cold = {}, {}
        for key, (client, dataset) in FILES.items():
            cold[key], found, rows = names(client, dataset)
            source = found.source
            files[key] = {
                "name": source.filename, "client": client, "bytes": source.byte_size, "sha256": source.sha256,
                "encoding": source.encoding, "delimiter": source.delimiter, "count": len(rows),
                # The page shows only the first row of the second provider's file
                "headers": found.headers, "rows": [[row[h] for h in found.headers] for row in rows[: 1 if key == "b" else None]],
            }
        bare = {}
        for key, (client, dataset) in FILES.items():
            alone = names(client, dataset, model=False)[0]["columns"]
            assert [(c["from"], c["waits"]) for c in alone] == [(c["from"], c["waits"]) for c in cold[key]["columns"]], "without a model, other columns wait"
            bare[key] = {c["from"]: c["why"] for c in alone if c["waits"]}

        path = DATA_DIR / files["gl"]["name"]
        text = path.read_text(encoding="utf-8")
        lines = text.split("\n")
        assert lines[NUDGE["row"] + 1].count(NUDGE["from"]) == 1, "the amount to change isn't where it was"
        lines[NUDGE["row"] + 1] = lines[NUDGE["row"] + 1].replace(NUDGE["from"], NUDGE["to"])
        changed = Path("changed.csv")
        changed.write_text("\n".join(lines), encoding="utf-8", newline="")
        print(json.dumps({
            "files": files,
            "nudge": NUDGE | {"sha256": digest_and_size(changed)[0]},
            "names": {"cold": cold, "bare": bare},
            "settings": {c: {"file": f"config/{c.lower()}.yaml", "tolerance": f"{parse_money(config(c)['materiality']['tolerance']):.2f}", "gate": config(c)["mapping"]["confidence_gate"]} for c in ("CLIENT_A", "CLIENT_B")},
        }))
        return

    # After a person has approved the names
    warm, sets = {}, {}
    for key in ("gl", "tb"):
        client, dataset = FILES[key]
        warm[key], found, rows = names(client, dataset)
        sets[key] = load_dataset(found, rows, config(client), DATASET_MODELS[dataset])[1]
    lines, balances = sets["gl"], sets["tb"]
    with redirect_stdout(io.StringIO()):
        outcome = reconcile("CLIENT_A", Path("out"), llm=StubMappingLLM())
    assert outcome.gl_lines == lines and outcome.tb_rows == balances, "the run read different rows"

    journals: dict[str, list] = defaultdict(list)
    for line in lines:
        journals[line.journal_id].append(line)
    debits, credits = account_totals(lines)
    used = {line.account_code for line in lines}
    held = config("CLIENT_A")
    copies: dict[str, list[int]] = defaultdict(list)
    for i, line in enumerate(lines):
        copies[exact_key(line)].append(i)
    print(json.dumps({
        "warm": {key: {"tiers": [c["tier"] for c in w["columns"]], "waiting": sum(c["waits"] for c in w["columns"]), "calls": w["calls"]} for key, w in warm.items()},
        "checks": [{"id": s.control_id, "ran": s.status == "RUN", "rows": s.rows_tested, "found": s.exceptions_raised, "why": s.reason} for s in outcome.summaries],
        "journals": [[j, f"{sum(x.debit for x in ls):.2f}", f"{sum(x.credit for x in ls):.2f}"] for j, ls in sorted(journals.items())],
        "accounts": [
            {"code": r.account_code, "name": r.account_name, "ledger": f"{r.opening_balance + debits[r.account_code] - credits[r.account_code]:.2f}", "balance": f"{r.closing_balance:.2f}", "lines": r.account_code in used}
            for r in balances
        ],
        "year": [as_date(held["financial_year"][end]).isoformat() for end in ("start", "end")],
        "dates": [line.posting_date.isoformat() for line in lines],
        "copies": [rows for rows in copies.values() if len(rows) > 1],
        "closing": f"{sum(r.closing_balance for r in balances):.2f}",
    }))


if __name__ == "__main__":
    main()
