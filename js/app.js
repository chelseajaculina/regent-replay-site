import { h } from "./dom.js";
import { clipModal, profileView, rosterView, teamView } from "./views.js";

const app = document.getElementById("app");
let snapshot = null, clips = [], squad = "Varsity", gameId = "", lastPlayer = "", pbpAll = false, teamGame = "";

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
  const onTeam = location.hash === "#/team";
  document.querySelectorAll(".sidebar nav a").forEach(a => a.toggleAttribute("aria-current", (a.getAttribute("href") === "#/team") === onTeam));
  document.querySelectorAll(".sidebar nav a[aria-current]").forEach(a => a.setAttribute("aria-current", "page"));
  const match = location.hash.match(/^#\/player\/([^/]+)(?:\/game\/([^/]+))?$/);
  if (match) {
    const id = decodeURIComponent(match[1]);
    gameId = match[2] ? decodeURIComponent(match[2]) : "";
    if (id !== lastPlayer) lastPlayer = id;
    app.replaceChildren(profileView(snapshot, clips, id, gameId, value => { gameId = value; history.replaceState(null, "", `#/player/${encodeURIComponent(id)}${value ? "/game/" + encodeURIComponent(value) : ""}`); render(); }, clip => clipModal(clip), pbpAll, value => { pbpAll = value; render(); }));
  } else if (onTeam) {
    lastPlayer = "";
    app.replaceChildren(teamView(snapshot, squad, value => { squad = value; teamGame = ""; render(); }, teamGame, value => { teamGame = value; render(); }));
  } else {
    lastPlayer = "";
    app.replaceChildren(rosterView(snapshot, squad, value => { squad = value; render(); }));
  }
}

addEventListener("hashchange", render);
load();
