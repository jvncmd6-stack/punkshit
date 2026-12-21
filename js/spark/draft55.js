// Drafts stay in this iframe's memory: never added to a URL, API, or localStorage.
export function drafts55(limit=16) {
  let identity='';
  const entries=new Map();
  function scope(owner,partner,suffix='') {
    const safe=v=>/^[a-z0-9_]{1,32}$/.test(v)?v:'';
    owner=safe(owner);
    partner=safe(partner);
    if(owner!==identity){entries.clear();identity=owner}
    return owner&&partner?owner+':'+partner+':'+suffix:'';
  }
  return {
    scope,
    read:key=>identity&&key.startsWith(identity+':')?entries.get(key):undefined,
    write(key,value){
      if(!identity||!key.startsWith(identity+':'))return;
      entries.delete(key);
      if(value!==undefined&&value!==null&&value!=='')entries.set(key,value);
      while(entries.size>limit)entries.delete(entries.keys().next().value);
    }
  };
}
