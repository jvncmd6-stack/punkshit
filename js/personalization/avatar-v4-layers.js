(function(){
  const O='#302b35';
  function color(v,fallback){
    return /^#[0-9a-f]{6}$/i.test(v||'')
      ?v:fallback;
  }
  function shade(c,n){
    return '#'+[1,3,5].map(i=>
      Math.max(0,Math.min(255,
        parseInt(c.slice(i,i+2),16)+n
      )).toString(16).padStart(2,'0')
    ).join('');
  }
  function r(x,y,w,h,c){
    return `<rect x="${x}" y="${y}" width="${w}"
      height="${h}" fill="${c}"/>`;
  }
  let renderId=0;
  let prefix='';
  let defs=[];
  let materials=new Map();
  function material(c){
    if(materials.has(c))return materials.get(c);
    const id=prefix+'m'+materials.size;
    materials.set(c,id);
    defs.push(`<linearGradient id="${id}"
      x1="0%" y1="0%" x2="90%" y2="100%">
      <stop offset="0%" stop-color="${shade(c,20)}"/>
      <stop offset="45%" stop-color="${c}"/>
      <stop offset="100%" stop-color="${shade(c,-24)}"/>
    </linearGradient>`);
    return id;
  }
  function rounded(points,radius=2.5){
    const pts=points.trim().split(/ +/).map(
      pair=>pair.split(',').map(Number)
    );
    const nodes=pts.map((v,i)=>{
      const prev=pts[(i+pts.length-1)%pts.length];
      const next=pts[(i+1)%pts.length];
      const corner=q=>{
        const dx=q[0]-v[0];
        const dy=q[1]-v[1];
        const len=Math.hypot(dx,dy)||1;
        const d=Math.min(radius,len*.25);
        return [
          v[0]+dx/len*d,
          v[1]+dy/len*d
        ].map(n=>n.toFixed(2)).join(' ');
      };
      return {v:v.join(' '),a:corner(prev),b:corner(next)};
    });
    return nodes.map((n,i)=>
      `${i?'L':'M'}${n.a}Q${n.v} ${n.b}`
    ).join('')+'Z';
  }
  function path(d,c,outline=true){
    const fill=/^#[0-9a-f]{6}$/i.test(c)
      ?`url(#${material(c)})`:c;
    return `<path d="${d}" fill="${fill}"
      ${outline?`stroke="${O}" stroke-width="0.72"`:''}
      stroke-linecap="round"
      stroke-linejoin="round"/>`;
  }
  function line(d,c,w=1,opacity=1){
    return `<path d="${d}" fill="none"
      stroke="${c}" stroke-width="${w}"
      stroke-linejoin="round"
      stroke-linecap="round"
      opacity="${opacity}"/>`;
  }
  function oval(x,y,rx,ry,c,opacity=1){
    return `<ellipse cx="${x}" cy="${y}"
      rx="${rx}" ry="${ry}"
      fill="${c}" opacity="${opacity}"/>`;
  }
  function p(points,c,outline=true){
    return path(
      rounded(points,outline?3.2:1.5),
      c,outline
    );
  }
  function hairBack(a,c){
    return window.PunkHairArtV7.renderBack(
      a,c,{path,line,shade,oval}
    );
  }

  function hairFront(a,c){
    return window.PunkHairArtV7.renderFront(
      a,c,{path,line,shade,oval},prefix
    );
  }

  function face(a,c,h,female){
    return window.PunkAvatarFaceV6(
      a,c,h,female,
      {shade,path,line,oval}
    );
  }

  function bottom(a,c,skin){
    return window.PunkBottomwearV7.render(
      a,c,skin,{path,line,r,p,shade}
    );
  }

  function top(a,c,skin,female){
    return window.PunkFashionArtV7.render(
      a,c,skin,{p,r,path,line,shade},prefix
    );
  }

  function shoes(a,c){
    return window.PunkFootwearV7.render(
      a,c,{path,line,r,shade}
    );
  }

  function accessory(a){
    return window.PunkAccessoryArtV7.render(
      a,{path,line,oval,r}
    );
  }

  window.PunkAvatarV4Layers={
    render(a={}){
      prefix='av5_'+(++renderId)+'_';
      defs=[];
      materials=new Map();
      const female=a.base==='female';
      const skin=color(a.skin,'#f3cfb1');
      const hair=color(a.hairColor,'#24242d');
      const shirt=color(a.topColor,'#eeeae2');
      const pants=color(a.bottomColor,'#292c36');
      const shoe=color(a.shoesColor,'#22242c');
      const group=(name,art)=>
        '<g data-avatar-part="'+name+'">'+art+'</g>';

      const layers=[
        group('hair-back',hairBack(a,hair)),
        group('lower-body',bottom(a,pants,skin)),
        group('footwear',shoes(a,shoe)),
        group('upper-body',top(a,shirt,skin,female)),
        group('face',face(a,skin,hair,female)),
        group('hair-front',hairFront(a,hair)),
        group('accessory',accessory(a))
      ].join('');

      return '<defs>'+defs.join('')+'</defs>'+layers;
    }
  };
})();
