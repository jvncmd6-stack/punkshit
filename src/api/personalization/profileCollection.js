const groups=[
  ['Soft Romance',[
    ['rose-vase','Rose Vase','profileDecor',25],
    ['ribbon-cushion','Ribbon Cushion','profileDecor',20],
    ['heart-pop','Heart Pop','profileEmote',15]
  ]],
  ['Urban Club',[
    ['mini-speaker','Mini Speaker','profileDecor',30],
    ['skateboard','Skateboard','profileDecor',25],
    ['music-jam','Music Jam','profileEmote',35]
  ]],
  ['Everyday Cozy',[
    ['coffee-table','Coffee Table','profileDecor',25],
    ['potted-plant','Potted Plant','profileDecor',20],
    ['coffee-break','Coffee Break','profileEmote',25]
  ]],
  ['Dreamland',[
    ['crescent-moon','Crescent Moon','profileDecor',35],
    ['star-lantern','Star Lantern','profileDecor',40],
    ['dreamy-bounce','Dreamy Bounce','profileEmote',30]
  ]]
];

export const PROFILE_COLLECTION=groups.flatMap(
  ([collection,items])=>items.map(
    ([value,name,kind,price])=>({
      id:'lp-'+value,
      value,name,kind,price,collection,
      rarity:price>=35?'Rare':'Common'
    })
  )
);

export function profileItem(id){
  return PROFILE_COLLECTION.find(i=>i.id===id);
}
