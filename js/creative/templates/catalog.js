(function(){
  const templates=[
    {
      id:'editorial',
      name:'The Editorial',
      subtitle:'Fashion magazine',
      title:'OFF THE RECORD',
      slots:1,
      paper:'#e8e0d2',
      ink:'#292923',
      accent:'#9a705c'
    },
    {
      id:'desktop',
      name:'Desktop Archive',
      subtitle:'Retro Windows',
      title:'PROFILE.EXE',
      slots:4,
      paper:'#b5d9df',
      ink:'#243f65',
      accent:'#a8c99e'
    },
    {
      id:'about',
      name:'About Me',
      subtitle:'Personal moodboard',
      title:'A LITTLE ABOUT ME',
      slots:12,
      paper:'#f0e9df',
      ink:'#423c35',
      accent:'#a69986',
      labels:[
        'MBTI','Food','Character','Color',
        'Season','Music','Game','Animal',
        'Flower','Career','Hobby','Place'
      ]
    },
    {
      id:'together',
      name:'Together',
      subtitle:'Shared memories',
      title:'BETTER TOGETHER',
      slots:2,
      paper:'#e7e1d3',
      ink:'#354b3c',
      accent:'#b5a58b'
    },
    {
      id:'zine',
      name:'Punkshit Zine',
      subtitle:'Street editorial',
      title:'PUNKSHIT',
      slots:3,
      paper:'#183b92',
      ink:'#f5e45c',
      accent:'#f4eee0'
    },
    {
      id:'film',
      name:'Film Archive',
      subtitle:'Analog contact sheet',
      title:'MEMORY ARCHIVE',
      slots:3,
      paper:'#222321',
      ink:'#eae7dc',
      accent:'#b8ac96'
    },
    {
      id:'friendship',
      name:'Friendship Edition',
      subtitle:'Verified connection',
      title:'OUR FRIENDSHIP',
      slots:2,
      paper:'#eae4d6',
      ink:'#304537',
      accent:'#ad9c7a'
    },
    {
      id:'spark',
      name:'Spark Chronicle',
      subtitle:'Verified duo milestone',
      title:'OUR SPARK',
      slots:1,
      paper:'#303744',
      ink:'#ead9b4',
      accent:'#a8c9be'
    }
  ];

  const formats={
    square:[1080,1080],
    portrait:[1080,1350],
    story:[1080,1920]
  };

  function get(id){
    return templates.find(t=>t.id===id)||templates[0];
  }

  window.PunkTemplateCatalog={
    templates,formats,get
  };
})();
