import { svg } from "./dom.js";
// Half-court geometry matches Film Room's shot chart (viewBox 0 0 100 94).
export function court(shots) {
  const root = svg("svg", { class: "shot-court", viewBox: "0 0 100 94", role: "img",
    "aria-label": `Half-court shot chart: ${shots.filter(s => s.made).length} made, ${shots.filter(s => !s.made).length} missed` });
  const lines = svg("g", { fill: "none", stroke: "#9fb1c4", "stroke-width": ".8" });
  lines.append(svg("rect", { x: .4, y: .4, width: 99.2, height: 93.2 }), svg("rect", { x: 34, y: .4, width: 32, height: 37.6 }),
    svg("circle", { cx: 50, cy: 38, r: 12 }), svg("path", { d: "M6 .4V28.4A47.5 47.5 0 0 0 94 28.4V.4" }),
    svg("path", { d: "M44 6h12" }), svg("circle", { cx: 50, cy: 10.5, r: 1.8, stroke: "#c0742d" }));
  root.append(lines);
  for (const s of shots) root.append(s.made
    ? svg("circle", { cx: s.x, cy: s.y, r: 2.2, fill: "#1e8e3e" })
    : svg("path", { d: `M${s.x - 1.8} ${s.y - 1.8}l3.6 3.6m0-3.6l-3.6 3.6`, stroke: "#d93025", "stroke-width": 1.1, "stroke-linecap": "round", fill: "none" }));
  return root;
}
