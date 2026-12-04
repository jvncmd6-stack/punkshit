import crypto from 'node:crypto';
import {
  SPAWN,validPosition,distance
} from './geometry.js';

export function createDistrictPresence({
  member,
  avatar,
  blocked,
  clock=Date.now,
  ttl=20000,
  capacity=50
}){
  const sessions=new Map();

  function fail(message,status=400){
    throw Object.assign(new Error(message),{status});
  }

  function prune(){
    const now=clock();

    for(const [uid,s] of sessions){
      if(now-s.seen>=ttl||!member(uid)){
        sessions.delete(uid);
      }
    }
  }

  function guard(uid){
    if(!member(uid)){
      sessions.delete(uid);
      fail('Akun dibatasi.',403);
    }
  }

  function session(uid,token){
    guard(uid);
    prune();

    const s=sessions.get(uid);

    if(!s||s.token!==token){
      fail('Sesi District berakhir.',409);
    }

    return s;
  }

  function snapshot(uid,s){
    const peers=[];

    for(const [id,p] of sessions){
      if(id===uid||blocked(uid,id))continue;

      const u=member(id);
      if(!u)continue;

      peers.push({
        id,
        name:String(u.name||'Member').slice(0,60),
        avatar:p.avatar,
        position:{...p.position},
        moving:p.moving,
        gesture:p.gesture&&
          p.gesture.to===uid&&
          clock()-p.gesture.at<10000
            ?{
              id:p.gesture.id,
              kind:p.gesture.kind,
              at:p.gesture.at
            }
            :null,
        nearby:distance(s.position,p.position)<=150
      });
    }

    const greetings=s.greetings.filter(g=>
      clock()-g.at<10000&&
      sessions.has(g.from)&&
      !blocked(uid,g.from)
    );

    s.greetings=greetings;

    return {
      peers,
      greetings,
      self:{...s.position},
      ttl
    };
  }

  function join(uid){
    guard(uid);
    prune();

    if(!sessions.has(uid)&&sessions.size>=capacity){
      fail('District sedang penuh.',429);
    }

    const s={
      token:crypto.randomUUID(),
      position:{...SPAWN},
      avatar:avatar(uid),
      seen:clock(),
      moving:false,
      gesture:null,
      lastGesture:-Infinity,
      greetings:[]
    };

    sessions.set(uid,s);

    return {
      token:s.token,
      ...snapshot(uid,s)
    };
  }

  function update(uid,b={}){
    const s=session(uid,b.token);
    const now=clock();

    if(now-s.seen<500){
      fail('Sinkronisasi terlalu cepat.',429);
    }

    if(!validPosition(b.position)||
      typeof b.moving!=='boolean'){
      fail('Posisi tidak valid.');
    }

    const elapsed=Math.min(
      5000,Math.max(500,now-s.seen)
    );

    // Movement bounds, not competitive anti-cheat.
    const maxTravel=elapsed*.19+35;

    if(distance(s.position,b.position)>maxTravel){
      return {
        corrected:true,
        ...snapshot(uid,s)
      };
    }

    s.position={
      x:Math.round(b.position.x*10)/10,
      y:Math.round(b.position.y*10)/10
    };

    if(!validPosition(s.position)){
      s.position={...SPAWN};
    }

    s.moving=b.moving;
    s.seen=now;

    return snapshot(uid,s);
  }

  function greet(uid,b={}){
    const s=session(uid,b.token);

    if(typeof b.peerId!=='string'||
       b.peerId===uid||
       !['wave','hello'].includes(b.kind)){
      fail('Gestur tidak valid.');
    }

    const peer=sessions.get(b.peerId);

    if(!peer||
       blocked(uid,b.peerId)||
       distance(s.position,peer.position)>150){
      fail('Member tidak berada di sekitar lu.',404);
    }

    const now=clock();

    if(now-s.lastGesture<5000){
      fail('Santai cuy, jangan spam.',429);
    }

    const gesture={
      id:crypto.randomUUID(),
      kind:b.kind,
      from:uid,
      to:b.peerId,
      name:String(member(uid).name||'Member').slice(0,60),
      at:now
    };

    s.lastGesture=now;
    s.gesture=gesture;

    peer.greetings=[
      ...peer.greetings.filter(g=>now-g.at<10000),
      gesture
    ].slice(-10);

    return {ok:true};
  }

  function leave(uid,token){
    const s=sessions.get(uid);

    if(s&&s.token===token){
      sessions.delete(uid);
    }

    return {ok:true};
  }

  return {join,update,greet,leave,prune};
}
