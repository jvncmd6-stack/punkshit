(function(){
  const looks=[
    {
      id:'afterhours',
      name:'Afterhours',
      outfit:{
        top:'oversized',
        topColor:'#272934',
        bottom:'baggy',
        bottomColor:'#3d414b',
        shoes:'high_top',
        shoesColor:'#22242c',
        accessory:'chain'
      }
    },
    {
      id:'campus',
      name:'Campus Days',
      outfit:{
        top:'varsity',
        topColor:'#657754',
        bottom:'jeans',
        bottomColor:'#556d8c',
        shoes:'sneakers',
        shoesColor:'#f1ede7',
        accessory:'round_glasses'
      }
    },
    {
      id:'quiet',
      name:'Quiet Luxury',
      outfit:{
        top:'cardigan',
        topColor:'#e2dfca',
        bottom:'wide_leg',
        bottomColor:'#b8b5a6',
        shoes:'loafers',
        shoesColor:'#854d3c',
        accessory:'none'
      }
    },
    {
      id:'urban',
      name:'Urban District',
      outfit:{
        top:'jacket',
        topColor:'#52647b',
        bottom:'cargo',
        bottomColor:'#4b5148',
        shoes:'boots',
        shoesColor:'#22242c',
        accessory:'beanie'
      }
    },
    {
      id:'soft',
      name:'Soft Sunday',
      outfit:{
        top:'sweater',
        topColor:'#d8b8c1',
        bottom:'wide_leg',
        bottomColor:'#b4a38b',
        shoes:'platform',
        shoesColor:'#f1ede7',
        accessory:'hairpin'
      }
    },
    {
      id:'retro',
      name:'Retro Club',
      outfit:{
        top:'flannel',
        topColor:'#763a44',
        bottom:'jeans',
        bottomColor:'#778eaa',
        shoes:'high_top',
        shoesColor:'#b49a80',
        accessory:'glasses'
      }
    }
  ];

  const keys=[
    'top','topColor',
    'bottom','bottomColor',
    'shoes','shoesColor',
    'accessory'
  ];

  function valid(catalog,key,value){
    const list=
      catalog.options[key]||
      catalog.palette[key]||[];

    return list.includes(value);
  }

  function apply(avatar,catalog,outfit,canUse){
    const result={...avatar};

    for(const key of keys){
      const value=outfit[key];

      if(valid(catalog,key,value)&&
         canUse(catalog,key,value)){
        result[key]=value;
      }
    }

    return result;
  }

  function shuffle(avatar,catalog,canUse,random=Math.random){
    const result={...avatar};

    for(const key of keys){
      const values=(
        catalog.options[key]||
        catalog.palette[key]||[]
      ).filter(v=>canUse(catalog,key,v));

      if(values.length){
        result[key]=values[
          Math.floor(random()*values.length)
        ];
      }
    }

    return result;
  }

  window.PunkFashionCollection={
    looks,keys,valid,apply,shuffle
  };
})();
