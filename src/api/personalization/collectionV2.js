const collections=[
  {
    theme:'Soft Romance',
    items:[
      ['rose-milk','Rose Milk','hairColor','#c7a0ab',35],
      ['cherry-silk','Cherry Silk','hairColor','#923e59',45],
      ['ballet-pink','Ballet Pink','topColor','#e5c4d2',25],
      ['pearl-cream','Pearl Cream','bottomColor','#e5d6cb',30],
      ['satin-rose','Satin Rose','shoesColor','#ba849b',30],
      ['rose-wall','Rose Atelier','wall','#c9aeb9',45]
    ]
  },
  {
    theme:'Urban Club',
    items:[
      ['smoke-black','Smoke Black','hairColor','#414047',25],
      ['blue-steel','Blue Steel','hairColor','#52647e',45],
      ['washed-denim','Washed Denim','topColor','#6c8299',30],
      ['asphalt-grey','Asphalt Grey','bottomColor','#52545b',25],
      ['vintage-leather','Vintage Leather','shoesColor','#624539',35],
      ['urban-wall','Urban Loft','wall','#646a72',45]
    ]
  },
  {
    theme:'Everyday Cozy',
    items:[
      ['caramel-latte','Caramel Latte','hairColor','#a47755',30],
      ['mocha-cream','Mocha Cream','topColor','#b6a08b',25],
      ['matcha-knit','Matcha Knit','topColor','#9ba98b',30],
      ['oatmeal','Oatmeal','bottomColor','#cec2aa',25],
      ['sand-suede','Sand Suede','shoesColor','#c0ab8f',25],
      ['linen-wall','Linen Studio','wall','#e2d5bd',40]
    ]
  },
  {
    theme:'Dreamland',
    items:[
      ['moon-silver','Moon Silver','hairColor','#b8b5cf',45],
      ['lavender-mist','Lavender Mist','hairColor','#a499c6',40],
      ['cloud-blue','Cloud Blue','topColor','#adc6df',30],
      ['lilac-dream','Lilac Dream','bottomColor','#bcb0d5',30],
      ['stardust','Stardust','shoesColor','#d8c8e8',35],
      ['moonlight-wall','Moonlight Room','wall','#969dbd',50]
    ]
  }
];

export const COLLECTION_V2=collections.flatMap(
  collection=>collection.items.map(
    ([id,name,kind,value,price])=>({
      id:'cv2-'+id,
      name,kind,price,
      value:kind==='wall'?'cv2-'+id:value,
      ...(kind==='wall'?{color:value}:{}),
      collection:collection.theme,
      rarity:price>=45?'Rare':'Common'
    })
  )
);
