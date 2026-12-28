import numpy as np
from onnxruntime import InferenceSession
from tokenizers import Tokenizer


def load(folder: str) -> tuple[Tokenizer, InferenceSession]:
    """all-MiniLM-L6-v2, a small open model."""
    tokens = Tokenizer.from_file(f"{folder}/tokenizer.json")
    tokens.enable_truncation(max_length=256)
    tokens.enable_padding()
    return tokens, InferenceSession(f"{folder}/model.onnx")


def embed(texts: list[str], tokens: Tokenizer, model) -> np.ndarray:
    """384 numbers for each text. Texts that mean much the same
    get numbers that point much the same way."""
    read = tokens.encode_batch(texts)
    ids = np.array([r.ids for r in read], dtype=np.int64)
    real = np.array([r.attention_mask for r in read], dtype=np.int64)
    (words, *_) = model.run(None, {
        "input_ids": ids,
        "attention_mask": real,
        "token_type_ids": np.zeros_like(ids),
    })
    # Average the words, leave out the padding, and make every row
    # one unit long.
    rows = (words * real[..., None]).sum(axis=1)
    return rows / np.linalg.norm(rows, axis=1, keepdims=True)


def closeness(questions: np.ndarray, passages: np.ndarray) -> np.ndarray:
    """The cosine of every question with every passage."""
    return questions @ passages.T
