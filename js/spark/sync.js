/* Batch 16-17 */

import { FREE_SLOTS, MAX_SLOTS, TABS } from "./config.js?v=65";
import { $, normUsn, store, toast, save } from "./state.js?v=65";
import { renderHub } from "./hub.js?v=65";

let hooks = {};
let inviteBusy = false;

export function configureSync(callbacks) {
  hooks = callbacks;
}

export function applyServerPayload(u) {
  if (!u) return;
  const detUsn = normUsn(u.username || u.usn);
  if (detUsn) store.MY_USN = detUsn;
  if (typeof u.maxSlots === "number") {
    store.UNLOCKED_SLOTS = Math.max(FREE_SLOTS, Math.min(MAX_SLOTS, u.maxSlots));
  }
  const justSetoredToday = false;

  if (Array.isArray(u.sparkBuddies)) {
    store.PAIRS = u.sparkBuddies.filter(x => x.status === "paired" && x.partnerUsername).map(x => {
      const partnerUsn = normUsn(x.partnerUsername);
      const serverG1 = x.g1 || { gap: 0, msg: 0 };
      const mergedG1 = justSetoredToday
        ? { gap: Math.max(5, serverG1.gap || 0), msg: Math.max(2, serverG1.msg || 0) }
        : serverG1;
      const doneMe = Boolean(x.hasSetorToday || x.litToday || justSetoredToday || (mergedG1.gap >= 5 && mergedG1.msg >= 2));
      const pStyle = x.petStyle && typeof x.petStyle === "object" ? x.petStyle : null;
      const pName = String(x.petName || (pStyle && pStyle.nm) || "").slice(0, 14);
      if (pStyle && Date.now() >= store.STYLE_SYNC_LOCK_UNTIL) {
        store.PET_STYLES[partnerUsn] = Object.assign({}, pStyle, pName ? { nm: pName } : {});
      }
      return {
        partnerUsername: partnerUsn,
        streak: Number(x.streak) || 0,
        xp: Number(x.xp) || 0,
        g1: mergedG1,
        g2: x.g2 || { gap: 0, msg: 0 },
        hasSetorToday: doneMe,
        litToday: doneMe,
        caseCompleted: Boolean(x.caseCompleted),
        petName: pName,
        petStyle: pStyle
      };
    });
    store.INCOMING = u.sparkBuddies.filter(x => x.status === "incoming" && x.fromUsername).map(x => ({ fromUsername: normUsn(x.fromUsername) }));
    store.OUTGOING = u.sparkBuddies.filter(x => x.status === "outgoing" && x.targetUsername).map(x => ({ targetUsername: normUsn(x.targetUsername) }));
  } else if ("sparkBuddy" in u) {
    const sb = u.sparkBuddy;
    if (!sb) { store.PAIRS = []; store.INCOMING = []; store.OUTGOING = []; }
    else {
      const pUsn = normUsn(sb.partnerUsername || sb.partnerName);
      if (sb.status === "paired" && pUsn) {
        const serverG1 = sb.g1 || { gap: 0, msg: 0 };
        const mergedG1 = justSetoredToday
          ? { gap: Math.max(5, serverG1.gap || 0), msg: Math.max(2, serverG1.msg || 0) }
          : serverG1;
        const doneMe = Boolean(sb.hasSetorToday || sb.litToday || justSetoredToday || (mergedG1.gap >= 5 && mergedG1.msg >= 2));
        const pStyle = sb.petStyle && typeof sb.petStyle === "object" ? sb.petStyle : null;
        const pName = String(sb.petName || (pStyle && pStyle.nm) || "").slice(0, 14);
        if (pStyle && Date.now() >= store.STYLE_SYNC_LOCK_UNTIL) {
          store.PET_STYLES[pUsn] = Object.assign({}, pStyle, pName ? { nm: pName } : {});
        }
        store.PAIRS = [{
          partnerUsername: pUsn,
          streak: Number(sb.streak) || 0,
          xp: Number(sb.xp) || 0,
          g1: mergedG1,
          g2: sb.g2 || { gap: 0, msg: 0 },
          hasSetorToday: doneMe,
          litToday: doneMe,
          caseCompleted: Boolean(sb.caseCompleted),
          petName: pName,
          petStyle: pStyle
        }];
        store.INCOMING = [];
        store.OUTGOING = [];
      } else if (sb.status === "incoming" && sb.fromUsername) {
        store.PAIRS = [];
        store.INCOMING = [{ fromUsername: normUsn(sb.fromUsername) }];
        store.OUTGOING = [];
      } else if (sb.status === "outgoing" && sb.targetUsername) {
        store.PAIRS = [];
        store.INCOMING = [];
        store.OUTGOING = [{ targetUsername: normUsn(sb.targetUsername) }];
      }
    }
  }
}

