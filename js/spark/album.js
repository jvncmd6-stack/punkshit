import "./recap.js?v=3301";
import { store } from "./state.js?v=3301";
import { getStudioAlbumSnapshot } from "./studio.js?v=6301";

const $ = id => document.getElementById(id);

const API =
  "https://punkshit-os.eastasia.cloudapp.azure.com/api/spark/journal";

const clean = v =>
  String(v || "").trim()
    .replace(/^@+/,"").toLowerCase();

let current = null;
let version = 0;
let urls = [];
let loading = false;
let saving = false;
let controller = new AbortController();

async function api(
  path,method="GET",body=null,binary=false,
  signal=AbortSignal.timeout(20000)
) {
  const token = store.DIRECT_TMA;

  if (!token) {
    throw new Error("Buka melalui Telegram.");
  }

  const headers = {
    Authorization:"tma "+token
  };

  if (body instanceof Blob) {
    headers["Content-Type"] = "image/jpeg";
  }

  const res = await fetch(API+path,{
    method,
    headers,
    cache:"no-store",
    signal,
    ...(body ? {body} : {})
  });

  if (!res.ok) {
    const err = await res.json().catch(()=>({}));

    throw new Error(
      err.message || "Album gagal diakses."
    );
  }

  return binary ? res.blob() : res.json();
}

function element(tag,text,className) {
  const node = document.createElement(tag);

  if (text) node.textContent = text;
  if (className) node.className = className;

  return node;
}

const album = element("section");
album.id = "memoryAlbum";
album.hidden = true;

album.innerHTML = `
  <div class="jr-heading">
    <h3 id="albumTitle55">Album bersama</h3>
    <button type="button" id="albumRefresh">
      Perbarui
    </button>
  </div>
  <p id="albumCount"></p>
  <div id="albumGrid"></div>
  <p id="albumStatus" role="status"></p>
`;

$("jrTimelineWrap").before(album);

function clearImages() {
  for (const url of urls) {
    URL.revokeObjectURL(url);
  }

  urls = [];
  $("albumGrid").replaceChildren();
}

function clear() {
  version++;
  controller.abort();
  controller = new AbortController();

  current = null;
  loading = false;
  album.hidden = true;

  clearImages();

  $("albumCount").textContent = "";
  $("albumStatus").textContent = "";
}

function status(text) {
  $("albumStatus").textContent = text;
}

function stillActive(v,pair) {
  return v === version
    && current === pair
    && $("journalDialog").open
    && !document.hidden;
}

async function openPhoto(photo,img,v,pair,button) {
  button.disabled = true;

  try {
    const blob = await api(
      `/${pair}/photos/${photo.id}`,
      "GET",null,true,controller.signal
    );

    if (!stillActive(v,pair)) return;

    const url = URL.createObjectURL(blob);
    urls.push(url);

    img.src = url;
    img.hidden = false;
    button.hidden = true;
  } catch (err) {
    if (stillActive(v,pair)) {
      status(err.message);
    }
  } finally {
    button.disabled = false;
  }
}

async function loadAlbum(force=false) {
  if (!current || loading) return;

  const pair = current;
  const v = version;

  loading = true;

  if (force) clearImages();

  try {
    const data = await api(
      `/${pair}/photos`,
      "GET",null,false,controller.signal
    );

    if (!stillActive(v,pair)) return;

    $("albumCount").textContent =
      `${data.photos.length}/${data.max} foto`;

    clearImages();

    const grid = $("albumGrid");

    if (!data.photos.length) {
      grid.appendChild(element(
        "p","Belum ada foto bersama. Simpan foto dari Studio setelah kalian sama-sama menyetujui Jurnal."
      ));
    }

    for (const item of data.photos) {
      const card = element(
        "article","","album-card"
      );

      const img = document.createElement("img");
      img.alt = "Kenangan "+item.petName;
      img.hidden = true;

      const view = element(
        "button","Lihat foto"
      );

      view.type = "button";

      view.onclick = () => openPhoto(
        item,img,v,pair,view
      );

      card.append(img,view);

      card.appendChild(element(
        "strong",item.petName
      ));

      card.appendChild(element(
        "small",`${
          new Intl.DateTimeFormat("id-ID",{
            dateStyle:"medium",
            timeZone:"Asia/Jakarta"
          }).format(new Date(item.createdAt))
        }`
      ));

      if (item.mine) {
        const del = element(
          "button","Hapus","album-delete"
        );

        del.type = "button";

        del.onclick = async () => {
          if (!confirm("Hapus foto ini dari album?")) {
            return;
          }

          del.disabled = true;

          try {
            await api(
              `/${pair}/photos/${item.id}`,
              "DELETE",null,false,controller.signal
            );

            if (stillActive(v,pair)) {
              await loadAlbum(true);
            }
          } catch (err) {
            if (stillActive(v,pair)) {
              status(err.message);
            }
          } finally {
            del.disabled = false;
          }
        };

        card.appendChild(del);
      }

      grid.appendChild(card);
    }

    status("");
  } catch (err) {
    if (stillActive(v,pair)) {
      clearImages();
      status(err.message);
    }
  } finally {
    if (v === version) loading = false;
  }
}

