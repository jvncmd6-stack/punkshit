export const GIFTS=[
  ['coffee','Coffee',15,'steam'],
  ['letter','Love Letter',20,'letter'],
  ['chocolate','Chocolate',30,'ribbon'],
  ['bouquet','Flower Bouquet',40,'petals'],
  ['teddy','Teddy Bear',55,'bounce'],
  ['vinyl','Vinyl Record',65,'spin'],
  ['musicbox','Music Box',85,'notes'],
  ['crystal','Crystal Star',100,'sparkle'],
  ['watch','Luxury Watch',150,'shine']
].map(([key,name,price,effect])=>({
  id:'studio-gift-'+key,
  key,name,price,effect,
  imageUrl:'assets/gifts/'+key+'.svg',
  rarity:price>=100?'Legendary':
    price>=55?'Epic':'Rare'
}));

export const WRAPS=[
  {
    id:'classic',
    name:'Classic Paper',
    price:0,
    color:'#b69b7c',
    ribbon:'#a7c9bf'
  },
  {
    id:'rose',
    name:'Rose Edition',
    price:5,
    color:'#b67c8c',
    ribbon:'#ecd4ba'
  },
  {
    id:'midnight',
    name:'Midnight Edition',
    price:10,
    color:'#39455f',
    ribbon:'#d0b878'
  }
];

export const giftById=id=>
  GIFTS.find(item=>item.id===id);

export const wrapById=id=>
  WRAPS.find(item=>item.id===id);
