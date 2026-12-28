"""Runs the document-generation page's Python on every count of volunteers, and a missing one."""

from common import finish, given, rule

page = rule("agents")

different = []
for case in given():
    known = page.figures(case["garden"], case["year"])
    results = page.check(case["claims"], known)
    if known.keys() != case["known"].keys() or any(abs(known[k] - v) > 1e-9 for k, v in case["known"].items()):
        different.append(f"{case['name']}, the figures")
    if {str(line): result for line, result in results.items()} != case["results"]:
        different.append(f"{case['name']}, the results")
finish(different)
