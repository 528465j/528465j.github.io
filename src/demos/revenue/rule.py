import pandas as pd


def week(tickets, snacks, monday):
    """One week: tickets by kind, snacks, and the days it has."""
    first = pd.Timestamp(monday)
    last = first + pd.Timedelta(days=6)
    sold = tickets[tickets["day"].between(first, last)]
    counter = snacks[snacks["day"].between(first, last)]
    kinds = sold.groupby("kind").agg({"sold": "sum", "price": "max"})
    return kinds, counter["dollars"].sum(), sold["day"].nunique()


def reasons(tickets, snacks, this_week, other_week,
            prices_first=False) -> dict:
    """Splits the change in takings into four reasons."""
    now, snacks_now, days_now = week(tickets, snacks, this_week)
    was, snacks_was, days_was = week(tickets, snacks, other_week)
    grew = now["sold"].sum() / was["sold"].sum()

    # Pick one order and keep it: visitors first, or prices first.
    worth = now["price"] if prices_first else was["price"]
    repriced = was["sold"] if prices_first else now["sold"]

    return {
        "visitors": (grew - 1) * ((was["sold"] * worth).sum() + snacks_was),
        "tickets": ((now["sold"] - grew * was["sold"]) * worth).sum(),
        "prices": (repriced * (now["price"] - was["price"])).sum(),
        "snacks": snacks_now - grew * snacks_was,
        # under 7, and the report waits
        "days_loaded": min(days_now, days_was),
    }
