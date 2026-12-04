(function(){
  const API=window.PunkAPI;

  async function list(kind){
    if(kind==='friendship'){
      const res=await API.get('/api/connections');

      return res.items
        .filter(i=>i.status==='accepted')
        .map(i=>({
          key:String(i.peer.id),
          name:i.peer.name
        }));
    }

    if(kind==='spark'){
      const res=await API.get('/api/spark/evolution');

      return res.items
        .filter(i=>i.identity==='verified')
        .map(i=>({
          key:String(i.pairId),
          name:i.partner.name
        }));
    }

    return [];
  }

  async function read(kind,key){
    if(kind==='friendship'){
      const res=await API.get(
        '/api/connections/detail/'+
        encodeURIComponent(key)
      );

      const item=res.connection;

      if(item.status!=='accepted'){
        throw new Error('Hubungan tidak tersedia.');
      }

      const days=Math.max(
        0,Math.floor(
          (Date.now()-item.connectedAt)/86400000
        )
      );

      return {
        partner:item.peer.name,
        detail:'Connected for '+days+' days',
        caption:item.bestie?.status==='accepted'
          ?'Bestie edition':'Friendship edition'
      };
    }

    if(kind==='spark'){
      const res=await API.get('/api/spark/evolution');

      const item=res.items.find(i=>
        String(i.pairId)===String(key)&&
        i.identity==='verified'
      );

      if(!item){
        throw new Error('Spark tidak tersedia.');
      }

      return {
        partner:item.partner.name,
        detail:item.streak+' DAYS',
        caption:item.evolution?.name||'Spark Chronicle'
      };
    }

    return null;
  }

  window.PunkContentRelationships={list,read};
})();
