
import { store } from "./state.js?v=3301";
import {drafts55} from "./draft55.js?v=5501";

const $ = id => document.getElementById(id);

const API =
  "https://punkshit-os.eastasia.cloudapp.azure.com";

let current = null;
let session = null;
let generation = 0;
let busy = false;
let currentDraft = "", ownerAtOpen = "";
const draftStore = drafts55();
const ownerNow = () => clean(store.MY_USN || store.S.p1);

const dialog = document.createElement("dialog");

dialog.id = "journalDialog";
dialog.className = "journal-dialog";

dialog.innerHTML = `
  <header class="jr-header">
    <div>
      <h2 id="jrTitle63">Jurnal bersama</h2>
      <p id="jrPartner"></p>
    </div>
    <button type="button" id="jrClose"
      aria-label="Tutup">×</button>
  </header>

  <section class="jr-summary">
    <small>OUR JOURNEY</small>
    <h3 id="jrPet">Spark</h3>
    <strong id="jrDays">Spark</strong>
    <p id="jrCount"></p>
  </section>

  <section id="jrPrivacy" class="jr-panel">
    <h3 id="jrConsentTitle">Jurnal privat berdua</h3>
    <p id="jrConsentStatus">Memeriksa izin…</p>
    <details id="jrConsentDetails" open>
      <summary>Izin jurnal</summary>
      <p>Kalian berdua harus setuju sebelum bisa membaca atau menulis. Catatan dihapus dari database aktif jika Spark diputus.</p>
      <button id="jrConsent" type="button" disabled>Setujui akses</button>
    </details>
  </section>

  <details id="jrEditor" class="jr-panel" hidden>
    <summary>Tulis momen</summary>
    <form id="jrForm">
      <label>Jenis kenangan
        <select id="jrKind">
          <option value="note">Catatan</option>
          <option value="capsule">Kapsul waktu</option>
        </select>
      </label>

      <label>Judul
        <input id="jrTitle" maxlength="80"
          placeholder="Judul kenangan" required>
      </label>

      <label>Catatan
        <textarea id="jrBody" rows="4"
          maxlength="2000"
          placeholder="Tulis sesuatu buat partner..."
          required></textarea>
      </label>

      <label id="jrDateWrap" hidden>
        Tanggal dibuka (WIB)
        <input type="date" id="jrDate">
      </label>
      <small id="jrDraft55"></small>

      <button id="jrSubmit" type="submit">
        Simpan kenangan
      </button>
    </form>
  </details>

  <section id="jrTimelineWrap" hidden>
    <div class="jr-heading">
      <h3>Linimasa kenangan</h3>
      <button type="button" id="jrRefresh">
        Perbarui
      </button>
    </div>
    <div id="jrTimeline"></div>
  </section>

  <p id="jrStatus" role="status"
    aria-live="polite"></p>
`;

document.body.appendChild(dialog);

const trigger = document.createElement("button");

trigger.id = "journalOpen";
trigger.type = "button";
trigger.textContent = "Jurnal bersama";
trigger.className = "jr-open";
trigger.dataset.idea61 = "extra";

$("sparkDailyDialog").insertBefore(
  trigger,$("sdFeedback")
);

function notify(message) {
  $("jrStatus").textContent = message;
}

async function request(path,method="GET",body) {
  const token = store.DIRECT_TMA;

  if (!token) {
    throw new Error("Buka Journal melalui Telegram.");
  }

  const response = await fetch(
    API+"/api/spark/journal"+path,
    {
      method,
      cache:"no-store",
      headers:{
        "Authorization":"tma "+token,
        "Content-Type":"application/json"
      },
      signal:AbortSignal.timeout(15000),
      ...(body === undefined ? {} : {
        body:JSON.stringify(body)
      })
    }
  );

  const data = await response.json();

  if (!response.ok || data.ok === false) {
    throw new Error(
      data.message || "Journal gagal dimuat."
    );
  }

  return data;
}

const clean = v =>
  String(v || "").trim()
    .replace(/^@+/,"").toLowerCase();

function node(tag,text,className) {
  const e = document.createElement(tag);
  e.textContent = text;

  if (className) e.className = className;

  return e;
}

function formatDate(ts) {
  return new Intl.DateTimeFormat("id-ID",{
    dateStyle:"medium",
    timeZone:"Asia/Jakarta"
  }).format(new Date(ts));
}

