/* Batch 16-17 */
import {
  configureSync,
  applyServerPayload,
  syncUIState,
  sendActionToServer,
  pollServerStatusDirect,
  sendInvite
} from "./sync.js?v=6101";
import {
  TH, gen, TABS, LV, XP, RN, DN,
  GFL, U, NECK, E
} from "./config.js?v=3301";
import { renderPetSVG, getPreviewSVG, VB } from "./avatar.js?v=65";
import {
  bindPetDOM, applyPetFrame, bumpPet, burstSparks,
  startAnimationLoop, initInteractions
} from "./animation.js?v=3301";
import {
  $, hap, normUsn, fmtUsn, day, store,
  lvl, unl, need, toast,
  saveCurrentPetStyle, doSave, save, load, autoDetectIdentity
} from "./state.js?v=3301";
import { renderHub } from "./hub.js?v=6101";
const styleTimers = new Map();
function scheduleStyleSync() {
  const partner = normUsn(store.S.p2);
  if (!partner || store.VIEW_MODE !== "stage") return;
  store.STYLE_SYNC_LOCK_UNTIL = Date.now() + 4500;
  const current = saveCurrentPetStyle();
  if (!current) return;
  const style = JSON.parse(JSON.stringify(current));
  save();
  clearTimeout(styleTimers.get(partner));
  styleTimers.set(partner, setTimeout(() => {
    styleTimers.delete(partner);
    sendActionToServer({
      type: "SPARK_UPDATE_STYLE",
      fromUsername: normUsn(store.MY_USN),
      targetUsername: partner,
      petName: style.nm,
      style
    }, true);
  }, 550));
}
function draw() {
  const lv = lvl();
  const { html, st } = renderPetSVG(store.S, lv);
  $("svg").innerHTML = html;
  bindPetDOM();
  applyPetFrame();
  hud(lv, st);
  lvCheck();
  save();
}
function loadActivePairIntoStage() {
  const { S, PAIRS, PET_STYLES, MY_USN } = store;
  if (store.ACTIVE_IDX >= PAIRS.length) store.ACTIVE_IDX = Math.max(0, PAIRS.length - 1);
  const p = PAIRS[store.ACTIVE_IDX];
  S.p1 = MY_USN;
  if (!p) {
    S.p2 = "";
    S.days = S.legacyDays = 0;
    S.xp = 0;
    S.g1 = { gap: 0, msg: 0 };
    S.g2 = { gap: 0, msg: 0 };
    S.hasSetorToday = false;
    S.caseCompleted = false;
    return;
  }
  S.p2 = normUsn(p.partnerUsername);
  S.legacyDays=p.legacyDays||0;
  const raw=p.pairedAt;
  const time=raw ? (Number.isFinite(+raw)?(+raw<1e11?+raw*1000:+raw):Date.parse(raw)) : NaN;
  const known=Number.isFinite(time)&&time>0&&time<=Date.now();
  S.days=known?Math.floor((Date.now()-time)/86400000):0;
  $("num").hidden=!known;
  $("relDate").textContent=known?"Hari bersama":"Spark";
  $("sb").textContent="Terhubung";
  S.xp = Number(p.xp) || 0;
  S.g1 = p.g1 || { gap: 0, msg: 0 };
  S.g2 = p.g2 || { gap: 0, msg: 0 };
  S.hasSetorToday = Boolean(p.hasSetorToday || p.litToday || (S.g1.gap >= 5 && S.g1.msg >= 2));
  S.caseCompleted = Boolean(p.caseCompleted);
  S.last = S.hasSetorToday ? day() : "";
  store.LOCAL_SETOR_DAY = "";
  $("stageTitle").textContent = "@" + S.p2;
  $("stageSub").textContent = "Relasi Spark";
  const hubBtn = $("hubBackBtn");
  if (hubBtn) hubBtn.textContent = "‹ Relasi";
  const isEditingLocally = Date.now() < store.STYLE_SYNC_LOCK_UNTIL || document.activeElement === $("nm");
  if (!isEditingLocally) {
    const serverStyle = p.petStyle && typeof p.petStyle === "object" ? p.petStyle : null;
    const st = serverStyle || PET_STYLES[S.p2] || null;
    const resolvedName = String(p.petName || (st && st.nm) || S.p2.toUpperCase().slice(0, 12)).slice(0, 14);
    if ($("nm") && $("nm").textContent !== resolvedName) {
      $("nm").textContent = resolvedName;
    }
    if (st) {
      S.theme = TH[st.theme] ? st.theme : "Api";
      S.outfit = st.outfit || "Jaket Punk";
      S.head = st.head || "Beanie";
      S.face = st.face || "Normal";
      S.extra = Array.isArray(st.extra) ? new Set(st.extra) : new Set(["Peniti"]);
      S.emo = E[st.emo] ? st.emo : "Happy";
      PET_STYLES[S.p2] = Object.assign({}, st, { nm: resolvedName });
    } else {
      S.theme = "Api";
      S.outfit = "Jaket Punk";
      S.head = "Beanie";
      S.face = "Normal";
      S.extra = new Set(["Peniti"]);
      S.emo = "Happy";
    }
  }
}
function openStageForSlot(idx) {
  saveCurrentPetStyle();
  if (store.SETOR_LOCK) return;
  if (store.ACTIVE_IDX !== idx) {
    store.HS.length = 0;
    store.LL = 0;
    store.EB = null;
    store.STYLE_SYNC_LOCK_UNTIL = 0;
    undoUpd();
  }
  store.ACTIVE_IDX = idx;
  store.VIEW_MODE = "stage";
  loadActivePairIntoStage();
  $("pairGate").hidden = true;
  draw();
  ui();
  hap();
}
function openHubScreen() {
  saveCurrentPetStyle();
  store.VIEW_MODE = "hub";
  $("pairGate").hidden = false;
  renderHub({
    onOpenSlot: openStageForSlot,
    onSendAction: sendActionToServer,
    onSendInvite: sendInvite
  });
  hap();
}
$("hubBackBtn").onclick = openHubScreen;
function hud(lv, st) {
  const { S, MY_USN } = store;
  const [, M, , bo] = TH[S.theme] || TH.Api, a = XP[lv - 1], b = XP[lv], mx = lv >= 10;
  document.documentElement.style.setProperty("--ac", M);
  document.documentElement.style.setProperty("--gl", bo);
  $("num").textContent = S.days;
  const u1 = fmtUsn(S.p1 || MY_USN) || "@gue", u2 = fmtUsn(S.p2) || "@partner";
  $("p1Name").textContent = u1;
  $("p2Name").textContent = u2;
  $("rare").textContent = RN[st];
  $("lvc").textContent = "Lv " + lv + " · " + LV[lv - 1];
  $("fill").style.width = (mx ? 100 : (S.xp - a) / (b - a) * 100) + "%";
  $("bt").textContent = mx ? "MAX" : `${S.xp - a} / ${b - a} XP`;
  $("bh").textContent = mx ? "Level tertinggi" : `${b - S.xp} XP lagi naik level`;
}
function tog(v) {
  const { S } = store;
  if (S.extra.has(v)) return S.extra.delete(v);
  if (NECK.includes(v)) NECK.forEach(n => S.extra.delete(n));
  S.extra.add(v);
}
function lock(v, b) {
  toast("Terbuka di " + need(v));
  b.classList.remove("shake");
  void b.offsetWidth;
  b.classList.add("shake");
  hap();
}
function tabsInit() {
  TABS.forEach(([n], i) => {
    const b = document.createElement("button");
    b.textContent = n;
    b.onclick = () => { if (store.tab != i) { store.tab = i; ui(); hap(); } };
    $("tabs").appendChild(b);
  });
}
function mark() {
  const { S, tab } = store;
  const k = TABS[tab][1];
  $("body").querySelectorAll(".it").forEach(b => {
    const on = k == "extra" ? S.extra.has(b.dataset.v) : S[k] == b.dataset.v;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on);
  });
}
function ui() {
  const { S, tab, gf, SEEN } = store;
  const tb = $("tabs"), bd = $("body"), gfe = $("gf"), [, k, list] = TABS[tab];
  [...tb.children].forEach((b, i) => b.classList.toggle("on", i == tab));
  const on = tb.children[tab];
  tb.scrollTo({ left: on.offsetLeft - (tb.clientWidth - on.offsetWidth) / 2, behavior: "smooth" });
  bd.innerHTML = "";
  gfe.innerHTML = "";
  $("sc").scrollTop = 0;
  gfe.hidden = ["theme", "emo", "missions"].includes(k);
  GFL.forEach(([g, t]) => {
    const b = document.createElement("button");
    b.textContent = t;
    b.className = gf == g ? "on" : "";
    b.onclick = () => { store.gf = g; ui(); hap(); };
    gfe.appendChild(b);
  });
  if (k == "missions") {
    bd.className = "missions";
    bd.innerHTML = '<button class="reset" id="unpairBtn">Akhiri relasi</button>';
    $("unpairBtn").textContent="Akhiri relasi dengan "+fmtUsn(S.p2);
    $("unpairBtn").onclick = async () => {
      const target = S.p2;
      if (!target) return;
      if (confirm(`Akhiri relasi Spark dengan ${fmtUsn(target)}?`)) {
        if (!store.DIRECT_TMA) return toast("Sesi belum siap.");
        const res = await sendActionToServer({
          type: "SPARK_UNPAIR",
          targetUsername: target
        });
        if (res?.ok !== true) {
          return toast("Koneksi belum berhasil diputus.");
        }
        store.HS.length = 0;
        store.ACTIVE_IDX = 0;
        openHubScreen();
      }
    };
    return;
  }
  bd.className = "grid";
  const currentLv = lvl();
  list.filter(v => gf == "Semua" || ["theme", "emo"].includes(k) || v == "Polos" || v == "Normal" || gen(v) == gf).forEach(v => {
    const b = document.createElement("button");
    b.className = "it";
    b.dataset.v = v;
    if (!unl(v)) b.classList.add("lk");
    else if (!SEEN.has(v)) b.classList.add("nu");
    b.setAttribute("aria-label", DN[v] || v);
    b.innerHTML = (k == "theme"
      ? `<i class="dot" style="background:linear-gradient(${TH[v][0]},${TH[v][2]})"></i>`
      : `<svg class="pvw" viewBox="${VB[k]}">${getPreviewSVG(S, currentLv, k, v)}</svg>`
    ) + `<span>${DN[v] || v}</span>${unl(v) ? "" : `<small>${need(v)}</small>`}`;
    b.onclick = () => {
      if (!unl(v)) return lock(v, b);
      snapPush();
      k == "extra" ? tog(v) : S[k] = v;
      if (k == "emo") store.EB = null;
      draw();
      mark();
      scheduleStyleSync();
      hap();
      bumpPet();
    };
    bd.appendChild(b);
  });
  list.forEach(v => unl(v) && SEEN.add(v));
  save();
  tabsUpd();
  mark();
}
$("rnd").onclick = () => {
  const { S } = store;
  snapPush();
  const pk = a => a[Math.floor(Math.random() * a.length)];
  TABS.forEach(([, k, l]) => { if (l.length && k != "extra") S[k] = pk(l.filter(unl)); });
  S.extra = new Set();
  TABS[3][2].filter(unl).sort(() => Math.random() - .5).slice(0, 1 + Math.floor(Math.random() * 3)).forEach(tog);
  draw();
  ui();
  scheduleStyleSync();
  bumpPet();
};
addEventListener("pagehide", doSave);
document.addEventListener("visibilitychange", () => document.hidden && doSave());
document.querySelectorAll("[contenteditable]").forEach(el => {
  el.addEventListener("keydown", e => { if (e.key == "Enter") { e.preventDefault(); el.blur(); } });
  el.addEventListener("input", () => {
    if (el.textContent.length > 14) {
      el.textContent = el.textContent.slice(0, 14);
    }
    scheduleStyleSync();
  });
  el.addEventListener("blur", () => {
    const clean = String(el.textContent || "").replace(/[\r\n]+/g, " ").trim().slice(0, 14);
    el.textContent = clean || (store.S.p2 ? store.S.p2.toUpperCase().slice(0, 12) : "Spark");
    scheduleStyleSync();
  });
});
$("clearBtn").onclick = () => { $("card").classList.add("clear-mode"); hap(); };
$("exitClear").onclick = () => { $("card").classList.remove("clear-mode"); hap(); };
function lvCheck() {
  const l = lvl(), p = store.LL;
  store.LL = l;
  tabsUpd();
  if (p && l > p) {
    if (TABS[store.tab][1] != "missions") ui();
    levelUp(l, Object.keys(U).filter(k => U[k] > p && U[k] <= l).length);
  }
}
function levelUp(l, n) {
  const { S } = store;
  toast(`Naik ke Lv ${l}: ${LV[l - 1]}${n ? ` · ${n} item baru` : ""}`);
  burstSparks();
  setTimeout(burstSparks, 220);
  bumpPet(40, .8);
  if (S.emo != "Celebrating") {
    store.EB = S.emo;
    S.emo = "Celebrating";
    draw();
    setTimeout(() => {
      if (S.emo == "Celebrating" && store.EB) {
        S.emo = store.EB;
        store.EB = null;
        draw();
      }
    }, 2800);
  }
}
function seedSeen() {
  if (store.SEED) TABS.forEach(t => t[2].filter(unl).forEach(v => store.SEEN.add(v)));
}
function tabsUpd() {
  [...$("tabs").children].forEach((b, i) => b.classList.toggle("nw", TABS[i][2].some(v => unl(v) && !store.SEEN.has(v))));
}
const snap = () => JSON.stringify({
  a: ["theme", "outfit", "head", "face", "emo"].map(k => store.S[k]),
  x: [...store.S.extra]
});
function undoUpd() { $("undo").disabled = !store.HS.length; }
function snapPush() { store.HS.push(snap()); if (store.HS.length > 30) store.HS.shift(); undoUpd(); }
function undo() {
  const { S, HS } = store;
  const d = HS.pop();
  if (!d) return;
  const o = JSON.parse(d);
  ["theme", "outfit", "head", "face", "emo"].forEach((k, i) => S[k] = o.a[i]);
  S.extra = new Set(o.x);
  store.EB = null;
  draw();
  mark();
  scheduleStyleSync();
  undoUpd();
  hap();
  toast("Dibatalkan");
}
$("partnerConnectBtn").onclick = () => sendInvite($("partnerInput").value);
$("partnerInput").addEventListener("keydown", e => { if (e.key === "Enter") sendInvite($("partnerInput").value); });
$("undo").onclick = undo;
configureSync({
  openStageForSlot,
  loadActivePairIntoStage,
  draw,
  mark
});
/* BOOT SEQUENCE */
load();
autoDetectIdentity();
seedSeen();
tabsInit();
initInteractions(toast);
store.VIEW_MODE = "hub";
syncUIState();
ui();
startAnimationLoop(() => ({ viewMode: store.VIEW_MODE, emo: store.S.emo }));
requestAnimationFrame(() => {
  setTimeout(() => {
    const bl = $("bootLoader");
    if (bl) { bl.classList.add("hide"); setTimeout(() => bl.remove(), 250); }
  }, 150);
});
let syncDone = false;
window.addEventListener("message", ev => {
  if (ev.origin !== window.location.origin) return;
  if (ev.source !== window.parent) return;
  if (!ev.data || ev.data.type !== "PUNK_SYNC") return;
  syncDone = true;
  store.DIRECT_API = "https://punkshit-os.eastasia.cloudapp.azure.com";
  if (ev.data.initData) store.DIRECT_TMA = String(ev.data.initData);
  if (ev.data.user && !store.SETOR_LOCK) applyServerPayload(ev.data.user);
  if (Array.isArray(ev.data.members)) store.WARGA_MEMBERS = ev.data.members;
  if (!store.SETOR_LOCK) syncUIState();
});
pollServerStatusDirect();
setInterval(pollServerStatusDirect, 6000);
let syncTries = 0;
const syncTimer = setInterval(() => {
  if (syncDone || syncTries >= 10) { clearInterval(syncTimer); return; }
  syncTries++;
  window.parent && window.parent.postMessage({ type: "SPARK_REQUEST_SYNC" }, window.location.origin);
}, 600);
window.parent && window.parent.postMessage({ type: "SPARK_REQUEST_SYNC" }, window.location.origin);

if(window.parent!==window){
 const row=document.querySelector('.sparkDuo4');
 if(row){
  row.hidden=false;
  row.addEventListener('click',e=>{
   const game=e.target.closest('[data-duo4]')?.dataset.duo4;
   const peer=normUsn(store.S.p2);
   if(!game||!peer)return;
   document.getElementById('sparkDailyDialog')?.close();
   window.parent.postMessage({type:'DUO_V4',game,peer},window.location.origin);
  });
 }
}
