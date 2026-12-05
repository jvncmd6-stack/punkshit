const rows=[
  ['rose_vanity','Rose Vanity',65,'Soft Romance',106,110],
  ['oval_mirror','Oval Mirror',35,'Soft Romance',48,110],
  ['vinyl_console','Vinyl Console',65,'Urban Club',100,76],
  ['guitar_stand','Electric Guitar Stand',45,'Urban Club',46,104],
  ['reading_chair','Reading Chair',50,'Everyday Cozy',76,86],
  ['coffee_station','Coffee Station',55,'Everyday Cozy',104,100],
  ['crescent_lamp','Crescent Floor Lamp',45,'Dreamland',45,110],
  ['cloud_pouf','Cloud Pouf',35,'Dreamland',76,52]
];

export const FURNITURE_V6=rows.map(
  ([value,name,price,collection,w,h])=>({
    id:'fuv6-'+value,
    kind:'furniture',
    value,name,price,collection,w,h,
    rarity:price>=55?'Rare':'Common'
  })
);
