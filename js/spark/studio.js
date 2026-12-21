

/* Batch 21 - Spark Studio */

const $ = id => document.getElementById(id);

const THEMES = {
  pixel: {
    name: "Pixel OS",
    bg: "#102333",
    card: "#1d394b",
    fg: "#effaff",
    accent: "#7ee8bb",
    font: "monospace"
  },
  punk: {
    name: "Punk Magazine",
    bg: "#e9d99d",
    card: "#181818",
    fg: "#171717",
    accent: "#294cba",
    font: "Impact, system-ui"
  },
  retro: {
    name: "Retro Film",
    bg: "#d9c8ae",
    card: "#55483c",
    fg: "#33291f",
    accent: "#945a3a",
    font: "Georgia, serif"
  },
  midnight: {
    name: "Midnight",
    bg: "#101019",
    card: "#242433",
    fg: "#f1edf9",
    accent: "#c5b2e8",
    font: "system-ui"
  }
};

const SIZE = {
  "1:1": [1080,1080],
  "4:5": [1080,1350],
  "9:16": [1080,1920]
};

const dialog = $("studioDialog");
const canvas = $("studioCanvas");
const ctx = canvas.getContext("2d");

let duo = null;
let photos = [null,null];
let petImage = null;
let renderVersion = 0;
let ready = false;
let photoVersion = [0,0];
let pendingPhotos=[false,false];

function status(text) {
  $("studioStatus").textContent = text;
}

function snapshot() {
  return {
    pet: $("nm").textContent.trim() || "Spark",
    me: $("p1Name").textContent,
    partner: $("p2Name").textContent,
    days: Math.max(0, parseInt($("num").textContent,10) || 0),
    level: $("lvc").textContent,
    rarity: $("rare").textContent
  };
}

function loadImage(blob) {
  return new Promise((resolve,reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Gambar gagal dibaca"));
    };

    img.src = url;
  });
}

async function loadPet() {
  const svg = $("svg").cloneNode(true);
  svg.setAttribute("xmlns","http://www.w3.org/2000/svg");
  svg.setAttribute("width","600");
  svg.setAttribute("height","744");

  svg.removeAttribute("style");

  const blob = new Blob(
    [new XMLSerializer().serializeToString(svg)],
    {type:"image/svg+xml"}
  );

  return loadImage(blob);
}

function box(x,y,w,h,color,r=0) {
  ctx.fillStyle = color;
  ctx.beginPath();

  if (r && ctx.roundRect) {
    ctx.roundRect(x,y,w,h,r);
  } else {
    ctx.rect(x,y,w,h);
  }

  ctx.fill();
}

function text(value,x,y,size,color,font,
              weight=600,align="left",max=960) {
  ctx.font = `${weight} ${size}px ${font}`;
  const width = ctx.measureText(value).width;

  if (width > max) {
    size = Math.max(18,size*max/width);
    ctx.font = `${weight} ${size}px ${font}`;
  }

  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(value,x,y,max);
}

function contain(img,x,y,w,h) {
  if (!img) return;

  const scale = Math.min(
    w/img.width,h/img.height
  );

  const nw = img.width*scale;
  const nh = img.height*scale;

  ctx.drawImage(
    img,x+(w-nw)/2,y+(h-nh)/2,nw,nh
  );
}

function cover(img,x,y,w,h,adj={zoom:100,x:0,y:0}) {
  const scale = Math.max(
    w/img.width,h/img.height
  ) * adj.zoom/100;

  const sw = Math.min(img.width,w/scale);
  const sh = Math.min(img.height,h/scale);

  const sx = (img.width-sw)*(adj.x+100)/200;
  const sy = (img.height-sh)*(adj.y+100)/200;

  ctx.drawImage(img,sx,sy,sw,sh,x,y,w,h);
}

function photo(img,name,x,y,w,h,t,adj) {
  box(x,y,w,h,t.card,12);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x+12,y+12,w-24,h-24);
  ctx.clip();

  if (img) {
    cover(img,x+12,y+12,w-24,h-24,adj);
  } else {
    text(
      name.replace(/^@/,"").slice(0,1).toUpperCase(),
      x+w/2,y+h/2+45,130,
      "#ffffff",t.font,700,"center",w-40
    );
  }

  ctx.restore();
}

