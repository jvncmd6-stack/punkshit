(function(){
  const catalog=window.PunkTemplateCatalog;

  const key=uid=>'punk_content_v1_'+uid;

  function normalize(value={}){
    const template=catalog.get(value.template);

    const hex=(v,fallback)=>
      /^#[0-9a-f]{6}$/i.test(v||'')?v:fallback;

    const str=(v,max)=>
      String(v??'').slice(0,max);

    return {
      template:template.id,
      format:Object.hasOwn(
        catalog.formats,value.format
      )?value.format:'portrait',
      title:str(value.title||template.title,50),
      name:str(value.name,50),
      partner:str(value.partner,50),
      caption:str(value.caption,100),
      subtitle:str(value.subtitle,70),
      brand:Boolean(value.brand),
      paper:hex(value.paper,template.paper),
      ink:hex(value.ink,template.ink),
      accent:hex(value.accent,template.accent),
      labels:Array.from(
        {length:template.slots},
        (_,i)=>str(
          value.labels?.[i]||
          template.labels?.[i]||
          'Photo '+(i+1),32
        )
      )
    };
  }

  function save(uid,state){
    const draft=normalize(state);

    // Relationship data is fetched again,
    // never restored from a cached private DTO.
    if(['friendship','spark'].includes(draft.template)){
      draft.partner='';
    }

    localStorage.setItem(
      key(uid),JSON.stringify(draft)
    );
  }

  function load(uid){
    try{
      const value=localStorage.getItem(key(uid));

      return value?normalize(JSON.parse(value)):null;
    }catch{
      return null;
    }
  }

  function remove(uid){
    localStorage.removeItem(key(uid));
  }

  window.PunkContentDrafts={
    normalize,save,load,remove
  };
})();