document.addEventListener(
  "spark:journal-state",event => {
    const data = event.detail;

    if (!data?.active || data.pane!=="album") {
      clear();
      return;
    }

    if (current !== data.pairId) {
      clear();
      current = data.pairId;
      $("albumTitle55").textContent=data.partner?"Album bersama @"+data.partner:"Album bersama";
      album.hidden = false;
      loadAlbum();
    }
  }
);

$("albumRefresh").onclick = () => loadAlbum(true);

$("journalDialog").addEventListener(
  "close",clear
);

document.addEventListener(
  "visibilitychange",() => {
    if (document.hidden) clear();
  }
);

async function compress(source) {
  const c = document.createElement("canvas");

  const scale = Math.min(
    1,1080/Math.max(source.width,source.height)
  );

  c.width = Math.max(
    1,Math.round(source.width*scale)
  );

  c.height = Math.max(
    1,Math.round(source.height*scale)
  );

  const x = c.getContext("2d");

  x.fillStyle = "#101014";
  x.fillRect(0,0,c.width,c.height);
  x.drawImage(source,0,0,c.width,c.height);

  for (const quality of [
    .85,.75,.65,.55,.4,.3,.2
  ]) {
    const blob = await new Promise(resolve =>
      c.toBlob(resolve,"image/jpeg",quality)
    );

    if (blob
        && blob.type === "image/jpeg"
        && blob.size <= 512000) {
      return blob;
    }
  }

  throw new Error(
    "Foto terlalu besar untuk album."
  );
}

const save = element(
  "button","Simpan ke Album Bersama","album-save"
);

save.type = "button";

$("studioShare").after(save);

save.onclick = async () => {
  if (saving) return;

  const studio = getStudioAlbumSnapshot();

  if (!studio) {
    $("studioStatus").textContent =
      "Siapkan konten terlebih dahulu.";
    return;
  }

  saving = true;
  save.disabled = true;

  try {
    $("studioStatus").textContent =
      "Memeriksa akses Journal...";

    const data = await api("/pairs");

    const matches = data.pairs.filter(
      p => clean(p.partner)
        === clean(studio.partner)
    );

    if (matches.length !== 1
        || !matches[0].active) {
      throw new Error(
        "Aktifkan Shared Journal bersama partner dulu."
      );
    }

    const pair = matches[0];

    if (!confirm(
      "Simpan foto ke album bersama @"+
      pair.partner+"? Partner juga dapat melihatnya."
    )) return;

    const latest = getStudioAlbumSnapshot();

    if (!latest || latest.session !== studio.session) {
      throw new Error("Sesi Studio sudah berubah.");
    }

    $("studioStatus").textContent =
      "Mengompresi foto...";

    const blob = await compress(latest.canvas);

    if (getStudioAlbumSnapshot()?.session
        !== studio.session) {
      throw new Error("Sesi Studio sudah berubah.");
    }

    await api(
      `/${pair.pairId}/photos`,"POST",blob
    );

    $("studioStatus").textContent =
      "Foto berhasil masuk Shared Album.";

  } catch (err) {
    $("studioStatus").textContent = err.message;
  } finally {
    saving = false;
    save.disabled = false;
  }
};
