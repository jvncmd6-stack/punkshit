(function(){
  const locations=[
    {
      id:'residence',
      name:'Residence',
      subtitle:'Your personal space',
      x:50,y:50,w:240,h:130,
      door:{x:170,y:200},
      color:'#d6d1ba',roof:'#667f72',
      type:'residential'
    },
    {
      id:'market',
      name:'Lapak',
      subtitle:'Community marketplace',
      x:430,y:50,w:240,h:130,
      door:{x:550,y:200},
      color:'#dbc0a0',roof:'#927156',
      type:'shop'
    },
    {
      id:'cafe',
      name:"Raka's Café",
      subtitle:'Coffee & conversation',
      x:50,y:260,w:240,h:130,
      door:{x:170,y:410},
      color:'#cdb89f',roof:'#695747',
      type:'cafe'
    },
    {
      id:'post',
      name:'Post Office',
      subtitle:'Letters & thoughtful gifts',
      x:430,y:260,w:240,h:130,
      door:{x:550,y:410},
      color:'#e1cdb5',roof:'#a07860',
      type:'post'
    },
    {
      id:'creative',
      name:'Creative Studio',
      subtitle:'Make something yours',
      x:50,y:470,w:240,h:130,
      door:{x:170,y:620},
      color:'#afc1c6',roof:'#59778b',
      type:'studio'
    },
    {
      id:'arcade',
      name:'Arcade',
      subtitle:'Games & challenges',
      x:430,y:470,w:240,h:130,
      door:{x:550,y:620},
      color:'#b8abc7',roof:'#766589',
      type:'arcade'
    },
    {
      id:'park',
      name:'Central Park',
      subtitle:'Meet & hang out',
      x:50,y:700,w:240,h:140,
      door:{x:170,y:680},
      color:'#a3b997',
      type:'park'
    },
    {
      id:'events',
      name:'Event Plaza',
      subtitle:'Community celebrations',
      x:430,y:700,w:240,h:140,
      door:{x:550,y:680},
      color:'#d6c4a1',
      type:'plaza'
    }
  ];

  const blocks=[
    ...locations.slice(0,6).map(b=>({
      x:b.x-6,
      y:b.y-12,
      w:b.w+12,
      h:b.h+12
    })),
    {x:105,y:750,w:130,h:65},
    {x:485,y:750,w:130,h:60}
  ];

  const spawn={x:360,y:440};

  function time(timestamp=Date.now()){
    const d=new Date(timestamp+7*3600000);
    const hour=d.getUTCHours();

    const phase=hour>=5&&hour<8
      ?'morning'
      :hour>=8&&hour<17
      ?'day'
      :hour>=17&&hour<19
      ?'sunset':'night';

    return {
      hour,
      phase,
      label:{
        morning:'Pagi',
        day:'Siang',
        sunset:'Sore',
        night:'Malam'
      }[phase],
      clock:String(hour).padStart(2,'0')+':'+
        String(d.getUTCMinutes()).padStart(2,'0')
    };
  }

  window.PunkDistrictWorld={
    width:720,
    height:880,
    locations,
    blocks,
    spawn,
    time,
    get:id=>locations.find(b=>b.id===id)
  };
})();
