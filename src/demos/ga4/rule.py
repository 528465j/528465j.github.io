import pandas as pd


def rate_pages(
    page_days: pd.DataFrame, date_from: str, date_to: str
) -> pd.DataFrame:
    """Rate each page, with thresholds from the dates given."""
    chosen = page_days["day"].between(date_from, date_to)
    pages = (
        page_days[chosen]
        .groupby("page")[["sessions", "engaged", "clicks"]]
        .sum()
        .query("sessions > 0")
    )
    total = pages["sessions"].sum()
    floor = max(10, 0.001 * total)
    engagement_bar = pages["engaged"].sum() / total
    clicks_bar = pages["clicks"].sum() / total

    rated = pages[pages["sessions"] >= floor].copy()
    rate = rated["engaged"] / rated["sessions"]
    clicks = rated["clicks"] / rated["sessions"]
    engaging = rate >= engagement_bar
    wide = rated["sessions"] >= rated["sessions"].median()

    rated["engagement_rate"] = rate
    rated["well_clicked"] = clicks >= clicks_bar
    rated["page_group"] = "review"
    rated.loc[engaging & wide, "page_group"] = "keep"
    rated.loc[engaging & ~wide, "page_group"] = "promote"
    rated.loc[~engaging & wide, "page_group"] = "fix"
    return rated.sort_values("sessions", ascending=False)
