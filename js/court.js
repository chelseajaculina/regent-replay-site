import { svg } from "./dom.js";
// Half-court geometry matches Film Room's shot chart (viewBox 0 0 100 94).
export function court(shots) {
  const root = svg("svg", { class: "shot-court", viewBox: "0 0 100 94", role: "img",
    "aria-label": `Half-court shot chart: ${shots.filter(s => s.made).length} made, ${shots.filter(s => !s.made).length} missed` });
  // High-school half court (2 units per foot): white floor, navy 12 ft lane, 6 ft free-throw circle, 19 ft 9 in 3-point line.
  root.append(svg("rect", { width: 100, height: 94, fill: "#fff" }),
    svg("path", { d: "M0 0H10.5V10.5A39.5 39.5 0 0 0 89.5 10.5V0H100V94H0Z", fill: "#f2f5fa" }),
    svg("rect", { x: 38, y: 0, width: 24, height: 38, fill: "#1b365d" }));
  const lines = svg("g", { fill: "none", stroke: "#1b365d", "stroke-width": 1, "stroke-linejoin": "round" });
  lines.append(svg("rect", { x: .5, y: .5, width: 99, height: 93 }), svg("rect", { x: 38, y: .5, width: 24, height: 37.5 }),
    svg("path", { d: "M38 38A12 12 0 0 0 62 38" }), svg("path", { d: "M38 38A12 12 0 0 1 62 38", stroke: "#fff", "stroke-dasharray": "2.2 2.2" }),
    svg("path", { d: "M10.5 .5V10.5A39.5 39.5 0 0 0 89.5 10.5V.5" }), svg("path", { d: "M38 94A12 12 0 0 1 62 94" }),
    svg("path", { d: "M44 8h12", stroke: "#fff", "stroke-width": 1.4 }), svg("circle", { cx: 50, cy: 10.5, r: 1.5, stroke: "#e0561f", "stroke-width": 1.2 }));
  root.append(lines);
  for (const s of shots) root.append(s.made
    ? svg("circle", { cx: s.x, cy: s.y, r: 2.2, fill: "#1e8e3e" })
    : svg("path", { d: `M${s.x - 1.8} ${s.y - 1.8}l3.6 3.6m0-3.6l-3.6 3.6`, stroke: "#d93025", "stroke-width": 1.1, "stroke-linecap": "round", fill: "none" }));
  return root;
}
