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
      throw new Error(
        'Template Spark sedang dalam pemeliharaan.'
      );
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
      throw new Error(
        'Template Spark sedang dalam pemeliharaan.'
      );
    }

    return null;
  }

  window.PunkContentRelationships={list,read};
})();