export function syncUIState() {
  if (store.VIEW_MODE === "stage" && store.S.p2) {
    const idx = store.PAIRS.findIndex(
      p => normUsn(p.partnerUsername) === normUsn(store.S.p2)
    );

    if (idx < 0) store.VIEW_MODE = "hub";
    else store.ACTIVE_IDX = idx;
  }

  if (!store.PAIRS.length) store.VIEW_MODE = "hub";
  if (store.VIEW_MODE === "hub") {
    $("pairGate").hidden = false;
    renderHub({
      onOpenSlot: hooks.openStageForSlot,
      onSendAction: sendActionToServer,
      onSendInvite: sendInvite
    });
  } else {
    $("pairGate").hidden = true;
    hooks.loadActivePairIntoStage();
    hooks.draw();
    if (TABS[store.tab] && TABS[store.tab][1] !== "missions") {
      hooks.mark();
    }
  }
  save();
}

export async function sendActionToServer(actionObj, silent = false) {
  const me = normUsn(store.MY_USN);
  const fullPayload = Object.assign({}, actionObj, { fromUsername: actionObj.fromUsername || me, byUsername: me });
  if (store.DIRECT_API) {
    try {
      const res = await fetch(store.DIRECT_API + "/api/spark/action", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "tma " + store.DIRECT_TMA },
        body: JSON.stringify(fullPayload),
        signal: AbortSignal.timeout(15000)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (!silent) toast("⚠️ Server Error (" + res.status + ")");
        return null;
      }
      if (!silent) {
        if (!data.ok && data.message) toast("⚠️ " + data.message);
        else if (data.ok && actionObj.type === "SPARK_INVITE_SEND") toast("✅ Ajakan terkirim ke @" + normUsn(actionObj.targetUsername) + "!");
        else if (data.ok && actionObj.type === "SPARK_UNLOCK_SLOT") toast(data.message || "🔓 Slot Spark baru terbuka!");
      }
      if (data && ("sparkBuddies" in data || "sparkBuddy" in data || "maxSlots" in data)) {
        applyServerPayload(data);
        if (!silent) syncUIState();
      }
      window.parent && window.parent.postMessage(Object.assign({}, fullPayload, { _directHandled: true }), window.location.origin);
      return data;
    } catch (err) {
      if (!silent) toast("⚠️ Gagal konek server");
      return null;
    }
  } else {
    window.parent && window.parent.postMessage(fullPayload, window.location.origin);
    return null;
  }
}

let polling = false;

export async function pollServerStatusDirect() {
  if (polling || store.SETOR_LOCK || document.hidden) return;
  const me = normUsn(store.MY_USN);
  if (!store.DIRECT_API || !store.DIRECT_TMA || !me) return;
  polling = true;
  try {
    const res = await fetch(store.DIRECT_API + "/api/spark/status?username=" + encodeURIComponent(me) + "&_t=" + Date.now(), {
      headers: { "Authorization": "tma " + store.DIRECT_TMA },
      signal: AbortSignal.timeout(12000)
    });
    if (!res.ok) return;
    const data = await res.json();
    if (store.SETOR_LOCK) return;
    if (data && typeof data === "object" && ("sparkBuddies" in data || "sparkBuddy" in data || "maxSlots" in data)) {
      applyServerPayload(data);
      syncUIState();
    }
  } catch (_) {
  } finally {
    polling = false;
  }
}

export async function sendInvite(rawUsn) {
  const usn = normUsn(rawUsn);
  if (!usn || usn.length < 3) return toast("Masukkan @username valid!");
  if (!/^[a-z0-9_]{3,32}$/.test(usn)) return toast("Format @username hanya huruf, angka, atau _");
  if (store.MY_USN && usn === normUsn(store.MY_USN)) return toast("Nggak bisa konek sama diri sendiri!");
  if (store.PAIRS.length + store.OUTGOING.length >= store.UNLOCKED_SLOTS) {
    return toast(`Maksimal ${store.UNLOCKED_SLOTS} partner saat ini! Buka slot VIP dulu.`);
  }
  if (store.PAIRS.some(p => normUsn(p.partnerUsername) === usn)) return toast(`Sudah terhubung dengan @${usn}!`);
  if (store.OUTGOING.some(o => normUsn(o.targetUsername) === usn)) return toast(`Ajakan ke @${usn} sudah dikirim!`);

  if (!store.DIRECT_API || !store.DIRECT_TMA) {
    return toast("Buka ulang Spark untuk memperbarui sesi.");
  }

  if (inviteBusy) return;
  inviteBusy = true;

  try {
    const res = await sendActionToServer({
      type: "SPARK_INVITE_SEND",
      fromUsername: normUsn(store.MY_USN),
      targetUsername: usn
    });

    if (res?.ok === true) {
      $("partnerInput").value = "";
      await pollServerStatusDirect();
    }
  } finally {
    inviteBusy = false;
  }
}