function clearPrivateView() {
  document.dispatchEvent(new CustomEvent(
    "spark:journal-state",{detail:null}
  ));
  current = null;

  $("jrPet").textContent = "Spark";
  $("jrDays").textContent = "—";
  $("jrPartner").textContent = "";
  $("jrCount").textContent = "";

  $("jrEditor").hidden = true;
  $("jrEditor").open = false;
  $("jrTimelineWrap").hidden = true;
  $("jrTimeline").replaceChildren();

  $("jrConsent").disabled = true;
  $("jrConsentStatus").textContent = "Memeriksa izin…";
  $("jrConsentTitle").textContent = "Jurnal privat berdua";
  $("jrConsentDetails").open = true;
  $("jrPrivacy").classList.remove("jr-active64");
}

function setBusy(value) {
  busy = value;

  $("jrConsent").disabled = value || !current;
  $("jrSubmit").disabled = value;
  $("jrRefresh").disabled = value;

  $("jrTimeline")
    .querySelectorAll("button")
    .forEach(e => e.disabled = value);
}

function render(data) {
  const changedAccess = current?.active !== data.active;
  current = data;

  document.dispatchEvent(new CustomEvent(
    "spark:journal-state",{
      detail:{
        active:data.active,
        pairId:data.pairId,
        partner:data.partner,
        pane:dialog.dataset.pane63
      }
    }
  ));

  $("jrPet").textContent = data.petName || "Spark";
  $("jrDays").textContent = "Spark";
  $("jrPartner").textContent = "@"+data.partner;

  $("jrCount").textContent = data.active
    ? data.entries.length+"/100 kenangan"
    : "Journal belum aktif";

  $("jrConsentStatus").textContent = data.active
    ? "Hanya kalian berdua yang punya akses."
    : data.myConsent ? "Menunggu persetujuan partner."
    : data.partnerConsent ? "Partner sudah setuju. Giliran lu."
    : "Belum ada persetujuan.";
  if (changedAccess) $("jrConsentDetails").open = !data.active;
  $("jrPrivacy").classList.toggle("jr-active64",Boolean(data.active));
  $("jrConsent").textContent = data.myConsent ? "Tarik persetujuan" : "Setujui akses";

  const albumPane=dialog.dataset.pane63==="album";
  $("jrEditor").hidden = !data.active||albumPane;
  $("jrTimelineWrap").hidden = !data.active||albumPane;
  $("jrPrivacy").hidden = albumPane&&data.active;

  const list = $("jrTimeline");
  list.replaceChildren();

  if (!data.active || albumPane) return;

  if (!data.entries.length) {
    list.appendChild(node(
      "p",
      "Belum ada catatan bersama.",
      "jr-empty"
    ));
  }

  data.entries.forEach(entry => {
    const card = document.createElement("article");
    card.className = "jr-entry";

    card.appendChild(node(
      "small",
      formatDate(entry.created_at)+" · "+
      (entry.mine ? "Catatan lu" : "Catatan partner")
    ));

    card.appendChild(node(
      "h4",entry.title
    ));

    if (entry.kind === "capsule") {
      card.appendChild(node(
        "span",
        entry.locked
          ? "🔒 Kapsul waktu"
          : "Kapsul waktu terbuka",
        "jr-tag"
      ));
    }

    card.appendChild(node(
      "p",
      entry.locked
        ? "Terbuka pada "+entry.unlock_date+" (WIB)."
        : entry.body || ""
    ));


    if (entry.mine) {
      const del = node(
        "button","Hapus catatan","jr-delete"
      );

      del.type = "button";
      del.disabled = busy;

      del.onclick = () => removeEntry(entry.id);

      card.appendChild(del);
    }

    list.appendChild(card);
  });
}

async function reload(g,sessionId) {
  const data = await request("/"+sessionId);

  if (g !== generation || !dialog.open || ownerAtOpen!==ownerNow()) return;

  render(data);
}

async function action(fn) {
  if (busy || !session || !dialog.open || ownerAtOpen!==ownerNow()) return;

  const g = generation;
  const id = session;

  setBusy(true);
  notify("");

  try {
    await fn(id,g);

  } catch (err) {
    if (g !== generation) return;

    clearPrivateView();
    notify(err.message || "Journal gagal dimuat.");

  } finally {
    if (g === generation) setBusy(false);
  }
}

