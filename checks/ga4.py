"""Runs the GA4 page's Python on every date range."""

from common import finish, given, rule

rate_pages = rule("ga4").rate_pages

import pandas as pd  # noqa: E402  (after rule(), which says how to install it if it is missing)

sent = given()
page_days = pd.DataFrame(sent["rows"], columns=sent["columns"])
different = []
for r in sent["ranges"]:
    rated = rate_pages(page_days, r["from"], r["to"])
    got = {
        page: f"{sessions} {group} {'yes' if clicked else 'no'}"
        for page, sessions, group, clicked in zip(rated.index, rated["sessions"], rated["page_group"], rated["well_clicked"])
    }
    if got != r["pages"]:
        different.append(f"{r['from']} to {r['to']}")
finish(different)
