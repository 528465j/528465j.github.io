"""Runs the assistant page's Python on every way of cutting the guides that the demo offers."""

from common import finish, given, rule

page = rule("rag")

different = []
for case in given():
    chunks, terms = [], []
    for guide in case["guides"]:
        for first, last in page.cut(*guide["at"], case["length"], case["share"]):
            chunks.append((first, last))
            terms.append([*guide["title"], *(t for t in case["terms"][first:last + 1] if t)])
    if chunks != [tuple(p) for p in case["chunks"]]:
        different.append(f"{case['name']}: the chunks")
        continue
    for q in case["questions"]:
        scores = q["scores"] or page.by_words(q["terms"], terms)
        for how_many, read, found in q["read"]:
            picked = page.handed_over(scores, how_many)
            if picked != read or page.words_found(tuple(q["answer"]), chunks, picked) != found:
                different.append(f"{case['name']}, question {q['id']}, {how_many} read")
finish(different)
