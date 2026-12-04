import sharp from 'sharp';
import fs from 'node:fs';

const O='#29252f';

function shade(c,n){
  return '#'+c.slice(1).match(/../g).map(v=>
    Math.max(0,Math.min(255,parseInt(v,16)+n))
      .toString(16).padStart(2,'0')
  ).join('');
}

function iso(u,v,z=0){
  return [80+u-v,112+(u+v)*.5-z];
}

const materials=new Map();

function material(c){
  if(!/^#[0-9a-f]{6}$/i.test(c))return c;

  if(!materials.has(c)){
    materials.set(c,'FV5_'+materials.size);
  }

  return 'url(#'+materials.get(c)+')';
}

function definitions(){
  return [...materials].map(([c,id])=>`
    <linearGradient id="${id}"
      x1="0%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="${shade(c,24)}"/>
      <stop offset="45%" stop-color="${c}"/>
      <stop offset="100%" stop-color="${shade(c,-20)}"/>
    </linearGradient>
  `).join('');
}

function polygon(points,c){
  return `<polygon
    points="${points.map(p=>p.join(',')).join(' ')}"
    fill="${material(c)}"
    stroke="${shade(c,-55)}"
    stroke-width=".65"
    stroke-linejoin="round"/>`;
}

function r(x,y,w,h,c){
  return `<rect x="${x}" y="${y}"
    width="${w}" height="${h}"
    rx="${Math.min(w,h)*.08}"
    fill="${material(c)}"/>`;
}

function box(u,v,z,w,d,h,c){
  const p=(a,b,k)=>iso(a,b,k);

  const a=p(u,v,z+h);
  const b=p(u+w,v,z+h);
  const e=p(u+w,v+d,z+h);
  const f=p(u,v+d,z+h);

  return polygon([
    f,e,p(u+w,v+d,z),p(u,v+d,z)
  ],shade(c,-22))+
  polygon([
    b,e,p(u+w,v+d,z),p(u+w,v,z)
  ],shade(c,-40))+
  polygon([a,b,e,f],shade(c,18));
}

function bed(){
  let s='';

  s+=box(-30,-19,0,60,38,8,'#705545');

  // Headboard.
  s+=box(-32,-19,0,4,38,34,'#8e7058');

  // Mattress.
  s+=box(-28,-18,8,57,36,10,'#e9dfd1');

  // Pillow at head.
  s+=box(-25,-13,18,16,26,6,'#fff0df');

  // Blanket.
  s+=box(-7,-18,18,36,36,5,'#536883');

  for(let u=-5;u<27;u+=8){
    s+=box(u,-16,23,1.5,32,.4,'#788ca7');
  }

  // Footboard lip.
  s+=box(29,-19,5,3,38,11,'#705545');

  return s;
}

function desk(premium=false){
  const wood=premium?'#505c70':'#ac825c';
  let s='';

  // Structural legs.
  for(const [u,v] of [
    [-30,-17],[25,-17],[-30,12],[25,12]
  ]){
    s+=box(u,v,0,4,4,36,'#44434b');
  }

  // Drawer cabinet below tabletop.
  s+=box(12,-4,3,19,22,33,wood);

  for(const z of [10,21]){
    s+=box(12,18,z,19,1,9,shade(wood,-12));
    s+=box(18,19,z+4,7,2,2,'#d6c8b7');
  }

  // Tabletop.
  s+=box(-33,-20,36,66,40,5,wood);

  // Monitor base and support.
  s+=box(-12,-14,41,22,12,2,'#343743');
  s+=box(-4,-12,43,6,5,10,'#454b58');

  // Screen follows desk projection.
  s+=box(-23,-14,53,44,4,27,'#343743');

  s+=polygon([
    iso(-20,-9.8,77),
    iso(18,-9.8,77),
    iso(18,-9.8,56),
    iso(-20,-9.8,56)
  ],'#42617f');

  for(let i=0;i<3;i++){
    const z=72-i*5;

    s+=polygon([
      iso(-16,-9.7,z),
      iso(12-i*4,-9.7,z),
      iso(12-i*4,-9.7,z-1.5),
      iso(-16,-9.7,z-1.5)
    ],'#9abed1');
  }

  // Keyboard and mouse rest on tabletop.
  s+=box(-20,4,41,32,10,2,'#42444d');

  for(let u=-18;u<10;u+=4){
    for(const v of [6,10]){
      s+=box(u,v,43,2.5,2.5,.5,'#c3c9cb');
    }
  }

  s+=box(20,5,41,7,10,2,'#ddd9d2');

  return s;
}

function chair(){
  let s=box(-3,-3,0,6,6,21,'#555964');

  s+=box(-17,-3,0,34,6,3,'#383d48');
  s+=box(-3,-17,0,6,34,3,'#383d48');

  s+=box(-15,-15,20,30,6,32,'#454d61');
  s+=box(-15,-15,20,30,30,6,'#757e94');
  s+=box(-14,-13,26,28,26,3,'#909aaf');

  s+=box(-17,-8,26,4,24,12,'#393e4a');
  s+=box(13,-8,26,4,24,12,'#393e4a');

  return s;
}

function shelf(){
  let s=box(-25,-10,0,50,20,5,'#765541');

  s+=box(-25,-10,5,50,3,68,'#654b3e');
  s+=box(-25,-10,5,4,20,68,'#8c6a51');

  for(let z=7;z<65;z+=21){
    s+=box(-21,-8,z,42,18,3,'#aa845f');

    const colors=[
      '#8b586c','#697e9c','#b7a07b',
      '#748a78','#c28169'
    ];

    for(let i=0;i<5;i++){
      s+=box(
        -19+i*8,-4,z+3,
        6,10,13+i%3,
        colors[i]
      );
    }
  }

  s+=box(21,-10,5,4,20,68,'#8c6a51');
  s+=box(-25,-10,73,50,20,4,'#af8c69');

  return s;
}

function sofa(premium=false){
  const c=premium?'#76618d':'#728679';

  let s=box(-32,-18,0,64,36,9,'#49444a');

  s+=box(-32,-18,9,64,9,30,c);
  s+=box(-30,-8,9,60,26,12,c);

  for(let u=-25;u<28;u+=25){
    s+=box(u,-7,21,24,24,5,shade(c,12));
  }

  s+=box(-34,-16,9,8,34,24,c);
  s+=box(26,-16,9,8,34,24,c);
  s+=box(-20,-7,26,13,12,8,'#d2b6a2');

  return s;
}

function plant(){
  let s=box(-10,-10,0,20,20,19,'#b57d5f');

  s+=box(-12,-12,19,24,24,4,'#cc9672');
  s+=box(-8,-8,23,16,16,1,'#54453c');

  s+=r(78,48,4,44,'#4a684b');

  const leaves=[
    [[80,78],[55,62],[51,49],[71,55]],
    [[80,67],[100,48],[113,48],[104,64]],
    [[80,55],[63,35],[67,24],[81,42]],
    [[80,47],[91,26],[105,20],[101,40]],
    [[80,43],[76,12],[86,9],[90,30]]
  ];

  leaves.forEach((p,i)=>{
    s+=polygon(p,i%2?'#71966c':'#527d59');
  });

  return s;
}

function lamp(){
  return box(-13,-13,0,26,26,4,'#45434e')+
    box(-2,-2,4,4,4,65,'#89838a')+
    polygon([
      [68,31],[92,31],[108,59],[52,59]
    ],'#d9bd87')+
    r(58,55,44,3,'#f4d99f')+
    r(73,34,4,19,'#f1d5a2');
}

function rug(){
  let s=box(-32,-23,0,64,46,1,'#756176');

  for(let u=-30;u<30;u+=10){
    for(let v=-20;v<20;v+=10){
      const dark=((u+30)/10+(v+20)/10)%2;

      s+=box(u,v,1,10,10,.1,
        dark?'#57505e':'#e4d8c9');
    }
  }

  return s;
}

function windowArt(){
  let s=r(32,20,96,78,O)+
    r(36,24,88,69,'#6a809b');

  const blocks=[
    [40,58,12,32],[55,42,15,48],
    [74,64,13,26],[94,36,20,54]
  ];

  for(const [x,y,w,h] of blocks){
    s+=r(x,y,w,h,'#404e68');

    for(let yy=y+5;yy<y+h-4;yy+=9){
      s+=r(x+3,yy,3,3,'#f0c488');
    }
  }

  return s+r(77,24,5,69,'#c3b6a6')+
    r(36,55,88,4,'#c3b6a6')+
    r(28,94,104,6,'#9a7e66');
}

function poster(){
  return r(45,15,70,90,O)+
    r(49,19,62,82,'#e1c079')+
    r(55,27,50,5,'#393442')+
    r(55,35,34,3,'#393442')+
    polygon([
      [84,43],[65,67],[80,67],
      [70,89],[97,58],[83,58]
    ],'#46415a')+
    r(55,93,36,3,'#393442');
}

const ART={
  bed:bed(),
  desk:desk(),
  chair:chair(),
  shelf:shelf(),
  plant:plant(),
  lamp:lamp(),
  rug:rug(),
  sofa:sofa(),
  poster:poster(),
  window:windowArt(),
  premium_sofa:sofa(true),
  studio_desk:desk(true)
};

const assets={};
const defs=definitions();

for(const [key,art] of Object.entries(ART)){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg"
    width="320" height="320"
    viewBox="0 0 160 160">
    <defs>${defs}</defs>${art}
  </svg>`;

  const {data,info}=await sharp(Buffer.from(svg))
    .ensureAlpha().raw()
    .toBuffer({resolveWithObject:true});

  let x0=info.width,y0=info.height,x1=0,y1=0;

  for(let y=0;y<info.height;y++){
    for(let x=0;x<info.width;x++){
      const i=(y*info.width+x)*info.channels;

      if(data[i+3]<10)continue;

      x0=Math.min(x0,x);
      x1=Math.max(x1,x);
      y0=Math.min(y0,y);
      y1=Math.max(y1,y);
    }
  }

  if(x1<=x0 || y1<=y0){
    throw new Error('Empty sprite: '+key);
  }

  const used=new Set(
    [...art.matchAll(/url\(#(FV5_\d+)\)/g)]
      .map(m=>m[1])
  );

  const localDefs=defs.replace(
    /<linearGradient id="([^"]+)"[\s\S]*?<\/linearGradient>/g,
    (all,id)=>used.has(id)?all:''
  );

  assets[key]={
    viewBox:[
      x0/2-1,y0/2-1,
      (x1-x0+1)/2+2,
      (y1-y0+1)/2+2
    ].join(' '),
    art:'<defs>'+localDefs+'</defs>'+art
  };

  console.log('PASS:',key);
}

fs.writeFileSync(
  'js/personalization/furniture-v5-assets.js',
  'window.PunkFurnitureV5='+JSON.stringify(assets)+';'+String.fromCharCode(10)
);
