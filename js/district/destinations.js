(function(){
  const C=window.PunkCore;
  const P=window.PunkPersonalization;

  const destinations={
    residence:[
      ['studio','Kamar & avatar']
    ],
    market:[
      ['lapak','Lapak Rongsok'],
      ['lapakwarga','Toko member']
    ],
    cafe:[
      ['raka','Mampir ke Mas Raka']
    ],
    post:[
      ['letters','Tulis surat'],
      ['gifts','Gift Studio'],
      ['memories','Memory Box']
    ],
    creative:[
      ['creative','Creative Studio'],
      ['showcase','Community Showcase'],
      ['content','Content Creator']
    ],
    arcade:[
      ['arena','Masuk Arcade']
    ],
    park:[
      ['warga','Member Directory'],
      ['connections','Connections'],
      ['discover','Discover']
    ],
    events:[
      ['markas','Agenda & kompetisi']
    ]
  };

  function action(id){
    const calls={
      studio:[P,'openStudio'],
      raka:[window.PunkRakaLiving,'open'],
      letters:[window.PunkPostOffice,'open'],
      gifts:[window.PunkGiftStudio,'open'],
      memories:[window.PunkMemoryBox,'open'],
      creative:[window.PunkCreativeHub,'open'],
      showcase:[window.PunkShowcase,'open'],
      content:[window.PunkContentCreator,'open'],
      connections:[window.PunkConnections,'open'],
      discover:[window.PunkDiscovery,'open']
    };

    if(calls[id]){
      const [object,method]=calls[id];

      if(typeof object?.[method]!=='function'){
        return null;
      }

      return ()=>object[method]();
    }

    if(typeof C.Views[id]==='function'&&
       typeof C.openApp==='function'){
      return ()=>C.openApp(id);
    }

    return null;
  }

  function list(place){
    return (destinations[place]||[])
      .filter(([id])=>Boolean(action(id)));
  }

  function enter(place,id){
    if(!destinations[place]?.some(a=>a[0]===id)){
      return false;
    }

    const run=action(id);

    if(!run)return false;

    C.shut();
    run();

    return true;
  }

  window.PunkDistrictDestinations={
    list,enter,action
  };
})();
