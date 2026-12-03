import sharp from 'sharp';
import fs from 'node:fs';

const O='#302b35';

function rect(x,y,w,h,c){
  return `<rect x="${x}" y="${y}" width="${w}"
    height="${h}" fill="${c}"/>`;
}

function poly(points,c){
  return `<polygon points="${points}" fill="${c}"
    stroke="${O}" stroke-width="1.3"
    stroke-linejoin="miter"/>`;
}

function master(female){
  let s='';

  const skin='#e5b89a';
  const shadow='#bd8e77';
  const light='#f4d0b1';

  const hair=female?'#65483e':'#363541';
  const hairLight=female?'#89665a':'#555361';
  const hairDark=female?'#47332f':'#252630';

  const shirt=female?'#a94e61':'#64768c';
  const shirtLight=female?'#c57380':'#8194a8';
  const shirtDark=female?'#783c50':'#455568';

  // BACK HAIR

  if(female){
    s+=poly(
      '30,13 40,8 57,8 67,14 73,28 72,54 77,74 65,79 57,66 37,67 26,78 20,70 25,48 24,27',
      hairDark
    );

    s+=poly(
      '25,29 33,21 37,49 31,69 24,71',
      hair
    );

    s+=poly(
      '63,21 70,30 68,50 73,70 64,74 59,52',
      hair
    );
  }

  // LEGS

  s+=poly(
    '32,84 64,84 66,103 65,119 50,119 48,96 46,119 30,119 30,101',
    '#3c465b'
  );

  s+=poly(
    '34,88 45,88 44,115 33,115',
    '#52627c'
  );

  s+=poly(
    '51,88 62,88 63,115 52,115',
    '#52627c'
  );

  s+=rect(35,91,2,17,'#74849b');
  s+=rect(53,91,2,17,'#74849b');

  s+=rect(34,110,10,2,'#30394c');
  s+=rect(53,110,10,2,'#30394c');

  // SHOES

  for(const x of [28,50]){
    s+=poly(
      `${x+3},116 ${x+15},116 ${x+17},119 ${x+19},120 ${x+19},125 ${x},125 ${x},121`,
      '#e0ddd8'
    );

    s+=rect(x+4,118,10,2,'#faf4e9');
    s+=rect(x+2,123,15,2,'#7c7c86');
    s+=rect(x+6,120,7,1,'#99949a');
  }

  // NECK

  s+=poly(
    '42,47 54,47 54,58 42,58',
    skin
  );

  s+=rect(43,48,10,4,shadow);

  // HANDS AND ARMS

  for(const x of [22,65]){
    s+=poly(
      `${x},68 ${x+9},68 ${x+8},85 ${x+3},89 ${x},86`,
      skin
    );

    s+=rect(x+1,81,2,5,shadow);
  }

  // BODY AND CLOTHING

  if(female){
    s+=poly(
      '39,54 56,54 65,59 73,67 73,79 64,81 60,71 58,79 62,87 34,87 38,79 36,71 31,81 22,79 23,66 31,59',
      shirt
    );
  }else{
    s+=poly(
      '37,54 59,54 69,59 75,66 74,79 65,81 61,70 63,87 33,87 35,70 31,81 22,79 21,66 28,59',
      shirt
    );
  }

  s+=poly(
    '37,54 42,52 48,59 54,52 59,54 54,63 42,63',
    shirtDark
  );

  s+=rect(33,63,3,11,shirtLight);
  s+=rect(61,63,3,11,shirtDark);
  s+=rect(38,82,20,3,shirtDark);

  s+=rect(40,65,2,10,shirtLight);
  s+=rect(54,65,2,10,shirtLight);

  s+=poly(
    '39,75 57,75 55,82 41,82',
    shirtDark
  );

  s+=rect(42,76,12,3,shirt);

  // FACE

  s+=poly(
    '34,14 62,14 68,21 70,35 66,44 59,50 37,50 30,44 26,35 28,22',
    skin
  );

  s+=rect(29,30,4,9,shadow);
  s+=rect(63,30,4,9,shadow);
  s+=rect(37,45,22,3,shadow);
  s+=rect(37,21,18,4,light);

  // EYES

  for(const x of [35,53]){
    s+=rect(x-1,29,10,2,hairDark);
    s+=rect(x,32,8,10,O);
    s+=rect(x+1,33,6,8,'#fff3e8');

    s+=rect(
      x+3,33,4,8,
      female?'#54758a':'#66524e'
    );

    s+=rect(x+4,33,2,5,O);
    s+=rect(x+3,34,2,2,'#ffffff');

    if(female){
      s+=rect(x-1,32,2,3,O);
    }
  }

  s+=rect(47,41,2,2,shadow);

  if(female){
    s+=rect(31,43,5,2,'#d69997');
    s+=rect(60,43,5,2,'#d69997');
    s+=rect(45,46,6,1,'#ac6e73');
  }else{
    s+=rect(44,46,8,1,'#9d7062');
  }

  // FRONT HAIR

  if(female){
    s+=poly(
      '25,28 26,17 32,9 43,5 57,6 67,12 73,22 72,35 64,33 60,23 51,19 42,26 33,30 31,39 25,36',
      hair
    );

    s+=poly(
      '30,18 38,11 49,9 60,12 65,17 53,14 42,16 34,23',
      hairLight
    );

    s+=poly(
      '25,32 33,29 34,45 31,55 34,67 28,72 23,64 26,49',
      hair
    );

    s+=poly(
      '64,25 71,29 69,46 74,63 69,73 62,65 64,49',
      hair
    );

    s+=rect(27,47,2,12,hairLight);
    s+=rect(67,49,2,10,hairLight);

  }else{
    s+=poly(
      '25,30 24,21 30,12 38,8 46,9 53,5 66,10 72,20 72,33 65,30 61,22 54,28 47,21 40,30 33,26 29,37',
      hair
    );

    s+=poly(
      '30,18 39,12 45,13 53,9 64,14 67,20 57,16 49,19 40,17 34,22',
      hairLight
    );

    s+=rect(27,24,3,8,hairDark);
    s+=rect(66,23,3,8,hairDark);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg"
    width="96" height="128" viewBox="0 0 96 128"
    shape-rendering="crispEdges">${s}</svg>`;
}

for(const gender of ['male','female']){
  await sharp(Buffer.from(master(gender==='female')))
    .png()
    .toFile(`assets/studio-v4/${gender}.png`);

  console.log('PASS:',gender,'master sprite');
}
