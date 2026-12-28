"""Runs the management dashboards page's Python on every pair of weeks, in both orders, and with a day missing."""

import pandas as pd

from common import finish, given, rule

page = rule("revenue")
sent = given()
tickets = pd.DataFrame(sent["tickets"], columns=["day", "kind", "sold", "price"])
snacks = pd.DataFrame(sent["snacks"], columns=["day", "dollars"])
for table in (tickets, snacks):
    table["day"] = pd.to_datetime(table["day"])

different = []
for case in sent["cases"]:
    gone = pd.Timestamp(case["missing"]) if case["missing"] else None
    got = page.reasons(tickets[tickets["day"] != gone], snacks[snacks["day"] != gone], case["this_week"], case["other_week"], case["prices_first"])
    want = case["reasons"]
    if got.keys() != want.keys() or any(abs(got[k] - want[k]) > 1e-6 for k in want):
        different.append(f"the week of {case['this_week']} against {case['other_week']}")
finish(different)