async function open(showAlbum=false) {
  if (!$("pairGate").hidden) return;

  const g = ++generation;
  const partner = clean($("p2Name").textContent);
  ownerAtOpen=ownerNow();
  currentDraft=draftStore.scope(ownerAtOpen,partner,"journal");

  clearPrivateView();
  session = null;
  dialog.dataset.pane63=showAlbum?"album":"journal";
  $("jrTitle63").textContent=showAlbum?"Album bersama":"Jurnal bersama";
  $("jrPrivacy").hidden=false;

  $("jrForm").reset();
  $("jrDateWrap").hidden = true;
  $("jrDate").required = false;
  $("jrDraft55").textContent="";

  $("sparkDailyDialog").close();

  dialog.showModal();

  setBusy(true);
  notify("Memuat jurnal…");

  try {
    const data = await request("/pairs");

    if (g !== generation || ownerAtOpen!==ownerNow()) return;

    const matches = data.pairs.filter(
      p => clean(p.partner) === partner
    );

    if (matches.length !== 1) {
      throw new Error(
        "Identitas pasangan belum ditemukan."
      );
    }

    session = matches[0].pairId;

    await reload(g,session);

    if (g===generation&&ownerAtOpen===ownerNow()){
      const draft=draftStore.read(currentDraft);
      if(!showAlbum&&current?.active&&draft&&draft.pair===session){
        $("jrEditor").open=true;
        $("jrKind").value=draft.kind;
        $("jrTitle").value=draft.title;
        $("jrBody").value=draft.body;
        $("jrDate").value=draft.date;
        $("jrDateWrap").hidden=draft.kind!=="capsule";
        $("jrDate").required=draft.kind==="capsule";
        $("jrDraft55").textContent="Draf belum dikirim · hanya di sesi ini.";
      }
      notify(showAlbum&&!current?.active?"Album terbuka setelah kedua partner menyetujui Jurnal.":"");

    }

  } catch (err) {
    if (g === generation) {
      notify(err.message || "Journal gagal dimuat.");
    }

  } finally {
    if (g === generation) setBusy(false);
  }
}

async function removeEntry(id) {
  if (!confirm("Hapus kenangan ini?")) return;

  await action(async (pair,g) => {
    await request(
      "/"+pair+"/entries/"+id,
      "DELETE"
    );

    await reload(g,pair);

    if (g === generation) {
      notify("Kenangan dihapus.");
    }
  });
}

$("jrConsent").onclick = () => {
  if (!current) return;

  const allow = !current.myConsent;

  if (!confirm(
    allow
      ? "Setujui akses jurnal bersama?"
      : "Jeda akses jurnal untuk kalian berdua?"
  )) return;

  action(async (pair,g) => {
    const data = await request(
      "/"+pair+"/consent",
      "POST",{allow}
    );

    if (g === generation) render(data);
  });
};

$("jrForm").addEventListener("input",()=>{
  if(!currentDraft||!session||!current?.active||ownerAtOpen!==ownerNow())return;
  const title=$("jrTitle").value,body=$("jrBody").value,date=$("jrDate").value,kind=$("jrKind").value;
  draftStore.write(currentDraft,title||body||date?{title,body,date,kind,pair:session}:null);
  $("jrDraft55").textContent=title||body||date?"Draf belum dikirim · hanya di sesi ini.":"";
});
$("jrKind").onchange = () => {
  const capsule = $("jrKind").value === "capsule";

  $("jrDateWrap").hidden = !capsule;
  $("jrDate").required = capsule;
};

$("jrForm").onsubmit = e => {
  e.preventDefault();

  action(async (pair,g) => {
    await request(
      "/"+pair+"/entries",
      "POST",
      {
        kind:$("jrKind").value,
        title:$("jrTitle").value.trim(),
        body:$("jrBody").value.trim(),
        unlockDate:$("jrDate").value
      }
    );

    if (g !== generation) return;

    draftStore.write(currentDraft,null);
    $("jrDraft55").textContent="";
    $("jrForm").reset();
    $("jrDateWrap").hidden = true;
    $("jrDate").required = false;

    $("jrEditor").open=false;
    await reload(g,pair);

    if (g === generation) {
      notify("Kenangan berhasil disimpan.");
    }
  });
};

$("jrRefresh").onclick = () =>
  action((pair,g) => reload(g,pair));

$("jrClose").onclick = () => dialog.close();

dialog.addEventListener("close",() => {
  generation++;
  session = null;
  busy = false;

  clearPrivateView();

  $("jrForm").reset();
  $("jrDate").required = false;
  notify("");
});

document.addEventListener("visibilitychange",() => {
  if (dialog.open && document.hidden) {
    dialog.close();
  }
});

trigger.onclick = () => open();
document.addEventListener("spark:album-open",()=>open(true));

// Refresh persetujuan dan isi ketika Journal aktif.
setInterval(() => {
  if(dialog.open&&ownerAtOpen!==ownerNow()){dialog.close();draftStore.scope(ownerNow(),"");return}
  if (dialog.open && session && !busy) {
    action((pair,g) => reload(g,pair));
  }
},10000);
