(function(){
  function star(x,y,r){
    const points=Array.from({length:10},(_,i)=>{
      const a=(i*36-90)*Math.PI/180;
      const d=i%2?r*.44:r;
      return `${(x+Math.cos(a)*d).toFixed(2)},${
        (y+Math.sin(a)*d).toFixed(2)}`;
    });

    return points.join(' ');
  }

  function render(kind,c,T){
    const {path,line,r,shade}=T;

    const dark=shade(c,-30);
    const light=shade(c,35);

    let s='';

    switch(kind){
      case 'ribbon_blouse':
        s+=path(
          'M37 54L48 59L40 67L34 59Z',
          '#f3e7e3'
        );

        s+=path(
          'M59 54L48 59L56 67L62 59Z',
          '#f3e7e3'
        );

        s+=path(
          'M48 65Q31 53 36 66L48 69Q60 74 60 65Q64 55 48 65Z',
          '#bc829c'
        );

        s+=path(
          'M46 68L40 78L46 75L48 81L51 73L56 77L50 68Z',
          '#a96d89'
        );

        s+=r(46,63,4,5,'#e0a7bd');

        for(const y of [74,79,83]){
          s+=r(47.3,y,1.4,1.4,'#eee1d9');
        }

        s+=line(
          'M33 83Q48 88 63 83',
          light,1.4
        );

        break;

      case 'bomber':
        s+=path(
          'M37 53L48 57L59 53L56 62H40Z',
          dark
        );

        s+=line('M48 60V88','#d4d5d1',1.5);

        s+=r(46.5,61,3,4,'#c6c5be');

        s+=line(
          'M33 75L42 71M54 71L63 75',
          dark,2.4
        );

        s+=line(
          'M34 74L42 70M54 70L62 74',
          light,.8
        );

        s+=path(
          'M29 85Q48 88 67 85L66 89Q48 94 30 89Z',
          dark
        );

        for(let x=33;x<65;x+=3){
          s+=line(`M${x} 86v3`,light,.6);
        }

        break;

      case 'cable_knit':
        for(let x=35;x<=61;x+=6){
          for(let y=61;y<=85;y+=6){
            s+=line(
              `M${x} ${y}q-4 3 0 6q4-3 0-6`,
              dark,1.4,.8
            );

            s+=line(
              `M${x+.8} ${y}q-3 3 0 5`,
              light,1,.75
            );
          }
        }

        s+=path(
          'M36 54Q48 63 60 54L57 61Q48 67 39 61Z',
          dark
        );

        s+=path(
          'M28 88Q48 92 68 88L68 93H28Z',
          dark
        );

        for(let x=31;x<68;x+=3){
          s+=line(`M${x} 89v3`,light,.65);
        }

        break;

      case 'star_cardigan':
        s+=path(
          'M40 55H56L48 67Z',
          '#eee8f1'
        );

        s+=line(
          'M37 54L48 69L59 54M48 69V92',
          dark,2.7
        );

        for(const y of [72,78,84,89]){
          s+=r(46.7,y,2.6,2.6,'#e8d2a4');
        }

        for(const [x,y,z] of [
          [37,69,3.4],[58,75,3.7],
          [39,84,2.5],[56,85,2]
        ]){
          s+=`<polygon points="${star(x,y,z)}"
            fill="#e9d4a3"
            stroke="#a99772" stroke-width=".3"/>`;
        }

        break;
    }

    return s;
  }

  window.PunkFashionDetailsV8={render};
})();
