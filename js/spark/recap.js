
import { store } from "./state.js?v=65";

const $ = id => document.getElementById(id);

const API =
  "https://punkshit-os.eastasia.cloudapp.azure.com";

const names = {
  3:"First Flame",
  7:"One Week Strong",
  14:"Same Frequency",
  30:"Still Burning",
  60:"Unbreakable",
  100:"Eternal Spark"
};

let data = null;
let pair = null;
let controller = null;
let generation = 0;

function node(tag,text) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  return el;
}

function mount() {
  if ($("sparkRecap")) return;

  const panel = node("section");
  panel.id = "sparkRecap";
  panel.className = "jr-panel";
  panel.hidden = true;

  panel.innerHTML = `
    <small>OUR JOURNEY</small>
    <h3>Spark Recap</h3>

    <p id="recapIdentity"></p>

    <div id="recapStats" style="
      display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));
      gap:8px;
    "></div>

    <h3 style="margin-top:18px">
      Milestone Progress
    </h3>

    <p id="recapNext"></p>

    <progress id="recapProgress"
      max="3" value="0"
      style="width:100%;accent-color:#e5b47c">
    </progress>

    <div id="recapMilestones"></div>

    <p>
      <button type="button" id="recapCopy"
        style="width:100%">
        Salin Spark Recap
      </button>
    </p>

    <small id="recapStatus" role="status"></small>
  `;

  $("jrTimelineWrap").before(panel);
  $("recapCopy").onclick = copy;
}

function clear() {
  generation++;
  controller?.abort();
  controller = null;
  data = null;
  pair = null;

  if (!$("sparkRecap")) return;

  $("sparkRecap").hidden = true;
  $("recapIdentity").textContent = "";
  $("recapStats").replaceChildren();
  $("recapMilestones").replaceChildren();
  $("recapNext").textContent = "";
  $("recapStatus").textContent = "";
  $("recapProgress").value = 0;
}

function render(d) {
  mount();

  data = d;

  $("sparkRecap").hidden = false;
  $("recapIdentity").textContent =
    d.petName+" × @"+d.partner;

  const stats = $("recapStats");
  stats.replaceChildren();

  const metrics = [
    ["Streak",d.streak+" hari"],
    ["Daily Notes",d.notes],
    ["Shared Album",d.photos],
    ["Time Capsules",d.capsules]
  ];

  for (const [label,value] of metrics) {
    const card = node("div");

    card.style.cssText =
      "background:#17171e;padding:12px;border-radius:12px";

    const number = node("strong",String(value));

    number.style.cssText =
      "display:block;font-size:22px;color:#f1c38d";

    card.append(number,node("small",label));
    stats.appendChild(card);
  }

  const next = d.milestones.find(
    m => !m.reached
  );

  $("recapProgress").max = next?.days || 100;
  $("recapProgress").value = Math.min(
    d.streak,next?.days || 100
  );

  $("recapNext").textContent = next
    ? `${next.days-d.streak} hari lagi menuju ${names[next.days]}`
    : "Seluruh target tercapai.";

  const list = $("recapMilestones");
  list.replaceChildren();

  for (const m of d.milestones) {
    const row = node("div");

    row.style.cssText =
      "display:flex;justify-content:space-between;"+
      "gap:10px;padding:8px 0;font-size:13px;"+
      `color:${m.reached?"#a7e3bd":"#bdbbc6"}`;

    row.append(
      node("span",
        (m.reached?"✓ ":"")+names[m.days]
      ),
      node("span",m.days+" hari")
    );

    list.appendChild(row);
  }
}

async function load(id) {
  if (controller) return;

  const token = store.DIRECT_TMA;

  if (!token) return clear();

  const g = generation;

  const abort = new AbortController();
  controller = abort;

  const timeout = setTimeout(
    () => abort.abort(),15000
  );

  try {
    const response = await fetch(
      `${API}/api/spark/journal/${id}/recap`,
      {
        cache:"no-store",
        headers:{
          Authorization:"tma "+token
        },
        signal:abort.signal
      }
    );

    if (!response.ok) {
      throw new Error("Recap gagal dimuat.");
    }

    const result = await response.json();

    if (generation !== g
        || !$("journalDialog").open
        || document.hidden) return;

    if (!result.active || result.pairId !== id) {
      return clear();
    }

    render(result);

  } catch (_) {
    if (g === generation) clear();

  } finally {
    clearTimeout(timeout);

    if (controller === abort) {
      controller = null;
    }
  }
}

async function copy() {
  if (!data || !$("journalDialog").open) return;

  const text = [
    "SPARK RECAP",
    "",
    `${data.petName} — ${data.streak} hari bersama`,
    `Partner: @${data.partner}`,
    "",
    `${data.notes} catatan`,
    `${data.photos} foto`,
    `${data.capsules} time capsule`,
    "",
    "PUNKSHIT.OS / Spark Buddies"
  ].join("\n");

  try {
    await navigator.clipboard.writeText(text);

    if ($("journalDialog").open) {
      $("recapStatus").textContent =
        "Recap berhasil disalin.";
    }
  } catch (_) {
    const field = node("textarea");

    field.value = text;
    field.readOnly = true;
    field.style.cssText =
      "width:100%;user-select:text;"+
      "-webkit-user-select:text";

    $("recapStatus").replaceChildren(field);
    field.select();
  }
}

document.addEventListener(
  "spark:journal-state",event => {
    const state = event.detail;

    if (!state?.active) return clear();

    if (pair !== state.pairId) {
      clear();
      pair = state.pairId;
    }

    load(pair);
  }
);

document.addEventListener(
  "visibilitychange",() => {
    if (document.hidden) clear();
  }
);
