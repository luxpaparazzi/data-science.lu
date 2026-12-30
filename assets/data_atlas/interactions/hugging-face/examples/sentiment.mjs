import { pipeline } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2";

const classify = await pipeline(
  "sentiment-analysis",
  "Xenova/distilbert-base-uncased-finetuned-sst-2-english",
  {
    revision: "0b6928efcb76139cae2c6881d49cda67fe119f42",
    dtype: "q8",
    device: "wasm"
  }
);
const [prediction] = await classify(
  "The film was wonderfully entertaining."
);
console.log(prediction.label, prediction.score.toFixed(4));
