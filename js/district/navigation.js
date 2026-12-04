(function(){
  const W=window.PunkDistrictWorld;

  const STEP=10;
  const RADIUS=8;

  function clear(x,y){
    if(!Number.isFinite(x)||!Number.isFinite(y)){
      return false;
    }

    if(x<20||x>700||y<20||y>860){
      return false;
    }

    return !W.blocks.some(b=>
      x>b.x-RADIUS &&
      x<b.x+b.w+RADIUS &&
      y>b.y-RADIUS &&
      y<b.y+b.h+RADIUS
    );
  }

  const distance=(a,b)=>
    Math.hypot(b.x-a.x,b.y-a.y);

  function segment(a,b){
    const n=Math.max(
      1,Math.ceil(distance(a,b)/4)
    );

    for(let i=0;i<=n;i++){
      const t=i/n;

      if(!clear(
        a.x+(b.x-a.x)*t,
        a.y+(b.y-a.y)*t
      ))return false;
    }

    return true;
  }

  function snap(p){
    const x=Math.round(p.x/STEP)*STEP;
    const y=Math.round(p.y/STEP)*STEP;

    if(clear(x,y))return {x,y};

    const candidates=[];

    for(let dy=-20;dy<=20;dy+=STEP){
      for(let dx=-20;dx<=20;dx+=STEP){
        if(clear(x+dx,y+dy)){
          candidates.push({x:x+dx,y:y+dy});
        }
      }
    }

    candidates.sort((a,b)=>
      distance(a,p)-distance(b,p)
    );

    return candidates[0]||null;
  }

  function route(start,target){
    if(!clear(start.x,start.y)||
       !clear(target.x,target.y)){
      return null;
    }

    if(segment(start,target))return [target];

    const key=p=>p.x+','+p.y;

    const open=[];
    const costs=new Map();
    const parents=new Map();
    const closed=new Set();

    const sx=Math.round(start.x/STEP)*STEP;
    const sy=Math.round(start.y/STEP)*STEP;

    for(let dy=-20;dy<=20;dy+=STEP){
      for(let dx=-20;dx<=20;dx+=STEP){
        const p={x:sx+dx,y:sy+dy};

        if(!clear(p.x,p.y)||!segment(start,p)){
          continue;
        }

        const g=distance(start,p);
        costs.set(key(p),g);

        open.push({
          p,g,f:g+distance(p,target)
        });
      }
    }

    const directions=[
      [1,0],[-1,0],[0,1],[0,-1],
      [1,1],[-1,-1],[1,-1],[-1,1]
    ];

    let iterations=0;

    while(open.length&&iterations++<20000){
      open.sort((a,b)=>a.f-b.f);

      const node=open.shift();
      const p=node.p;
      const k=key(p);

      if(closed.has(k))continue;
      closed.add(k);

      if(distance(p,target)<=STEP*2&&
         segment(p,target)){

        const points=[target,p];

        let prev=parents.get(k);

        while(prev){
          points.push(prev);
          prev=parents.get(key(prev));
        }

        points.reverse();

        const result=[];
        let origin=start;
        let index=0;

        while(index<points.length){
          let next=points.length-1;

          while(next>=index&&
                !segment(origin,points[next])){
            next--;
          }

          if(next<index)return null;

          result.push(points[next]);
          origin=points[next];
          index=next+1;
        }

        return result;
      }

      for(const [dx,dy] of directions){
        const next={
          x:p.x+dx*STEP,
          y:p.y+dy*STEP
        };

        const nk=key(next);

        if(closed.has(nk)||
           !clear(next.x,next.y)||
           !segment(p,next)){
          continue;
        }

        const g=node.g+distance(p,next);

        if(g>=(costs.get(nk)??Infinity)){
          continue;
        }

        costs.set(nk,g);
        parents.set(nk,p);

        open.push({
          p:next,g,
          f:g+distance(next,target)
        });
      }
    }

    return null;
  }

  window.PunkDistrictNavigation={
    clear,snap,route,segment
  };
})();
