import { pipeline } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2";

const generate = await pipeline(
  "text-generation",
  "onnx-community/Qwen2.5-0.5B-Instruct",
  {
    revision: "22942cb7d7ba4cc81bb4673549ca4d4614469b5e",
    dtype: "q8",
    device: "wasm"
  }
);

const prompt = [
  "Extract the train number. Reply with digits only.",
  "Message: Is train 101 late?",
  "Number:"
].join("\n");

const [reply] = await generate(
  [{ role: "user", content: prompt }],
  { max_new_tokens: 24, do_sample: false }
);
console.log(reply.generated_text.at(-1).content);
