(function(){
  const models={
    short:{
      back:'',
      front:'M24 33Q19 18 30 10Q42 1 58 6Q74 9 74 24L70 34L62 23Q47 16 34 29L29 38Z',
      strands:[
        'M27 23Q39 7 57 13',
        'M33 23Q44 13 59 17',
        'M59 11Q69 15 70 25'
      ]
    },
    middle:{
      back:'M25 19Q48 3 71 19L75 49Q66 60 55 55H40Q26 61 21 49Z',
      front:'M24 35Q18 12 39 6Q49 1 60 7Q80 12 72 37L65 43Q62 24 49 13Q35 23 31 43Z',
      strands:[
        'M46 10Q28 18 28 34',
        'M41 17Q32 25 31 36',
        'M52 10Q70 17 68 36'
      ]
    },
    long:{
      back:'M27 17Q48 0 70 17Q79 32 73 49Q70 62 80 80Q62 91 48 78Q32 89 17 80Q25 60 21 44Q18 29 27 17Z',
      front:'M24 35Q19 10 39 6Q61 -1 73 15L73 36L70 48Q76 68 70 79L62 74Q67 58 62 39Q57 22 48 15Q33 28 34 43Q28 64 34 78L24 81Q15 69 24 35Z',
      strands:[
        'M44 11Q27 21 29 43Q23 62 28 75',
        'M52 11Q68 19 66 40Q62 62 69 75',
        'M37 11Q23 23 26 36'
      ]
    },
    messy:{
      back:'',
      front:'M24 36L20 22L25 15L22 10L34 11L38 3L47 8L58 2L64 9L76 10L73 18Q80 27 70 38L63 27L57 32L47 20L39 30L32 26L28 42Z',
      strands:[
        'M27 23Q32 13 43 13',
        'M40 19Q48 10 58 10',
        'M55 18Q67 16 70 28',
        'M30 28L36 19'
      ]
    },
    buzz:{
      back:'',
      front:'M27 29Q24 15 36 11Q48 6 60 11Q73 15 69 29L64 24Q48 18 32 25Z',
      strands:[]
    },
    wolf_cut:{
      back:'M24 18Q48 0 72 18L75 42L81 58L70 55L77 73L60 68L48 79L35 69L18 75L27 56L15 60L22 41Z',
      front:'M23 34Q16 18 31 8L42 3L50 7L61 4Q78 11 76 28L69 39L61 27L55 35L45 20L35 32L30 47L22 52L25 37Z',
      strands:[
        'M28 24Q34 13 44 12',
        'M46 15L55 10Q66 15 69 24',
        'M29 31Q25 41 25 45',
        'M63 25L70 33'
      ]
    },
    mullet:{
      back:'M26 17Q48 1 70 17L73 46L81 64L70 61L73 75L61 70L49 77L34 71L22 76L25 61L16 66L24 44Z',
      front:'M25 35Q19 13 35 8Q48 1 61 8Q76 13 72 32L63 30L55 21L47 27L38 20L30 32L28 42Z',
      strands:[
        'M28 23Q42 8 56 13',
        'M39 19Q54 11 67 24',
        'M61 17L69 28'
      ]
    },
    curtain:{
      back:'M27 16Q48 2 69 16L75 39L68 51L59 46H37L27 51L21 39Z',
      front:'M24 34Q15 17 34 7Q49 0 61 7Q82 17 72 39Q69 46 61 48L64 33Q62 21 49 12Q36 21 34 33L35 48Q25 45 24 34Z',
      strands:[
        'M45 10Q23 23 29 40',
        'M40 16Q29 27 31 38',
        'M53 10Q74 24 66 42'
      ]
    },
    wavy:{
      back:'M25 17Q33 2 49 7Q64 0 73 15Q82 28 73 42Q84 54 74 65Q84 76 68 82Q53 88 48 74Q34 87 20 79Q10 69 23 57Q12 43 23 33Z',
      front:'M25 34Q15 23 26 12Q32 1 45 7Q61 -3 71 10Q84 20 73 34L69 44Q77 56 68 67L73 77L62 80Q57 68 63 58Q54 46 62 33Q57 20 48 18Q36 22 35 36Q28 47 35 57Q28 67 35 78L23 81Q14 68 23 57Q15 43 25 34Z',
      strands:[
        'M29 23Q30 10 42 13Q49 15 42 22',
        'M51 12Q69 5 70 23Q59 26 64 34',
        'M26 40Q20 49 27 57Q21 66 28 74',
        'M67 40Q73 48 66 57Q72 66 67 73'
      ]
    },
    bob:{
      back:'M24 17Q48 0 72 17Q80 34 76 50Q64 61 48 55Q32 61 20 50Q16 34 24 17Z',
      front:'M24 43Q16 15 35 7Q48 0 63 7Q80 16 75 43L69 55L60 51L62 30Q49 32 33 25L34 51L24 56Z',
      strands:[
        'M27 23Q40 9 60 13',
        'M30 18Q42 21 59 23',
        'M67 19Q73 35 68 48',
        'M27 32L28 48'
      ]
    },
    ponytail:{
      back:'M28 17Q48 0 68 16L70 37L63 49H34L25 37ZM64 14Q85 4 88 26Q88 42 79 51Q76 61 85 70L73 77Q57 65 65 47Q76 30 64 25Z',
      front:'M25 34Q19 15 35 8Q50 0 64 10Q76 19 72 35L65 32L57 21L42 25L32 38L28 40Z',
      strands:[
        'M28 22Q44 7 61 14',
        'M32 27Q47 19 64 22',
        'M56 12Q65 16 69 28'
      ]
    },
    twintail:{
      back:'M25 19Q48 3 71 19L72 47H24ZM24 18Q6 5 4 28Q4 42 13 53Q15 63 7 73L21 80Q35 65 26 48Q17 30 28 26ZM72 18Q90 5 92 28Q92 42 83 53Q81 63 89 73L75 80Q61 65 70 48Q79 30 68 26Z',
      front:'M25 35Q19 15 34 8Q49 0 63 8Q78 15 72 35L65 40L58 25L51 29L46 19L38 28L32 41Z',
      strands:[
        'M29 23Q36 11 44 12',
        'M49 11Q64 11 68 27',
        'M33 27L40 18',
        'M57 20L64 31'
      ]
    }
  };

  function renderBack(a,c,T){
    const m=models[a.hair]||models.messy;
    const {path,line,shade}=T;

    if(!m.back)return '';

    let art=path(m.back,shade(c,-21));

    const long=['long','wolf_cut','mullet','wavy'];

    if(long.includes(a.hair)){
      art+=line(
        'M24 46Q29 57 23 71',
        shade(c,12),1.15,.7
      );

      art+=line(
        'M72 46Q67 57 73 71',
        shade(c,8),1.15,.7
      );
    }

    if(a.hair==='ponytail'){
      art+=line(
        'M76 20Q84 31 74 48Q68 62 77 68',
        shade(c,24),1.5,.75
      );

      art+=line('M69 20L75 24','#c2a9a0',3);
    }

    if(a.hair==='twintail'){
      for(const x of [17,79]){
        art+=line(
          `M${x} 18v6`,
          '#b5a6ae',4
        );
      }

      art+=line(
        'M12 29Q11 44 19 54Q23 64 15 71',
        shade(c,24),1.4,.75
      );

      art+=line(
        'M84 29Q85 44 77 54Q73 64 81 71',
        shade(c,24),1.4,.75
      );
    }

    return art;
  }

  function renderFront(a,c,T,prefix){
    const m=models[a.hair]||models.messy;
    const {path,line,shade,oval}=T;
    const id=prefix+'hair_v7_clip';

    let art=path(m.front,c);
    let texture='';

    if(a.hair==='buzz'){
      for(let y=12;y<29;y+=2.8){
        for(let x=28;x<71;x+=3.5){
          texture+=oval(
            x+(Math.round(y)%2),
            y,.6,.45,
            shade(c,24),.62
          );
        }
      }
    }else{
      m.strands.forEach((d,i)=>{
        texture+=line(
          d,shade(c,30),
          i===0?1.8:1.05,.7
        );

        texture+=`<g transform="translate(0 2)">
          ${line(d,shade(c,-24),.75,.58)}
        </g>`;
      });
    }

    art+=`<defs>
      <clipPath id="${id}">
        <path d="${m.front}"/>
      </clipPath>
    </defs>
    <g clip-path="url(#${id})">
      ${texture}
    </g>`;

    return art;
  }

  window.PunkHairArtV7={
    models,renderBack,renderFront
  };
})();
