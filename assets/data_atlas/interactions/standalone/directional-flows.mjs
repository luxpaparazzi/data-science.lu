import { save } from "./download.mjs";
export function selectFlows(routes, focus, direction, index) {
  const rows = routes
    .filter((r) => r[direction === "in" ? 1 : 0] === focus)
    .map((r) => [r[0], r[1], r[2 + index]])
    .sort((a, b) => b[2] - a[2]);
  return { rows, total: rows.reduce((n, r) => n + r[2], 0) };
}
export function mount({ routes, places }) {
  const el = (s) => document.getElementById(s),
    f = el("focus"),
    dir = el("dir"),
    period = el("period");
  f.innerHTML = Object.entries(places)
    .map(([k, v]) => '<option value="' + k + '">' + v[0] + "</option>")
    .join("");
  function locations() {
    return (
      "id,name,lat,lng\n" +
      Object.entries(places)
        .map(([k, v]) => [k, ...v].join(","))
        .join("\n")
    );
  }
  function flows() {
    return (
      "origin,dest,count\n" +
      routes
        .map((r) => [r[0], r[1], r[2 + period.selectedIndex]].join(","))
        .join("\n")
    );
  }
  function pt(k) {
    const [, y, x] = places[k];
    return [(x - 5.7) * 360, (50.21 - y) * 550];
  }
  function reset() {
    f.value = "LU";
    dir.value = "in";
    period.selectedIndex = 0;
    draw();
  }
  function draw() {
    const { rows: a, total: n } = selectFlows(
      routes,
      f.value,
      dir.value,
      period.selectedIndex,
    );
    el("total").textContent =
      n +
      " " +
      dir.selectedOptions[0].text.toLowerCase() +
      " · " +
      places[f.value][0];
    el("breakdown").innerHTML =
      "<table><tr><th>Route</th><th>Trips</th><th>Share</th></tr>" +
      a
        .map(
          ([s, t, v]) =>
            "<tr><td>" +
            places[s][0] +
            " → " +
            places[t][0] +
            "</td><td>" +
            v +
            "</td><td>" +
            ((100 * v) / n).toFixed(1) +
            "%</td></tr>",
        )
        .join("") +
      "</table>";
    el("links").innerHTML =
      a
        .map(([s, t, v]) => {
          let [x, y] = pt(s),
            [u, w] = pt(t),
            z = Math.hypot(u - x, w - y);
          return (
            '<path d="M' +
            x +
            " " +
            y +
            " Q" +
            ((x + u) / 2 + (y - w) * 0.16) +
            " " +
            ((y + w) / 2 + (u - x) * 0.16) +
            " " +
            (u - ((u - x) * 13) / z) +
            " " +
            (w - ((w - y) * 13) / z) +
            '" stroke="#045d8c" fill="none" stroke-width="' +
            (1 + v / 22) +
            '" marker-end="url(#arrow)"><title>' +
            v +
            " trips</title></path>"
          );
        })
        .join("") +
      Object.keys(places)
        .map((k) => {
          let [x, y] = pt(k);
          return (
            '<g transform="translate(' +
            x +
            " " +
            y +
            ')" style="cursor:pointer" data-place="' +
            k +
            '"><circle r="7" fill="' +
            (k === f.value ? "#d66917" : "#00766e") +
            '" stroke="white" stroke-width="2"/><text y="' +
            (k === "ES" ? 23 : -14) +
            '" text-anchor="middle" font-size="15" font-weight="650" stroke="white" stroke-width="4" paint-order="stroke" fill="#173950">' +
            places[k][0] +
            "</text></g>"
          );
        })
        .join("");
  }
  f.onchange = period.onchange = dir.onchange = draw;
  draw();

  el("links").addEventListener("click", (e) => {
    const place = e.target.closest("[data-place]");
    if (place) {
      f.value = place.dataset.place;
      draw();
    }
  });
  const buttons = document.querySelectorAll("[data-action]");
  buttons[0].onclick = reset;
  buttons[1].onclick = () => save("locations.csv", locations());
  buttons[2].onclick = () =>
    save("synthetic-" + period.value + ".csv", flows());
}
