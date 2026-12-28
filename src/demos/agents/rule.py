def figures(garden: dict[str, dict], year: str) -> dict[str, float]:
    """What the records say, in the claims' own measures.
    A measure with no record is left out, never guessed."""
    now = garden[year]
    before = [garden[y]["volunteers"] for y in sorted(garden) if y < year]
    known = {"kilograms given away": now["kilograms"]}
    people = now["volunteers"]
    if people:
        known |= {
            "volunteers": people,
            "percent more than last year": 100 * (people / before[-1] - 1),
            "volunteers above the best year before": people - max(before),
            "volunteers for each bed": people / now["beds"],
            "hours each": now["hours"] / people,
            "percent new": 100 * now["new_volunteers"] / people,
        }
    return known


def check(claims: list[dict], known: dict[str, float]) -> dict[int, str]:
    """No record, no claim. The right record but the wrong figure
    goes back to be fixed."""
    results = {}
    for claim in claims:
        figure = known.get(claim["measure"])
        if figure is None:
            result = "cut"
        elif figure >= claim["lowest"] and (
            claim["below"] is None or figure < claim["below"]
        ):
            result = "stays"
        else:
            result = "fixed"
        results[claim["line"]] = result
    return results
