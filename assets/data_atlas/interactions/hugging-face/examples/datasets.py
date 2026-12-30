from datasets import load_dataset

reviews = load_dataset(
    "stanfordnlp/imdb",
    "plain_text",
    split="train",
    revision="e6281661ce1c48d982bc483cf8a173c1bbeb5d31",
    streaming=True,
)

review = next(iter(reviews))
text = review["text"]
label = review["label"]
sentiments = ["negative", "positive"]
print(f"Review · {text[:28]}…")
print(f"Stored label · {label} ({sentiments[label]})")
