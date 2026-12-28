"""Runs the assistant page's Python on every way of cutting the handbook that the demo offers."""

from common import finish, given, rule

page = rule("rag")

different = []
for case in given():
    passages = [p for first, last in case["documents"] for p in page.cut(first, last, case["length"], case["share"])]
    if passages != [tuple(p) for p in case["passages"]]:
        different.append(f"{case['name']}: the passages")
        continue
    terms = [[t for t in case["terms"][first:last + 1] if t] for first, last in passages]
    for q in case["questions"]:
        scores = q["scores"] or page.by_words(q["terms"], terms)
        for how_many, read, found in q["read"]:
            picked = page.handed_over(scores, how_many)
            if picked != read or page.words_found(tuple(q["answer"]), passages, picked) != found:
                different.append(f"{case['name']}, question {q['id']}, {how_many} read")
finish(different)
