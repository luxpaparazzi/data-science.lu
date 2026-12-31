export function save(name, content) {
  let a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(
    new Blob([content], { type: "text/plain;charset=utf-8" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
