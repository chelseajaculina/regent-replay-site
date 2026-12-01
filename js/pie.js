import { h, svg } from "./dom.js";
// A plain SVG pie with a legend that lists every entry's count and share. entries: [[label, count], ...]. Zero counts get no slice but stay in the legend.
const colors = ["#1b365d", "#2f6fc4", "#d6457f", "#e0a030", "#2e9e6b", "#7a8aa0"];
export function pie(entries, title) {
  const total = entries.reduce((a, [, n]) => a + n, 0);
  if (!total) return h("p", { class: "muted" }, "Nothing logged yet.");
  const root = svg("svg", { class: "pie", viewBox: "-52 -52 104 104", role: "img", "aria-label": `${title}: ${entries.map(([name, n]) => `${name} ${n}`).join(", ")}` });
  let angle = -Math.PI / 2;
  const slices = entries.map(([name, n], i) => ({ name, n, i })).filter(slice => slice.n > 0);
  slices.forEach(({ n, i }) => {
    const color = colors[i % colors.length];
    if (slices.length === 1) { root.append(svg("circle", { r: 50, fill: color, stroke: "#fff", "stroke-width": 1 })); return; }
    const next = angle + n / total * 2 * Math.PI, large = next - angle > Math.PI ? 1 : 0;
    const p = a => `${(50 * Math.cos(a)).toFixed(3)} ${(50 * Math.sin(a)).toFixed(3)}`;
    root.append(svg("path", { d: `M0 0L${p(angle)}A50 50 0 ${large} 1 ${p(next)}Z`, fill: color, stroke: "#fff", "stroke-width": 1 }));
    angle = next;
  });
  const legend = h("ul", { class: "pie-legend" }, entries.map(([name, n], i) => h("li", {},
    h("span", { class: "swatch", style: `background:${colors[i % colors.length]}` }), h("span", {}, name), h("b", {}, `${n} · ${Math.round(n / total * 100)}%`))));
  return h("div", { class: "pie-wrap" }, root, legend);
}
