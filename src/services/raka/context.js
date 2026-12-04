export function createRakaContext({
  ttl=15*60000,
  limit=500,
  clock=Date.now
}={}){
  const sessions=new Map();

  function key(chat,uid){
    return String(chat)+':'+String(uid);
  }

  function prune(){
    const now=clock();

    for(const [k,v] of sessions){
      if(now-v.at>ttl)sessions.delete(k);
    }

    while(sessions.size>limit){
      sessions.delete(sessions.keys().next().value);
    }
  }

  function get(chat,uid){
    prune();
    return sessions.get(key(chat,uid))||null;
  }

  function remember(chat,uid,intent,responseId){
    prune();

    const k=key(chat,uid);
    const old=sessions.get(k);
    const recent=[...(old?.recent||[]),responseId]
      .filter(Boolean).slice(-5);

    sessions.delete(k);

    sessions.set(k,{
      intent,
      recent,
      at:clock(),
      turns:(old?.turns||0)+1
    });

    prune();
  }

  function clear(chat,uid){
    sessions.delete(key(chat,uid));
  }

  return {get,remember,clear};
}
