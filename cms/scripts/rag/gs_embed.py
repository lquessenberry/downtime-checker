"""Local text embeddings for Global Status RAG (BAAI/bge-small-en-v1.5, MIT).

Same code on the box (indexing, cms/scripts/rag/) and on the app tier (queries,
deploy/frankenphp/rag/), so documents and queries land in the same vector space.
Needs numpy and onnxruntime only: the BERT WordPiece tokenizer is written out
here (uncased, accent-stripping, punctuation split), matching the model's
tokenizer.json. Output: L2-normalised CLS vectors, 384 floats.

Model file: Xenova/bge-small-en-v1.5 onnx/model_quantized.onnx (int8 dynamic
quantisation of the BAAI weights), pinned by sha256 in model.lock.json.
"""
import json
import os
import unicodedata

import numpy as np

QUERY_PREFIX = "Represent this sentence for searching relevant passages: "
MAX_LEN = 512
DIMS = 384


def _is_punct(ch):
    cp = ord(ch)
    if (33 <= cp <= 47) or (58 <= cp <= 64) or (91 <= cp <= 96) or (123 <= cp <= 126):
        return True
    return unicodedata.category(ch).startswith("P")


def _is_cjk(cp):
    return (0x4E00 <= cp <= 0x9FFF or 0x3400 <= cp <= 0x4DBF or 0x20000 <= cp <= 0x2A6DF
            or 0x2A700 <= cp <= 0x2B73F or 0x2B740 <= cp <= 0x2B81F or 0x2B820 <= cp <= 0x2CEAF
            or 0xF900 <= cp <= 0xFAFF or 0x2F800 <= cp <= 0x2FA1F)


class WordPiece:
    def __init__(self, vocab_path):
        with open(vocab_path, encoding="utf-8") as fh:
            self.vocab = {line.rstrip("\n"): i for i, line in enumerate(fh)}
        self.unk = self.vocab["[UNK]"]
        self.cls = self.vocab["[CLS]"]
        self.sep = self.vocab["[SEP]"]

    def basic(self, text):
        out = []
        for ch in text:
            cp = ord(ch)
            if cp == 0 or cp == 0xFFFD or (unicodedata.category(ch).startswith("C") and ch not in "\t\n\r"):
                continue
            if ch in " \t\n\r" or unicodedata.category(ch) == "Zs":
                out.append(" ")
            elif _is_cjk(cp):
                out.append(" " + ch + " ")
            else:
                out.append(ch)
        text = "".join(out).lower()
        text = "".join(c for c in unicodedata.normalize("NFD", text) if unicodedata.category(c) != "Mn")
        words = []
        for tok in text.split():
            buf = ""
            for ch in tok:
                if _is_punct(ch):
                    if buf:
                        words.append(buf)
                        buf = ""
                    words.append(ch)
                else:
                    buf += ch
            if buf:
                words.append(buf)
        return words

    def encode(self, text, max_len=MAX_LEN):
        ids = [self.cls]
        for word in self.basic(text):
            if len(word) > 100:
                ids.append(self.unk)
                continue
            start, pieces, bad = 0, [], False
            while start < len(word):
                end, cur = len(word), None
                while start < end:
                    sub = word[start:end] if start == 0 else "##" + word[start:end]
                    if sub in self.vocab:
                        cur = self.vocab[sub]
                        break
                    end -= 1
                if cur is None:
                    bad = True
                    break
                pieces.append(cur)
                start = end
            ids.extend([self.unk] if bad else pieces)
            if len(ids) >= max_len - 1:
                break
        ids = ids[: max_len - 1]
        ids.append(self.sep)
        return ids


class Embedder:
    def __init__(self, model_dir, threads=1):
        import onnxruntime as ort
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = threads
        opts.inter_op_num_threads = 1
        self.session = ort.InferenceSession(os.path.join(model_dir, "model.onnx"), opts, providers=["CPUExecutionProvider"])
        self.tok = WordPiece(os.path.join(model_dir, "vocab.txt"))

    def embed(self, texts, batch=16, max_len=MAX_LEN):
        out = np.zeros((len(texts), DIMS), dtype=np.float32)
        order = sorted(range(len(texts)), key=lambda i: len(texts[i]))  # similar lengths per batch = less padding
        for b in range(0, len(order), batch):
            idx = order[b:b + batch]
            enc = [self.tok.encode(texts[i], max_len) for i in idx]
            width = max(len(e) for e in enc)
            ids = np.zeros((len(enc), width), dtype=np.int64)
            mask = np.zeros((len(enc), width), dtype=np.int64)
            for r, e in enumerate(enc):
                ids[r, :len(e)] = e
                mask[r, :len(e)] = 1
            hidden = self.session.run(None, {"input_ids": ids, "attention_mask": mask, "token_type_ids": np.zeros_like(ids)})[0]
            cls = hidden[:, 0, :]
            cls = cls / np.maximum(np.linalg.norm(cls, axis=1, keepdims=True), 1e-12)
            out[idx] = cls
        return out

    def embed_query(self, text):
        return self.embed([QUERY_PREFIX + text], max_len=64)[0]


def quantize(vecs):
    """float32 unit vectors -> int8 (x127). Cosine = dot / 127^2 (approx)."""
    return np.clip(np.rint(vecs * 127.0), -127, 127).astype(np.int8)
