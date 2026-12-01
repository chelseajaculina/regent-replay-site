import { h } from "./dom.js";
import { clipModal, profileView, rosterView, teamView } from "./views.js";

const app = document.getElementById("app");
let snapshot = null, clips = [], gameId = "", lastPlayer = "", pbpAll = false, teamGame = "";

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
  const match = location.hash.match(/^#\/player\/([^/]+)(?:\/game\/([^/]+))?$/);
  const page = match || location.hash === "#/players" ? "players" : "team"; // Team Overview is the landing page; "#/" and "#/team" both open it
  document.querySelectorAll(".sidebar nav a, .mobile-nav a").forEach(a => {
    if (a.getAttribute("href") === (page === "team" ? "#/team" : "#/players")) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  if (match) {
    const id = decodeURIComponent(match[1]);
    gameId = match[2] ? decodeURIComponent(match[2]) : "";
    if (id !== lastPlayer) lastPlayer = id;
    app.replaceChildren(profileView(snapshot, clips, id, gameId, value => { gameId = value; history.replaceState(null, "", `#/player/${encodeURIComponent(id)}${value ? "/game/" + encodeURIComponent(value) : ""}`); render(); }, clip => clipModal(clip), pbpAll, value => { pbpAll = value; render(); }));
  } else if (page === "team") {
    lastPlayer = "";
    app.replaceChildren(teamView(snapshot, teamGame, value => { teamGame = value; render(); }));
  } else {
    lastPlayer = "";
    app.replaceChildren(rosterView(snapshot));
  }
}

if (!location.hash || location.hash === "#/" || location.hash === "#") history.replaceState(null, "", "#/team"); // the home page is Team Overview
addEventListener("hashchange", render);
load();

// Make it installable and usable offline (needs https, or localhost for testing).
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
const showOffline = () => { const el = document.getElementById("updated"); if (el) el.classList.toggle("offline", !navigator.onLine); };
addEventListener("online", showOffline); addEventListener("offline", showOffline); showOffline();
if (navigator.standalone || matchMedia("(display-mode: standalone)").matches) document.documentElement.classList.add("standalone");
