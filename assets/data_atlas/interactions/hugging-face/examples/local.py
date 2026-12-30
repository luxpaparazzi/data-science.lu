import json
from pathlib import Path

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

folder = Path("model")
labels = json.loads((folder / "config.json").read_text())["id2label"]
tokenizer = Tokenizer.from_file(str(folder / "tokenizer.json"))
tokenizer.enable_truncation(max_length=512)
session = ort.InferenceSession(
    str(folder / "onnx/model_quantized.onnx"),
    providers=["CPUExecutionProvider"],
)

def classify(text):
    tokens = tokenizer.encode(text)
    inputs = {
        "input_ids": np.array([tokens.ids], dtype=np.int64),
        "attention_mask": np.array([tokens.attention_mask], dtype=np.int64),
    }
    scores = session.run(None, inputs)[0][0]
    return labels[str(scores.argmax())]

print(classify("The film was good."))
print(classify("The film was not good."))
