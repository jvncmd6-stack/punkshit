(function(){
  function render(a,T){
    const premium=window.PunkAccessoryV8?.render(a,T);
    if(premium!==null&&premium!==undefined)return premium;
    const {path,line,oval,r}=T;

    let art='';

    switch(a.accessory){
      case 'glasses':
        for(const x of [31,51]){
          art+=`<rect x="${x}" y="30"
            width="15" height="12" rx="2.8"
            fill="#c9e4ee" fill-opacity=".13"
            stroke="#37373f" stroke-width="1.6"/>`;

          art+=line(
            `M${x+2} 33l5 -1.3`,
            '#ffffff',.8,.65
          );
        }

        art+=line(
          'M46 34Q48.5 32 51 34M31 33L27 30M66 33L70 30',
          '#37373f',1.3
        );
        break;

      case 'round_glasses':
        for(const x of [38.5,57.5]){
          art+=`<circle cx="${x}" cy="36" r="7.4"
            fill="#e5dbbd" fill-opacity=".08"
            stroke="#b6a17c" stroke-width="1.3"/>`;

          art+=line(
            `M${x-5} 33q2 -3 5 -3`,
            '#e5d8b8',.85,.85
          );
        }

        art+=line(
          'M46 35Q48.5 32.5 51 35M31 34L27 32M65 34L70 32',
          '#a89572',1.1
        );
        break;

      case 'headphone':
        art+=path(
          'M22 31V19Q23 3 48 3Q73 3 74 19V31H69V20Q67 9 48 9Q29 9 27 20V31Z',
          '#404754'
        );

        for(const x of [20,68]){
          art+=path(
            `M${x+2} 27q-3 2 -3 7v5q1 6 5 6h5v-18Z`,
            '#626e7e'
          );

          art+=line(
            `M${x+3} 30v11`,
            '#9da7b4',1.3
          );
        }

        art+=line(
          'M31 10Q48 1 65 10',
          '#9097a1',1.2,.75
        );
        break;

      case 'studio_headphone':
        art+=path(
          'M21 31V20Q20 1 48 1Q76 1 75 20V31H70V20Q68 8 48 8Q28 8 26 20V31Z',
          '#282e3a'
        );

        for(const x of [18,68]){
          art+=path(
            `M${x+3} 26h7v20h-7q-4 -3 -4 -10t4 -10Z`,
            '#46546c'
          );

          art+=path(
            `M${x+5} 29h5v14h-5Z`,
            '#242a36'
          );

          art+=line(
            `M${x+3} 31v10`,
            '#a8c78c',1.5
          );
        }

        art+=line(
          'M31 7Q48 -1 65 7',
          '#8d98a7',1.2
        );

        art+=line(
          'M75 44Q76 50 62 49',
          '#333b49',1.6
        );

        art+=oval(61,49,2.4,1.3,'#292e35');
        break;

      case 'cap':
        art+=path(
          'M24 23Q24 4 47 2Q70 2 73 22L60 25L40 24Z',
          '#3c485d'
        );

        art+=path(
          'M24 21Q40 19 55 24Q40 31 17 27Q12 24 24 21Z',
          '#52617a'
        );

        art+=line(
          'M47 4Q34 10 34 22M47 4Q60 10 62 22',
          '#77849a',.85,.7
        );

        art+=oval(47,3,2.5,1.5,'#a3aab2');
        break;

      case 'beanie':
        art+=path(
          'M23 24Q19 2 40 1Q69 -5 74 16L75 25Z',
          '#82938d'
        );

        for(let x=29;x<71;x+=4){
          art+=line(
            `M${x} 9q-2 6 0 14`,
            '#a4b4aa',1,.6
          );
        }

        art+=path(
          'M22 21Q48 19 75 21L74 29Q48 27 23 29Z',
          '#647b72'
        );

        for(let x=26;x<73;x+=3){
          art+=line(
            `M${x} 22v5`,
            '#9daf9f',.7,.65
          );
        }

        art+=r(61,22,6,5,'#c4b69d');
        break;

      case 'ribbon':
        art+=path(
          'M57 13Q45 -1 43 7L44 22Q50 24 57 17Q70 27 75 19L73 4Q68 0 57 13Z',
          '#ad6883'
        );

        art+=path(
          'M55 17L49 32L57 27L61 34L63 18Z',
          '#99536f'
        );

        art+=line(
          'M46 9Q51 10 55 15M73 9Q67 10 60 15',
          '#e4abc0',1.2
        );

        art+=path(
          'M54 12Q58 10 62 13V19Q58 22 54 18Z',
          '#db9ab2'
        );
        break;

      case 'chain':
        art+=line(
          'M37 55Q38 65 48 69Q58 65 59 55',
          '#866c40',2.2
        );

        art+=line(
          'M37 54Q39 65 48 68Q57 65 59 54',
          '#d8bb77',1.25
        );

        for(const [x,y] of [
          [38,58],[40,62],[44,66],
          [48,68],[52,66],[56,62],[58,58]
        ]){
          art+=oval(x,y,1.4,.65,'#f2deb0');
        }

        art+=path(
          'M46 69L48 67L50 69V73H46Z',
          '#d9b871'
        );
        break;

      case 'earrings':
        for(const x of [27,69]){
          art+=oval(x,43,1.9,1.8,'#e4cd9b');

          art+=`<ellipse cx="${x}" cy="47"
            rx="2.5" ry="4.2"
            fill="none"
            stroke="#c5a568"
            stroke-width="1.3"/>`;

          art+=line(
            `M${x-1.7} 45q-1 2 0 4`,
            '#f4e4bf',.7
          );
        }
        break;

      case 'hairpin':
        art+=path(
          'M26 22L39 17L40 19L27 24Z',
          '#dab3bf'
        );

        art+=path(
          'M27 26L41 21L42 23L28 28Z',
          '#d9d6ca'
        );

        art+=line(
          'M28 22L38 18',
          '#fff1ed',.7
        );
        break;
    }

    return art;
  }

  window.PunkAccessoryArtV7={render};
})();