function decoration(W,H,t,key) {
  if (key === "pixel") {
    for (let i=0;i<7;i++) {
      box(54+i*24,40,16,16,t.accent);
    }
    box(W-90,40,34,16,t.accent);
  }

  if (key === "punk") {
    ctx.save();
    ctx.translate(W-170,H-230);
    ctx.rotate(-.15);
    box(-115,-20,230,32,t.accent);
    ctx.restore();
  }

  if (key === "retro") {
    for (let i=0;i<8;i++) {
      box(22,70+i*(H-140)/8,15,24,t.card);
      box(W-37,70+i*(H-140)/8,15,24,t.card);
    }
  }
}

function layout62({W,H,t}){
  const layout=$("studioLayout").value;
  const available=H-280;
  const frame=(i,x,y,w,h,angle=0)=>{
    ctx.save();ctx.translate(x+w/2,y+h/2);ctx.rotate(angle);
    box(-w/2-8,-h/2-8,w+16,h+55,"#f5ecde",8);
    photo(photos[i],i?duo.partner:duo.me,-w/2,-h/2,w,h,t);
    text(i?duo.partner:duo.me,0,h/2+31,22,"#251e29",t.font,700,"center",w-30);
    ctx.restore();
  };
  if(layout==="film"){
    box(162,140,756,available+34,"#17171e",16);
    for(let y=162;y<140+available;y+=65)for(const x of [178,872])box(x,y,27,19,"#f5ecde",3);
    const h=(available-108)/2;frame(0,241,165,598,h);frame(1,241,215+h,598,h);
  }else if(layout==="stack"){
    const h=available*.56,w=557;
    frame(0,149,150,w,h,-.12);frame(1,375,150+available*.38,w,h,.105);
  }else{
    const h=available*.76,w=418;
    frame(0,101,150,w,h);frame(1,561,150,w,h);
    text("DUO / VOL. 01",W/2,150+h+111,56,t.accent,t.font,800,"center",W-110);
  }
}

function render() {
  if (!duo || !ctx) return;

  const key = $("studioTheme").value;
  const t = THEMES[key];
  const [W,H] = SIZE[$("studioRatio").value];
  const mode = $("studioMode").value;
  const center = W/2;

  canvas.width = W;
  canvas.height = H;

  box(0,0,W,H,t.bg);
  decoration(W,H,t,key);

  text("PUNKSHIT.OS",60,100,34,t.accent,t.font,700);
  text("SPARK STUDIO",W-60,100,27,t.fg,t.font,600,"right");

  if (mode === "photo") {
    layout62({W,H,t});

  } else {
    const milestone = mode === "milestone";

    text(
      milestone ? "STILL BURNING" : duo.pet,
      center,210,84,t.fg,t.font,800,"center"
    );

    text(
      "SPARK",
      center,320,100,t.accent,t.font,800,"center"
    );

    const top = 340;
    const bottom = H-225;

    contain(
      petImage,200,top,680,Math.max(240,bottom-top)
    );

    text(
      milestone ? duo.pet : duo.level,
      center,H-170,42,t.fg,t.font,700,"center"
    );

    text(
      `${duo.me} × ${duo.partner}`,
      center,H-105,30,t.fg,t.font,600,"center"
    );
  }

  text(
    "SPARK BUDDIES / ONE GROUP",
    center,H-42,22,t.fg,t.font,500,"center"
  );

  $("studioPhotoFields").hidden = mode !== "photo";
  $("studioLayout").parentElement.hidden = mode !== "photo";
  ready = mode === "photo" ? photos.some(Boolean)&&!pendingPhotos.some(Boolean) : Boolean(petImage);

  $("studioSave").disabled = !ready;
  $("studioShare").disabled = !ready;
}

