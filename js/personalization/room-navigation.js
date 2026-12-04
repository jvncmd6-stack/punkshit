(function(){
  const STEP=8;

  function clear(x,y,blocks){
    if(x<24||x>456||y<158||y>310){
      return false;
    }

    return !blocks.some(([bx,by,w,d])=>
      Math.abs(x-bx)<w/2+11 &&
      Math.abs(y-by)<d/2+7
    );
  }

  function segment(a,b,blocks){
    const n=Math.max(
      1,Math.ceil(
        Math.hypot(b.x-a.x,b.y-a.y)/4
      )
    );

    for(let i=1;i<=n;i++){
      if(!clear(
        a.x+(b.x-a.x)*i/n,
        a.y+(b.y-a.y)*i/n,
        blocks
      ))return false;
    }

    return true;
  }

  function route(start,end,blocks){
    if(!clear(end.x,end.y,blocks))return null;

    if(segment(start,end,blocks))return [end];

    const key=p=>`${p.x},${p.y}`;
    const distance=(a,b)=>
      Math.hypot(a.x-b.x,a.y-b.y);

    const nodes=[];

    for(let y=158;y<=310;y+=STEP){
      for(let x=24;x<=456;x+=STEP){
        if(clear(x,y,blocks)){
          nodes.push({x,y});
        }
      }
    }

    const grid=new Map(
      nodes.map(p=>[key(p),p])
    );

    const open=[];
    const cost=new Map();
    const parent=new Map();
    const closed=new Set();

    const seeds=nodes
      .filter(p=>distance(start,p)<=STEP*2)
      .filter(p=>segment(start,p,blocks));

    for(const p of seeds){
      const k=key(p);
      const g=distance(start,p);

      cost.set(k,g);

      open.push({
        p,g,f:g+distance(p,end)
      });
    }

    const directions=[
      [1,0],[-1,0],[0,1],[0,-1],
      [1,1],[-1,-1],[1,-1],[-1,1]
    ];

    while(open.length){
      open.sort((a,b)=>a.f-b.f);

      const entry=open.shift();
      const p=entry.p;
      const k=key(p);

      if(closed.has(k))continue;

      closed.add(k);

      if(distance(p,end)<=STEP*2 &&
         segment(p,end,blocks)){
        const points=[end,p];

        let prev=parent.get(k);

        while(prev){
          points.push(prev);
          prev=parent.get(key(prev));
        }

        points.reverse();

        // Simplify grid path into smooth straight segments.
        const result=[];
        let origin=start;
        let index=0;

        while(index<points.length){
          let next=points.length-1;

          while(next>index &&
                !segment(origin,points[next],blocks)){
            next--;
          }

          result.push(points[next]);
          origin=points[next];
          index=next+1;
        }

        return result;
      }

      for(const [dx,dy] of directions){
        const next=grid.get(
          `${p.x+dx*STEP},${p.y+dy*STEP}`
        );

        if(!next)continue;

        const nk=key(next);

        if(closed.has(nk))continue;

        if(!segment(p,next,blocks))continue;

        const g=entry.g+distance(p,next);

        if(g>=(cost.get(nk)??Infinity))continue;

        cost.set(nk,g);
        parent.set(nk,p);

        open.push({
          p:next,
          g,
          f:g+distance(next,end)
        });
      }
    }

    return null;
  }

  function approaches(geometry){
    const {x,y,fw,fd,wall}=geometry;

    if(wall){
      return [
        {x,y:166},
        {x:x-24,y:170},
        {x:x+24,y:170}
      ];
    }

    const horizontal=fw/2+17;
    const vertical=fd/2+13;

    return [
      {x,y:y+vertical},
      {x:x-horizontal,y},
      {x:x+horizontal,y},
      {x,y:y-vertical},
      {x:x-horizontal,y:y+vertical},
      {x:x+horizontal,y:y+vertical},
      {x:x-horizontal,y:y-vertical},
      {x:x+horizontal,y:y-vertical}
    ];
  }

  function approach(start,geometry,blocks){
    const candidates=approaches(geometry)
      .filter(p=>clear(p.x,p.y,blocks))
      .sort((a,b)=>
        Math.hypot(a.x-start.x,a.y-start.y)-
        Math.hypot(b.x-start.x,b.y-start.y)
      );

    for(const p of candidates){
      const path=route(start,p,blocks);

      if(path)return {target:p,path};
    }

    return null;
  }

  window.PunkRoomNavigation={
    clear,segment,route,approach
  };
})();
