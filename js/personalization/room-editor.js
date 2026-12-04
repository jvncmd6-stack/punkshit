(function(){
  const P=window.PunkPersonalization;

  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

  P.roomScene=function(room,catalog,avatar,selected){
    const wall=catalog.walls[room.wall]||'#b7b5ac';
    const floor=catalog.floors[room.floor]||'#ae8863';

    let html=`<div data-room-stage style="
      position:relative;width:100%;aspect-ratio:3/2;
      overflow:hidden;border-radius:16px;
      background:${wall};isolation:isolate;
      touch-action:none">

      <div style="position:absolute;top:43%;bottom:0;
        left:0;right:0;background:${floor};
        background-image:repeating-linear-gradient(
        0deg,transparent 0px,transparent 22px,#0002 23px);
        border-top:5px solid #584c43"></div>

      <div style="position:absolute;left:0;top:0;
        bottom:57%;width:16%;background:#00000010">
      </div>`;

    const items=[...room.items].sort((a,b)=>a.z-b.z);

    for(const item of items){
      const meta=catalog.furniture.find(f=>f.id===item.type);
      if(!meta)continue;

      const active=item.id===selected;

      html+=`<div data-room-item="${item.id}" style="
        position:absolute;
        left:${item.x/480*100}%;
        top:${item.y/320*100}%;
        width:${meta.w*item.scale/480*100}%;
        height:${meta.h*item.scale/320*100}%;
        transform:translate(-50%,-50%) rotate(${item.rotation}deg);
        z-index:${item.z+1};
        cursor:grab;touch-action:none;
        outline:${active?'2px dashed #57d6ff':'none'};
        outline-offset:3px">
        ${P.renderFurniture(item.type)}
      </div>`;
    }

    if(avatar){
      html+=`<div style="position:absolute;left:45%;
        top:52%;width:15%;height:36%;
        pointer-events:none;z-index:18">
        ${P.renderAvatar(avatar)}
      </div>`;
    }

    if(room.lighting==='night'){
      html+=`<div style="position:absolute;inset:0;
        background:#14234e55;pointer-events:none;
        z-index:40"></div>`;
    }

    return html+'</div>';
  };

  P.mountRoom=function(root,state,changed){
    let selected='';
    let build=false;
    let drag=null;

    const undo=[];
    const redo=[];
    let lastAdd=0;
    let lastType='';

    function snapshot(){
      return JSON.parse(JSON.stringify(state.room));
    }

    function remember(previous){
      undo.push(previous);
      if(undo.length>40)undo.shift();
      redo.length=0;
    }

    function restore(room){
      state.room=room;
      selected='';
      changed();
      render();
    }


    const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({
      '&':'&amp;','<':'&lt;','>':'&gt;',
      '"':'&quot;',"'":'&#39;'
    })[c]);

    const btn=(name,act)=>`<button type="button"
      data-room-action="${act}">${name}</button>`;

    function current(){
      return state.room.items.find(i=>i.id===selected);
    }

    function drawScene(){
      const preview=root.querySelector('[data-room-preview]');
      if(preview)preview.innerHTML=P.roomScene(
        state.room,state.catalog,state.avatar,selected,build
      );
    }

    function select(field,values,active){
      return `<select data-room-field="${field}">
        ${values.map(v=>`<option value="${esc(v)}"
          ${v===active?'selected':''}>${esc(v)}</option>`
        ).join('')}
      </select>`;
    }

    function render(){
      const r=state.room;
      const c=state.catalog;
      const item=current();

      root.innerHTML=`
        <div class="ps-p-actions">
          <button data-room-mode="view"
            data-active="${!build?1:0}">View Mode</button>
          <button data-room-mode="build"
            data-active="${build?1:0}">Build Mode</button>
        </div>

        <div data-room-preview></div>

        ${build?`
          <div class="ps-p-actions">
            <button data-room-history="undo"
              ${undo.length?'':'disabled'}>↶ Undo</button>

            <button data-room-history="redo"
              ${redo.length?'':'disabled'}>↷ Redo</button>
          </div>

          <div data-room-trash
            style="padding:12px;margin:8px 0;
              text-align:center;border-radius:10px;
              background:#8d354326;color:#ef9ca5;
              border:1px dashed #a45c66">
            🗑 Drag furniture here to remove
          </div>

          ${item?`
            <button data-room-action="remove"
              style="width:100%;color:#ff9ba5">
              Remove selected furniture
            </button>
          `:''}
        `:''}


        <small class="ps-p-note">
          ${build?'Grid snapping aktif':
            'Tap lantai untuk berjalan · Tap furnitur untuk melihat nama'}
        </small>

        <div ${build?'':'hidden'}>
        <p class="ps-p-note">
          Pilih furnitur untuk mengatur posisi.
        </p>

        <div class="ps-p-grid">
          <label>Wallpaper
            ${select('wall',Object.keys(c.walls).filter(v=>P.canUse(c,'wall',v)),r.wall)}
          </label>
          <label>Floor
            ${select('floor',Object.keys(c.floors).filter(v=>P.canUse(c,'floor',v)),r.floor)}
          </label>
          <label>Lighting
            ${select('lighting',['day','night'],r.lighting)}
          </label>
          <label>Furniture
            ${select('selected',[''].concat(r.items.map(i=>i.id)),
              selected)}
          </label>
        </div>

        ${item && build?`
          <div class="ps-p-panel">
            <strong>${esc(c.furniture.find(
              f=>f.id===item.type)?.name||item.type)}</strong>
            <div class="ps-p-actions">
              ${btn('Flip','rotate')}
              ${btn('Bigger','bigger')}
              ${btn('Smaller','smaller')}
              ${btn('Front','front')}
              ${btn('Back','back')}
              ${btn('Remove','remove')}
            </div>
            <div class="ps-p-actions">
              ${btn('↑','up')}
              ${btn('↓','down')}
              ${btn('←','left')}
              ${btn('→','right')}
            </div>
          </div>`:''}

        <h4>Furniture Collection</h4>
        <div class="ps-p-furniture">
          ${c.furniture.filter(f=>P.canUse(c,'furniture',f.id)).map(f=>`
            <button type="button" data-room-add="${f.id}">
              <div>${P.renderFurniture(f.id)}</div>
              <small>${esc(f.name)}</small>
              <span>+ Add</span>
            </button>`).join('')}
        </div>
        <p class="ps-p-note">${r.items.length}/30 furniture</p>
        </div>`;

      drawScene();
    }

    root.onchange=e=>{
      const key=e.target.dataset.roomField;
      if(!key)return;

      if(key==='selected'){
        selected=e.target.value;
      }else if(['wall','floor','lighting'].includes(key)){
        remember(snapshot());
        state.room[key]=e.target.value;
        changed();
      }

      render();
    };

    root.onclick=e=>{
      const mode=e.target.closest('[data-room-mode]');

      if(mode){
        build=mode.dataset.roomMode==='build';
        selected='';
        return render();
      }



      const history=e.target.closest('[data-room-history]');

      if(history && build){
        const backward=history.dataset.roomHistory==='undo';
        const from=backward?undo:redo;
        const to=backward?redo:undo;

        if(!from.length)return;

        to.push(snapshot());
        return restore(from.pop());
      }

      const add=e.target.closest('[data-room-add]');
      if(add){
        if(state.room.items.length>=30){
          return alert('Kamar sudah penuh, maksimal 30 item.');
        }

        const type=add.dataset.roomAdd;

        const now=Date.now();

        if(type===lastType && now-lastAdd<650)return;

        lastType=type;
        lastAdd=now;


        selected='f-'+Date.now()+'-'+
          Math.random().toString(36).slice(2,9);

        const candidate=P.findFurniturePosition(state.room,{
          id:selected,type,x:240,y:200,
          scale:1,rotation:0,z:3
        });

        if(!candidate){
          selected='';
          return alert('Tidak ada ruang kosong untuk furnitur ini.');
        }

        build=true;
        remember(snapshot());
        state.room.items.push(candidate);

        changed();
        return render();
      }

      const target=e.target.closest('[data-room-action]');
      const item=current();

      if(!target || !item || !build)return;

      const before=snapshot();
      const previous={...item};

      switch(target.dataset.roomAction){
        case 'rotate':item.rotation=(item.rotation+90)%360;break;
        case 'bigger':item.scale=clamp(
          Number((item.scale+.1).toFixed(1)),.5,1.5);break;
        case 'smaller':item.scale=clamp(
          Number((item.scale-.1).toFixed(1)),.5,1.5);break;
        case 'front':item.y=clamp(item.y+10,0,320);break;
        case 'back':item.y=clamp(item.y-10,0,320);break;
        case 'up':item.y=clamp(item.y-5,0,320);break;
        case 'down':item.y=clamp(item.y+5,0,320);break;
        case 'left':item.x=clamp(item.x-5,0,480);break;
        case 'right':item.x=clamp(item.x+5,0,480);break;
        case 'remove':
          state.room.items=state.room.items.filter(
            i=>i.id!==selected);
          selected='';
          break;
        default:return;
      }

      if(target.dataset.roomAction!=='remove' &&
         P.roomCollision(state.room,item)){
        Object.assign(item,previous);
        return render();
      }

      remember(before);
      changed();
      render();
    };

    root.onpointerdown=e=>{
      const item=e.target.closest('[data-room-item]');
      if(!build || !item || drag)return;

      const stage=root.querySelector('[data-room-stage]');
      selected=item.dataset.roomItem;

      const model=current();
      if(!model)return;

      const box=stage.getBoundingClientRect();
      if(!box.width || !box.height)return;

      drag={
        id:e.pointerId,
        x:e.clientX,y:e.clientY,
        ox:model.x,oy:model.y,
        w:box.width,h:box.height,
        element:item,
        before:snapshot()
      };

      root.setPointerCapture(e.pointerId);
      e.preventDefault();
    };

    root.onpointermove=e=>{
      if(!drag || drag.id!==e.pointerId)return;

      const model=current();
      if(!model)return;

      const snap=n=>Math.round(n/5)*5;

      model.x=clamp(
        snap(drag.ox+(e.clientX-drag.x)*480/drag.w),
        0,480
      );

      model.y=clamp(
        snap(drag.oy+(e.clientY-drag.y)*320/drag.h),
        0,320
      );

      const g=P.roomGeometry(model);

      drag.element.style.left=g.x/480*100+'%';
      drag.element.style.top=g.y/320*100+'%';
      drag.element.style.zIndex=g.depth;



      const trash=root.querySelector('[data-room-trash]');

      if(trash){
        trash.style.background=overTrash(e)
          ?'#a84554':'#8d354326';
      }

      drag.element.style.outline=
        P.roomCollision(state.room,model)
          ?'2px solid #f56d78'
          :'2px solid #bdd96a';

    };



    function overTrash(e){
      const zone=root.querySelector('[data-room-trash]');

      if(!zone)return false;

      const b=zone.getBoundingClientRect();

      return e.clientX>=b.left &&
        e.clientX<=b.right &&
        e.clientY>=b.top &&
        e.clientY<=b.bottom;
    }

    function finish(e){
      if(!drag || drag.id!==e.pointerId)return;
      const model=current();

      if(model){
        if(e.type==='pointerup' && overTrash(e)){
          remember(drag.before);

          state.room.items=state.room.items.filter(
            i=>i.id!==model.id
          );

          selected='';
          changed();

        }else if(e.type==='pointercancel' ||
           P.roomCollision(state.room,model)){
          model.x=drag.ox;
          model.y=drag.oy;
        }else if(model.x!==drag.ox || model.y!==drag.oy){
          remember(drag.before);
          changed();
        }
      }

      drag=null;
      if(root.hasPointerCapture(e.pointerId)){
        root.releasePointerCapture(e.pointerId);
      }
      render();
    }

    root.onpointerup=finish;
    root.onpointercancel=finish;

    render();
  };
})();
