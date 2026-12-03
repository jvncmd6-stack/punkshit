export function createPresenceStore({
  ttl=45000,
  clock=Date.now
}={}){
  const sessions=new Map();

  function prune(){
    const now=clock();

    for(const [id,time] of sessions){
      if(now-time>=ttl){
        sessions.delete(id);
      }
    }
  }

  return {
    heartbeat(id){
      prune();
      sessions.set(String(id),clock());
    },

    online(){
      prune();

      return [...sessions.entries()]
        .sort((a,b)=>b[1]-a[1])
        .map(([id])=>id);
    },

    remove(id){
      sessions.delete(String(id));
    }
  };
}

export const livePresence=createPresenceStore();
