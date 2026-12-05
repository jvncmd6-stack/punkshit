const rows=[
  ['ribbon_blouse','Ribbon Blouse','top',45,'Soft Romance'],
  ['mary_jane','Mary Jane','shoes',30,'Soft Romance'],
  ['pearl_necklace','Pearl Necklace','accessory',35,'Soft Romance'],

  ['bomber','Bomber Jacket','top',50,'Urban Club'],
  ['combat_boots','Combat Boots','shoes',40,'Urban Club'],
  ['crossbody_bag','Crossbody Bag','accessory',35,'Urban Club'],

  ['cable_knit','Cable Knit','top',40,'Everyday Cozy'],
  ['linen_trousers','Linen Trousers','bottom',30,'Everyday Cozy'],
  ['canvas_tote','Canvas Tote','accessory',25,'Everyday Cozy'],

  ['star_cardigan','Star Cardigan','top',55,'Dreamland'],
  ['cloud_slippers','Cloud Slippers','shoes',30,'Dreamland'],
  ['moon_pendant','Moon Pendant','accessory',40,'Dreamland']
];

export const FASHION_V8=rows.map(
  ([value,name,kind,price,collection])=>({
    id:'fv8-'+value,
    name,kind,value,price,collection,
    rarity:price>=45?'Rare':'Common'
  })
);
