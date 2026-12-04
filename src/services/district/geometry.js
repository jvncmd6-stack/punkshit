export const SPAWN={x:360,y:440};

export const BLOCKS=[
  ...[50,260,470].flatMap(y=>
    [50,430].map(x=>({
      x:x-6,y:y-12,w:252,h:142
    }))
  ),
  {x:105,y:750,w:130,h:65},
  {x:485,y:750,w:130,h:60}
];

export function validPosition(p){
  if(!p||
    typeof p.x!=='number'||
    typeof p.y!=='number'||
    !Number.isFinite(p.x)||
    !Number.isFinite(p.y)){
    return false;
  }

  if(p.x<20||p.x>700||p.y<20||p.y>860){
    return false;
  }

  return !BLOCKS.some(b=>
    p.x>b.x-8&&
    p.x<b.x+b.w+8&&
    p.y>b.y-8&&
    p.y<b.y+b.h+8
  );
}

export function distance(a,b){
  return Math.hypot(a.x-b.x,a.y-b.y);
}
