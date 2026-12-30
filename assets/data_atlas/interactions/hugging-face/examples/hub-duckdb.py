import duckdb
from huggingface_hub import hf_hub_download

path = hf_hub_download(
    repo_id="stanfordnlp/imdb",
    repo_type="dataset",
    filename="plain_text/train-00000-of-00001.parquet",
    revision="e6281661ce1c48d982bc483cf8a173c1bbeb5d31",
)

reviews = duckdb.read_parquet(path)
text, label = reviews.limit(1).fetchall()[0]
sentiments = ["negative", "positive"]
print(f"Review · {text[:28]}…")
print(f"Stored label · {label} ({sentiments[label]})")
