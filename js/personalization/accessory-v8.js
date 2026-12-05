(function(){
  function render(a,T){
    const {path,line,oval,r}=T;

    let s='';

    switch(a.accessory){
      case 'pearl_necklace':
        s+=line(
          'M37 54Q48 77 59 54',
          '#c4b7a3',1.2
        );

        for(const [x,y] of [
          [37,55],[39,60],[42,64],
          [46,67],[50,67],[54,64],
          [57,60],[59,55]
        ]){
          s+=oval(x,y,2,2,'#f3e8d7');
          s+=oval(x-.5,y-.6,.7,.7,'#fff');
        }

        break;

      case 'crossbody_bag':
        s+=line(
          'M35 53Q47 68 67 85',
          '#4f453e',4
        );

        s+=path(
          'M55 79Q65 76 76 81L78 95Q67 101 55 95Z',
          '#67534a'
        );

        s+=path(
          'M55 79Q66 76 76 81L75 87H56Z',
          '#8f7865'
        );

        s+=line(
          'M58 88H74',
          '#ac947c',.8
        );

        s+=r(64,83,4,4,'#b5a582');

        break;

      case 'canvas_tote':
        s+=line(
          'M65 55Q78 60 75 77',
          '#b5a58c',3
        );

        s+=path(
          'M59 75H80L83 99Q72 104 56 99Z',
          '#e3d6bb'
        );

        s+=path(
          'M75 76H80L83 99L75 101Z',
          '#b9ab90'
        );

        s+=line(
          'M61 81V96M77 81V96',
          '#c3b497',.85
        );

        s+=path(
          'M65 88Q68 82 72 87Q74 92 68 95Z',
          '#80947c'
        );

        break;

      case 'moon_pendant':
        s+=line(
          'M37 54Q42 67 48 72Q54 67 59 54',
          '#d9c28c',1.1
        );

        s+=path(
          'M49 69Q39 72 46 80Q53 83 57 75Q50 79 49 69Z',
          '#e6cf91'
        );

        s+=oval(48,73,.9,.9,'#fff0c7');

        break;

      default:
        return null;
    }

    return s;
  }

  window.PunkAccessoryV8={render};
})();
