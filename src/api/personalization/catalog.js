import {FURNITURE_V6} from './furnitureV6.js';
import {FASHION_V8} from './fashionV8.js';
import {COLLECTION_V2} from './collectionV2.js';
const PALETTE={
  skin:['#f3cfb1','#dca782','#b77d56','#80533e','#51372d'],
  hairColor:['#24242d','#654638','#b78a49','#d7c9ae','#8c3546'],
  topColor:['#eeeae2','#272934','#52647b','#763a44','#657754'],
  bottomColor:['#292c36','#556d8c','#b4a38b','#4b5148'],
  shoesColor:['#22242c','#f1ede7','#854d3c']
};

const OPTIONS={
  base:['male','female'],

  hair:['short','middle','long','messy','buzz'],
  top:['tee','hoodie','jacket','sweater'],
  bottom:['jeans','cargo','shorts'],
  shoes:['sneakers','boots'],
  accessory:['none','glasses','headphone','cap'],
  expression:['neutral','smile','sleepy']
};

const WALLS={
  studio:'#b7b5ac',
  midnight:'#50586d',
  sage:'#859886',
  cream:'#d9c8ae'
};

const FLOORS={
  oak:'#ae8863',
  walnut:'#735744',
  concrete:'#929599',
  charcoal:'#4e515b'
};

const FURNITURE=[
  {id:'bed',name:'Single Bed',category:'Furniture',w:100,h:76},
  {id:'desk',name:'Study Desk',category:'Furniture',w:86,h:58},
  {id:'chair',name:'Studio Chair',category:'Furniture',w:40,h:48},
  {id:'shelf',name:'Book Shelf',category:'Furniture',w:60,h:98},
  {id:'plant',name:'Indoor Plant',category:'Decor',w:32,h:58},
  {id:'lamp',name:'Floor Lamp',category:'Lighting',w:28,h:90},
  {id:'rug',name:'Woven Rug',category:'Decor',w:110,h:44},
  {id:'sofa',name:'Lounge Sofa',category:'Furniture',w:110,h:62},
  {id:'poster',name:'Punkshit Poster',category:'Wall Decor',w:44,h:62},
  {id:'window',name:'City Window',category:'Wall Decor',w:80,h:66}
];


PALETTE.hairColor.push('#c33d54','#d5d9e2');
PALETTE.topColor.push('#263b68');
OPTIONS.accessory.push('studio_headphone');

WALLS.industrial='#787d82';
FLOORS.dark_walnut='#47362f';

FURNITURE.push(
  {id:'premium_sofa',name:'Premium Sofa',
   category:'Furniture',w:110,h:62},
  {id:'studio_desk',name:'Studio Desk',
   category:'Furniture',w:86,h:58}
);


OPTIONS.hair.push(
  'wolf_cut','mullet','curtain',
  'wavy','bob','ponytail','twintail'
);

OPTIONS.top.push(
  'varsity','cardigan','oversized',
  'striped','crop_jacket','flannel'
);

OPTIONS.bottom.push(
  'baggy','wide_leg','skirt','pleated'
);

OPTIONS.shoes.push(
  'high_top','platform','loafers'
);

OPTIONS.accessory.push(
  'beanie','ribbon','chain',
  'earrings','hairpin','round_glasses'
);

PALETTE.hairColor.push(
  '#171923','#865647','#b9a28a',
  '#77788d','#da9cab','#477080'
);

PALETTE.topColor.push(
  '#a12f39','#d8b8c1','#8d927b',
  '#d4ad62','#e2dfca'
);

PALETTE.bottomColor.push(
  '#1b2638','#778eaa','#b8b5a6','#3d414b'
);

PALETTE.shoesColor.push(
  '#365b70','#8f3543','#b49a80'
);

for(const item of COLLECTION_V2){
  if(item.kind==='wall'){
    WALLS[item.value]=item.color;
    continue;
  }

  if(PALETTE[item.kind]&&
     !PALETTE[item.kind].includes(item.value)){
    PALETTE[item.kind].push(item.value);
  }
}

for(const item of FASHION_V8){
  if(!OPTIONS[item.kind].includes(item.value)){
    OPTIONS[item.kind].push(item.value);
  }
}

const DEFAULT_AVATAR={
  base:'male',

  skin:'#f3cfb1',
  hairColor:'#24242d',
  hair:'messy',
  top:'tee',
  topColor:'#eeeae2',
  bottom:'jeans',
  bottomColor:'#292c36',
  shoes:'sneakers',
  shoesColor:'#22242c',
  accessory:'none',
  expression:'neutral'
};

for(const item of FURNITURE_V6){
  FURNITURE.push({
    id:item.value,
    name:item.name,
    category:'Collection',
    w:item.w,
    h:item.h
  });
}

const DEFAULT_ROOM={
  wall:'studio',
  floor:'oak',
  lighting:'day',
  items:[
    {id:'starter-bed',type:'bed',x:80,y:190,scale:1,rotation:0,z:2},
    {id:'starter-desk',type:'desk',x:320,y:170,scale:1,rotation:0,z:2},
    {id:'starter-chair',type:'chair',x:330,y:220,scale:1,rotation:0,z:3},
    {id:'starter-plant',type:'plant',x:420,y:155,scale:1,rotation:0,z:1},
    {id:'starter-window',type:'window',x:230,y:65,scale:1,rotation:0,z:0}
  ]
};

export {
  PALETTE,
  OPTIONS,
  WALLS,
  FLOORS,
  FURNITURE,
  DEFAULT_AVATAR,
  DEFAULT_ROOM
};
