import { $, hap, normUsn, day, store, toast } from "./state.js?v=3301";

import {renderHome61} from "./home61.js?v=6423";

const esc = value => String(value ?? "").replace(
  /[&<>"']/g,
  char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[char]
);

export function renderHub({ onOpenSlot, onSendAction, onSendInvite }) {
  const {MY_USN,PAIRS,INCOMING,OUTGOING,WARGA_MEMBERS}=store;
  const grid=$("slotsGrid"),find=$("findSpark");
  $("sparkInviteCount61").textContent=INCOMING.length+OUTGOING.length||'';
  const jump=$("sparkInviteJump61");
  jump.hidden=!INCOMING.length;
  jump.textContent=INCOMING.length?INCOMING.length+' undangan masuk':'';
  jump.onclick=()=>{
    $("sparkManage61").open=true;find.value='';
    document.querySelector('[data-s35="invite"]').click();
    const target=$("incomingListWrap").querySelector('[data-acc-from]');
    target?.focus({preventScroll:true});target?.scrollIntoView({block:"center"});
  };
  renderHome61({onOpenSlot});
  $("myUsnBadge").textContent=(MY_USN?"@"+MY_USN+" · ":"")+PAIRS.length+" relasi";
  const pairs=PAIRS.map((p,i)=>`<button type="button" class="vrel" data-open-slot="${i}" data-name="${esc(p.partnerUsername)}"><span><b>@${esc(p.partnerUsername)}</b><small>${esc(p.petName||"Buka Spark")}</small></span><i>›</i></button>`).join("");
  const pending=OUTGOING.map(o=>`<div class="vrel" data-name="${esc(o.targetUsername)}"><span>@${esc(o.targetUsername)}<small>Menunggu jawaban</small></span><button data-cancel-to="${esc(o.targetUsername)}">Batalkan</button></div>`).join("");
  grid.innerHTML=pairs+pending+'<p id="sparkEmpty"></p>';
  grid.querySelectorAll("[data-open-slot]").forEach(el => {
    el.onclick = () => onOpenSlot(Number(el.dataset.openSlot));
  });
  grid.querySelectorAll("[data-cancel-to]").forEach(btn => {
    btn.onclick = async e => {
      e.stopPropagation();
      const target = btn.dataset.cancelTo;
      btn.disabled = true;
      const res = await onSendAction({
        type: "SPARK_INVITE_CANCEL",
        targetUsername: target
      });

      if (res?.ok === true) {
        toast("Ajakan dibatalkan.");
      } else {
        btn.disabled = false;
      }
    };
  });

  const incWrap = $("incomingListWrap");
  incWrap.innerHTML = INCOMING.map(inv => {
    const u = normUsn(inv.fromUsername);
    return `<div class="pg-box" data-name="${esc(u)}">
      <h3>📩 Ajakan Spark dari @${esc(u)}</h3>
      <p>Terima jika kamu ingin terhubung.</p>
      <div class="pg-box-act">
        <button class="pg-btn" data-acc-from="${esc(u)}">Terima</button>
        <button class="pg-btn danger" data-dec-from="${esc(u)}">Tolak</button>
      </div>
    </div>`;
  }).join("");

  incWrap.querySelectorAll("[data-acc-from]").forEach(btn => {
    btn.onclick = async () => {
      const from = btn.dataset.accFrom;
      btn.disabled = true;
      const res = await onSendAction({
        type: "SPARK_INVITE_ACCEPT",
        fromUsername: from,
        byUsername: store.MY_USN
      });

      if (res?.ok === true) {
        toast(`Terhubung dengan @${from}!`);
      } else {
        btn.disabled = false;
      }
    };
  });
  incWrap.querySelectorAll("[data-dec-from]").forEach(btn => {
    btn.onclick = async () => {
      const from = btn.dataset.decFrom;
      btn.disabled = true;
      const res = await onSendAction({
        type: "SPARK_INVITE_DECLINE",
        fromUsername: from,
        byUsername: store.MY_USN
      });

      if (res?.ok === true) {
        toast(`Ajakan dari @${from} ditolak.`);
      } else {
        btn.disabled = false;
      }
    };
  });


  const tabs=$("pairGate").querySelectorAll("[data-s35]");
  tabs.forEach(btn=>{
    if(btn.dataset.s35==="invite")btn.textContent="Undangan · "+(INCOMING.length+OUTGOING.length);
    btn.onclick=()=>{
      tabs.forEach(t=>t.setAttribute("aria-pressed",String(t===btn)));
      grid.scrollTop=0;
      find.oninput();
    };
  });
  find.oninput=()=>{
    const tab=$("pairGate").querySelector('[data-s35][aria-pressed="true"]').dataset.s35;
    const q=normUsn(find.value);
    let n=0;
    for(const el of $("pairGate").querySelectorAll("[data-name]")){
      el.hidden=!normUsn(el.dataset.name).includes(q) ||
        (tab!=="all" && el.hasAttribute("data-open-slot")!==(tab==="pair"));
      if(!el.hidden)n++;
    }
    $("sparkEmpty").hidden=!!n;
    $("sparkEmpty").textContent=q?"Tidak ada hasil.":tab==="invite"?"Belum ada undangan.":"Belum ada relasi. Undang warga dengan username mereka.";
  };
  find.oninput();
  const wrap = $("wargaList"), lbl = $("wargaListLabel");
  const existingSet = new Set([
    normUsn(store.MY_USN),
    ...store.PAIRS.map(p => normUsn(p.partnerUsername)),
    ...INCOMING.map(i=>normUsn(i.fromUsername)),
    ...store.OUTGOING.map(o => normUsn(o.targetUsername))
  ]);
  const others = WARGA_MEMBERS.filter(m => {
    const usn = normUsn(m.username || m.usn);
    return usn && !existingSet.has(usn);
  });

  if (!others.length) {
    lbl.textContent = "Cara Ajak Teman";
    wrap.innerHTML = `<div class="pg-rules">Ketik <b>@username</b> temanmu di kolom atas lalu klik <b>Kirim Ajakan</b>.</div>`;
    return;
  }

  lbl.textContent = `Saran warga (${Math.min(25,others.length)})`;
  wrap.innerHTML = others.slice(0, 25).map(m => {
    const usn = normUsn(m.username || m.usn);
    const dispName = m.name ? ` (${m.name})` : "";
    const rank = m.rank || m.title || "Warga Punk";
    return `<div class="pg-user"><div class="pg-user-info"><b>@${esc(usn)}${esc(dispName)}</b><small>${esc(rank)}</small></div><button class="pg-invite" data-usn="${esc(usn)}">Ajak @${esc(usn)}</button></div>`;
  }).join("");
  wrap.querySelectorAll("[data-usn]").forEach(btn => {
    btn.onclick = () => onSendInvite(btn.dataset.usn);
  });
}
