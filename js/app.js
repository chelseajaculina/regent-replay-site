import { h } from "./dom.js";
import { clipModal, profileView, rosterView } from "./views.js";

const app = document.getElementById("app");
let snapshot = null, clips = [], squad = "Varsity", gameId = "", lastPlayer = "";

async function load() {
  try {
    const res = await fetch("data/analytics.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(String(res.status));
    snapshot = await res.json();
    if (!Array.isArray(snapshot.players) || !Array.isArray(snapshot.games)) throw new Error("bad shape");
  } catch {
    app.replaceChildren(h("p", { class: "callout" }, "The stats haven't been published yet. Check back soon."));
    return;
  }
  try { clips = (await (await fetch("data/clips.json", { cache: "no-cache" })).json()).clips ?? []; } catch { clips = []; }
  document.getElementById("updated").textContent = "Updated " + new Date(snapshot.generatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  render();
}

function render(event) {
  if (!snapshot) return;
  if (event?.type === "hashchange") window.scrollTo(0, 0);
  const match = location.hash.match(/^#\/player\/(.+)$/);
  if (match) {
    const id = decodeURIComponent(match[1]);
    if (id !== lastPlayer) { gameId = ""; lastPlayer = id; }
    app.replaceChildren(profileView(snapshot, clips, id, gameId, value => { gameId = value; render(); }, clip => clipModal(clip)));
  } else {
    lastPlayer = "";
    app.replaceChildren(rosterView(snapshot, squad, value => { squad = value; render(); }));
  }
}

addEventListener("hashchange", render);
load();