async function pickPhoto(index,input) {
  const session = renderVersion, revision = ++photoVersion[index];
  const file = input.files?.[0];
  photos[index] = null;
  pendingPhotos[index]=false;
  render(); // Invalidate the exported canvas before checking or decoding the replacement.
  if (!file) return status("Foto dilepas.");
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type) || file.size > 10*1024*1024) {
    input.value = "";
    return status("Foto sebelumnya dilepas. Gunakan JPG, PNG atau WebP maksimal 10 MB.");
  }
  pendingPhotos[index]=true;render();
  status("Memuat foto…");

  try {
    const image = await loadImage(file);

    if (session !== renderVersion
        || revision !== photoVersion[index]) return;

    if (image.width*image.height > 25000000) {
      throw new Error("Resolusi foto terlalu besar");
    }

    pendingPhotos[index]=false;
    photos[index] = image;

    status("Foto siap.");
    render();
  } catch (err) {
    if (session !== renderVersion || revision !== photoVersion[index]) return;
    pendingPhotos[index]=false;render();
    input.value = "";
    status(err.message || "Foto gagal dibuka.");
  }
}

async function openStudio(mode="photo") {
  if (!$("pairGate").hidden) return;

  const version = ++renderVersion;

  duo = snapshot();
  $("studioLayout").value="film";
  petImage = null;
  photos = [null,null];
  pendingPhotos=[false,false];

  $("studioPhotoA").value = "";
  $("studioPhotoB").value = "";

  $("studioMode").value = mode==="photo"?"photo":"card";
  $("studioName").textContent = duo.pet;
  $("studioDuo").textContent =
    `${duo.me} × ${duo.partner}`;

  $("sparkDailyDialog").close();

  if (!dialog.open) dialog.showModal();

  status(mode==="photo"?"Tambah minimal satu foto untuk menyimpan. Slot kedua opsional.":"Menyiapkan karakter…");
  render();

  try {
    const image = await loadPet();

    if (version !== renderVersion) return;

    petImage = image;
    render();
    if($("studioMode").value!=="photo")status("Siap disimpan.");
  } catch (_) {
    if($("studioMode").value!=="photo")status("Karakter gagal dimuat. Foto duo tetap tersedia.");
  }
}

function getBlob() {
  return new Promise((resolve,reject) => {
    canvas.toBlob(
      blob => blob
        ? resolve(blob)
        : reject(new Error("Ekspor gagal")),
      "image/png"
    );
  });
}

function filename() {
  const name = duo.pet.replace(
    /[^\p{L}\p{N}_-]+/gu,"-"
  ) || "spark";

  return `spark-${name}-${$("studioMode").value==="photo"?$("studioLayout").value:$("studioMode").value}.png`;
}

async function saveStudio(share=false) {
  if (!ready) return;

  const version = renderVersion, photoState=photoVersion.join(":");
  const name = filename();

  try {
    const blob = await getBlob();

    if (version !== renderVersion || photoState!==photoVersion.join(":") || !ready) return;

    const file = new File(
      [blob],name,{type:"image/png"}
    );

    if (share && navigator.canShare?.({files:[file]})) {
      await navigator.share({
        files:[file],title:duo.pet
      });

      return status("Konten berhasil dibagikan.");
    }

    if (share) return status("Berbagi file tidak tersedia di perangkat ini. Pilih Simpan PNG untuk mengunduh.");

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = name;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url),30000);

    status("Permintaan unduh dikirim.");
  } catch (err) {
    if (err.name !== "AbortError") {
      status("Gagal ekspor. Coba lagi.");
    }
  }
}



window.openSparkStudio61=openStudio;
$("studioOpen").onclick = ()=>openStudio();
$("studioClose").onclick = () => dialog.close();

dialog.addEventListener("close",() => {
  renderVersion++;
  photos = [null,null];
  pendingPhotos=[false,false];
  petImage = null;
  ready = false;
  duo = null;
  canvas.width = 1;
  canvas.height = 1;
});

["studioMode","studioRatio","studioTheme","studioLayout"]
  .forEach(id => {
    $(id).onchange = render;
  });

$("studioPhotoA").onchange = e =>
  pickPhoto(0,e.target);

$("studioPhotoB").onchange = e =>
  pickPhoto(1,e.target);

for (const [index,key] of ["A","B"].entries()){
  $("studioClear"+key).onclick=()=>{
    const input=$("studioPhoto"+key);input.value="";pickPhoto(index,input);
  };
}
$("studioSave").onclick = () => saveStudio(false);
$("studioShare").onclick = () => saveStudio(true);


export function getStudioAlbumSnapshot() {
  if (!dialog.open || !ready || !duo) return null;

  return {
    partner:duo.partner,
    canvas,
    session:renderVersion
  };
}
