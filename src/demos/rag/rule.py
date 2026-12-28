from collections import Counter
from math import log


def cut(first: int, last: int, length: int, share: int) -> list[tuple[int, int]]:
    """Passages of `length` words. Each repeats the end of the one before."""
    step = length - round(length * share / 100)
    passages = [(first, first + length - 1)]
    while passages[-1][1] < last:
        start, end = passages[-1]
        passages.append((start + step, end + step))
    return [(start, min(end, last)) for start, end in passages]


def by_words(question: set[str], passages: list[list[str]]) -> list[float]:
    """BM25, the usual way to search by keyword. A rare word counts for
    more, and each repeat of a word adds less than the one before."""
    counts = [Counter(words) for words in passages]
    scores = [0.0] * len(passages)
    for word in question:
        holds = sum(word in c for c in counts)
        rare = log(1 + (len(passages) - holds + 0.5) / (holds + 0.5))
        for i, c in enumerate(counts):
            scores[i] += rare * c[word] * 2.2 / (c[word] + 1.2)
    return scores


def handed_over(scores: list[float], how_many: int) -> list[int]:
    """The passages that match best. In a tie, the earlier one."""
    best_first = sorted(range(len(scores)), key=lambda i: (-scores[i], i))
    return [i for i in best_first if scores[i] > 0][:how_many]


def words_found(
    answer: tuple[int, int],
    passages: list[tuple[int, int]],
    picked: list[int],
) -> int:
    """How many of the answer's words the model gets to read."""
    read = {w for i in picked for w in range(passages[i][0], passages[i][1] + 1)}
    return sum(w in read for w in range(answer[0], answer[1] + 1))
