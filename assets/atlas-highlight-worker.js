import hljs from "https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.11.1/build/es/core.min.js";
import python from "https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.11.1/build/es/languages/python.min.js";

hljs.registerLanguage("python", python);

self.onmessage = ({ data: { id, revision, code } }) => {
  self.postMessage({ id, revision, html: hljs.highlight(code, { language: "python" }).value });
};
