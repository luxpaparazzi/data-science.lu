import hljs from "highlight.js/lib/core";
import javascript from "highlight.js/lib/languages/javascript";

hljs.registerLanguage("javascript", javascript);
window.highlightStudySource = (element) => {
  element.innerHTML = hljs.highlight(element.textContent, { language: "javascript" }).value;
};
