import { h, svg } from "./dom.js";
// A plain SVG pie with a legend that lists every slice's count and share. entries: [[label, count], ...] (zero counts are skipped).
const colors = ["#1b365d", "#2f6fc4", "#d6457f", "#e0a030", "#2e9e6b", "#7a8aa0"];
export function pie(entries, title) {
  const slices = entries.filter(([, n]) => n > 0), total = slices.reduce((a, [, n]) => a + n, 0);
  if (!total) return h("p", { class: "muted" }, "Nothing logged yet.");
  const root = svg("svg", { class: "pie", viewBox: "-52 -52 104 104", role: "img", "aria-label": `${title}: ${slices.map(([name, n]) => `${name} ${n}`).join(", ")}` });
  let angle = -Math.PI / 2;
  slices.forEach(([name, n], i) => {
    const color = colors[i % colors.length];
    if (slices.length === 1) { root.append(svg("circle", { r: 50, fill: color, stroke: "#fff", "stroke-width": 1 })); return; }
    const next = angle + n / total * 2 * Math.PI, large = next - angle > Math.PI ? 1 : 0;
    const p = a => `${(50 * Math.cos(a)).toFixed(3)} ${(50 * Math.sin(a)).toFixed(3)}`;
    root.append(svg("path", { d: `M0 0L${p(angle)}A50 50 0 ${large} 1 ${p(next)}Z`, fill: color, stroke: "#fff", "stroke-width": 1 }));
    angle = next;
  });
  const legend = h("ul", { class: "pie-legend" }, slices.map(([name, n], i) => h("li", {},
    h("span", { class: "swatch", style: `background:${colors[i % colors.length]}` }), h("span", {}, name), h("b", {}, `${n} · ${Math.round(n / total * 100)}%`))));
  return h("div", { class: "pie-wrap" }, root, legend);
}
