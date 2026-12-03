
/* Batch 21.1 - Photobooth Customizer */

export function createPhotobooth(canvas, redraw) {
  const $ = id => document.getElementById(id);
  const fields = $("studioPhotoFields");

  const defaults = () => ({
    visible: true,
    x: .5,
    y: .65,
    size: 100,
    frame: "classic",
    photos: [
      {zoom:100,x:0,y:0},
      {zoom:100,x:0,y:0}
    ]
  });

  let state = defaults();
  let selected = 0;
  let dragging = false;
  let hit = null;

  const panel = document.createElement("div");

  panel.className = "pb-controls";

  panel.innerHTML = `
    <h3>Frame Collection</h3>

    <label>Layout foto
      <select id="pbFrame">
        <option value="classic">Classic Duo</option>
        <option value="pixel">Pixel Window</option>
        <option value="polaroid">Polaroid</option>
        <option value="strip">Photostrip</option>
        <option value="magazine">Magazine</option>
      </select>
    </label>

    <h3>Karakter api</h3>

    <label class="pb-check">
      <input type="checkbox" id="pbVisible" checked>
      Tampilkan karakter
    </label>

    <label>Posisi
      <select id="pbPosition">
        <option value="center">Tengah</option>
        <option value="left">Kiri</option>
        <option value="right">Kanan</option>
        <option value="bottom">Bawah</option>
        <option value="free">Bebas</option>
      </select>
    </label>

    <label>Ukuran · <span id="pbSizeValue">100%</span>
      <input type="range" id="pbSize"
        min="50" max="180" value="100">
    </label>

    <label>Horizontal
      <input type="range" id="pbX"
        min="10" max="90" value="50">
    </label>

    <label>Vertikal
      <input type="range" id="pbY"
        min="20" max="85" value="65">
    </label>

    <p class="pb-hint">
      Geser karakter langsung pada preview.
    </p>

    <h3>Atur foto</h3>

    <label>Pilih foto
      <select id="pbPhoto">
        <option value="0">Foto lu</option>
        <option value="1">Foto partner</option>
      </select>
    </label>

    <label>Zoom · <span id="pbZoomValue">100%</span>
      <input type="range" id="pbZoom"
        min="100" max="250" value="100">
    </label>

    <label>Geser horizontal
      <input type="range" id="pbPhotoX"
        min="-100" max="100" value="0">
    </label>

    <label>Geser vertikal
      <input type="range" id="pbPhotoY"
        min="-100" max="100" value="0">
    </label>

    <button type="button" id="pbReset">
      Reset pengaturan
    </button>
  `;

  fields.appendChild(panel);

  function update() {
    $("pbVisible").checked = state.visible;
    $("pbFrame").value = state.frame;
    $("pbSize").value = state.size;
    $("pbSizeValue").textContent = state.size + "%";
    $("pbX").value = Math.round(state.x*100);
    $("pbY").value = Math.round(state.y*100);

    const item = state.photos[selected];

    $("pbPhoto").value = selected;
    $("pbZoom").value = item.zoom;
    $("pbZoomValue").textContent = item.zoom + "%";
    $("pbPhotoX").value = item.x;
    $("pbPhotoY").value = item.y;
  }

  function reset(renderNow=true) {
    state = defaults();
    selected = 0;
    hit = null;
    dragging = false;
    $("pbPosition").value = "center";
    update();
    if (renderNow) redraw();
  }

  $("pbFrame").onchange = e => {
    state.frame = e.target.value;
    redraw();
  };

  $("pbVisible").onchange = e => {
    state.visible = e.target.checked;
    redraw();
  };

  $("pbPosition").onchange = e => {
    const positions = {
      center:[.5,.65],
      left:[.23,.65],
      right:[.77,.65],
      bottom:[.5,.80]
    };

    const pos = positions[e.target.value];

    if (pos) {
      [state.x,state.y] = pos;
      update();
      redraw();
    }
  };

  $("pbSize").oninput = e => {
    state.size = Number(e.target.value);
    update();
    redraw();
  };

  ["pbX","pbY"].forEach((id,i) => {
    $(id).oninput = e => {
      state[i ? "y" : "x"] =
        Number(e.target.value)/100;

      $("pbPosition").value = "free";
      redraw();
    };
  });

  $("pbPhoto").onchange = e => {
    selected = Number(e.target.value);
    update();
  };

  [
    ["pbZoom","zoom"],
    ["pbPhotoX","x"],
    ["pbPhotoY","y"]
  ].forEach(([id,key]) => {
    $(id).oninput = e => {
      state.photos[selected][key] =
        Number(e.target.value);

      update();
      redraw();
    };
  });

  $("pbReset").onclick = () => reset();

  function pointer(e) {
    const r = canvas.getBoundingClientRect();

    return {
      x:(e.clientX-r.left)/r.width,
      y:(e.clientY-r.top)/r.height
    };
  }

  canvas.addEventListener("pointerdown", e => {
    if ($("studioMode").value !== "photo"
        || !state.visible || !hit) return;

    const pos = pointer(e);

    if (pos.x < hit.left || pos.x > hit.right
        || pos.y < hit.top || pos.y > hit.bottom) {
      return;
    }

    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
  });

  canvas.addEventListener("pointermove", e => {
    if (!dragging) return;

    const pos = pointer(e);

    state.x = Math.max(.1,Math.min(.9,pos.x));
    state.y = Math.max(.2,Math.min(.85,pos.y));

    $("pbPosition").value = "free";
    update();
    redraw();
  });

  ["pointerup","pointercancel","lostpointercapture"]
    .forEach(event => {
      canvas.addEventListener(event,() => {
        dragging = false;
      });
    });

  function draw(o) {
    const {
      W,H,t,duo,photos,petImage,
      box,text,photo,contain
    } = o;

    const cx = W/2;
    const frame = state.frame;

    text(
      "SAME FREQUENCY",
      60,190,70,t.fg,t.font,800
    );

    let frames;

    if (frame === "strip") {
      const w = Math.min(720,W*.72);
      const ph = Math.min(320,(H-440)/2);

      frames = [
        [(W-w)/2,230,w,ph],
        [(W-w)/2,270+ph,w,ph]
      ];
    } else {
      const ph = Math.min(740,H*.43);
      const py = Math.max(235,(H-ph)/2-35);

      frames = [
        [65,py,460,ph],
        [555,py,460,ph]
      ];
    }

    frames.forEach(([x,y,w,ph],i) => {
      const name = i ? duo.partner : duo.me;

      if (frame === "polaroid") {
        box(x-7,y-7,w+14,ph+65,"#f5f1e8",5);
      }

      if (frame === "pixel") {
        box(x-5,y-28,w+10,ph+35,t.accent,0);

        text(
          i ? "PARTNER.EXE" : "USER.EXE",
          x+10,y-8,17,t.bg,"monospace",700
        );
      }

      if (frame === "magazine") {
        box(x-5,y-5,w+10,ph+10,t.accent,0);
      }

      photo(
        photos[i],name,x,y,w,ph,t,
        state.photos[i]
      );

      const inside = frame === "strip";

      if (inside) {
        box(x+15,y+ph-65,w-30,48,"#181818",4);
      }

      text(
        name,
        x+w/2,
        inside ? y+ph-32 : y+ph+37,
        28,
        inside ? "#ffffff"
          : frame === "polaroid" ? "#252525" : t.fg,
        t.font,600,"center",w-35
      );
    });

    text(
      duo.pet,cx,H-145,60,t.fg,
      t.font,800,"center"
    );

    text(
      `${duo.days} DAYS TOGETHER`,
      cx,H-95,32,t.accent,
      t.font,700,"center"
    );

    hit = null;

    if (state.visible && petImage) {
      const size = 300*state.size/100;
      const petW = size;
      const petH = size*1.24;

      const px = Math.max(
        0,Math.min(W-petW,W*state.x-petW/2)
      );

      const py = Math.max(
        170,Math.min(H-175-petH,H*state.y-petH/2)
      );

      contain(petImage,px,py,petW,petH);

      hit = {
        left:px/W,
        right:(px+petW)/W,
        top:py/H,
        bottom:(py+petH)/H
      };
    }
  }

  update();

  return {
    draw,
    reset,
    get visible() {
      return state.visible;
    }
  };
}
