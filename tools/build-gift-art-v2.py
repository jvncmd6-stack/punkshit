from pathlib import Path
import xml.etree.ElementTree as ET

OUT=Path('assets/gifts')
OUT.mkdir(parents=True,exist_ok=True)

def gradient(id,colors):
    n=len(colors)-1
    stops=''.join(
        f'<stop offset="{i/n}" stop-color="{c}"/>'
        for i,c in enumerate(colors)
    )
    return (
        f'<linearGradient id="{id}" x1="0" y1="0" '
        f'x2=".75" y2="1">{stops}</linearGradient>'
    )

def save(name,art,colors):
    defs=''.join(
        gradient(k,v) for k,v in colors.items()
    )
    svg=f'''<svg xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 160 160">
      <defs>{defs}
        <radialGradient id="shadow">
          <stop stop-color="#241d2a" stop-opacity=".24"/>
          <stop offset="1" stop-color="#241d2a"
            stop-opacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx="80" cy="141" rx="58" ry="12"
        fill="url(#shadow)"/>
      {art}
    </svg>'''

    ET.fromstring(svg)

    path=OUT/(name+'.svg')
    path.write_text('\n'.join(line.rstrip() for line in svg.splitlines())+'\n')

    print('PASS:',path)

save('coffee','''
  <ellipse cx="80" cy="124" rx="60" ry="19"
    fill="#ab9c8d"/>
  <ellipse cx="80" cy="120" rx="60" ry="19"
    fill="url(#ceramic)"/>
  <ellipse cx="80" cy="120" rx="36" ry="10"
    fill="#bba996"/>
  <path d="M113 64Q151 49 144 85Q139 106 110 100"
    fill="none" stroke="#b8a18c" stroke-width="13"/>
  <path d="M113 60Q147 49 140 82Q134 100 112 96"
    fill="none" stroke="#eee1d1" stroke-width="9"/>
  <path d="M34 49H119L113 105Q106 128 77 128
    Q45 128 40 105Z" fill="url(#ceramic)"/>
  <ellipse cx="76.5" cy="49" rx="42.5" ry="16"
    fill="#f4e7d9"/>
  <ellipse cx="76.5" cy="50" rx="36" ry="12"
    fill="url(#coffee)"/>
  <path d="M77 58C45 45 63 37 77 47
    C91 37 109 45 77 58Z" fill="#e6c69f"/>
  <path d="M48 68L53 99Q57 110 63 112"
    stroke="#fff" opacity=".35" stroke-width="6"
    stroke-linecap="round" fill="none"/>
  <path d="M65 27Q54 15 67 6M87 28Q99 16 89 7"
    stroke="#dbd4c7" stroke-width="4"
    stroke-linecap="round" fill="none" opacity=".65"/>
''',{
 'ceramic':['#faf3e9','#dbc7b4','#b29984'],
 'coffee':['#a46d47','#59392c']
})

save('letter','''
  <g transform="rotate(-8 80 80)">
    <rect x="15" y="49" width="130" height="87"
      rx="9" fill="#a78d74"/>
    <rect x="15" y="45" width="130" height="87"
      rx="9" fill="url(#paper)"/>
    <path d="M16 48L80 10L144 48"
      fill="#cdb79e" stroke="#ab947d"/>
    <rect x="35" y="19" width="91" height="78"
      rx="5" fill="#fff8ed"/>
    <path d="M49 37H112M49 49H106M49 61H94"
      stroke="#c7afa0" stroke-width="2"/>
    <path d="M17 50L80 100L143 50V125H17Z"
      fill="url(#paper)"/>
    <path d="M16 128L65 86Q80 74 95 86L144 128"
      fill="#ead8bd" stroke="#cbb49a"/>
    <circle cx="80" cy="86" r="16" fill="#9b4959"/>
    <circle cx="80" cy="84" r="14" fill="url(#wax)"/>
    <path d="M80 92C59 78 72 70 80 79
      C88 70 101 78 80 92Z" fill="#f3b7b9"/>
  </g>
''',{
 'paper':['#fff4e3','#e4ceb3','#c8ae94'],
 'wax':['#d88c9a','#a64f64']
})

save('chocolate','''
  <g transform="rotate(-10 80 80)">
    <rect x="20" y="48" width="120" height="87"
      rx="13" fill="#61443d"/>
    <rect x="20" y="40" width="120" height="87"
      rx="13" fill="url(#box)"/>
    <rect x="29" y="49" width="102" height="69"
      rx="8" fill="#392a26" stroke="#c4a281"/>
    <g stroke="#372522" stroke-width="1.5">
      <rect x="37" y="56" width="25" height="25"
        rx="6" fill="url(#dark)"/>
      <circle cx="80" cy="69" r="13"
        fill="url(#milk)"/>
      <rect x="98" y="56" width="25" height="25"
        rx="7" fill="url(#white)"/>
      <circle cx="50" cy="100" r="13"
        fill="url(#white)"/>
      <rect x="68" y="87" width="25" height="25"
        rx="6" fill="url(#dark)"/>
      <circle cx="111" cy="100" r="13"
        fill="url(#milk)"/>
    </g>
    <path d="M43 66L55 72M73 64L87 73M104 95L117 104"
      stroke="#e9bc90" stroke-width="2" fill="none"/>
    <path d="M15 33H145V53H15Z" fill="url(#box)"/>
    <path d="M70 33H90V53H70Z" fill="#edc4ce"/>
    <path d="M80 34Q30 3 37 27Q44 44 80 34
      Q130 3 123 27Q116 44 80 34Z"
      fill="url(#ribbon)" stroke="#b57c92"/>
    <rect x="72" y="25" width="16" height="14"
      rx="5" fill="#e7b7cb"/>
  </g>
''',{
 'box':['#c09079','#946453','#6d4943'],
 'dark':['#98634e','#54382e'],
 'milk':['#cea27e','#98654a'],
 'white':['#fff1cf','#d4b78b'],
 'ribbon':['#f4d5df','#b77b96']
})

flowers=''

for x,y,r in [
    (43,45,22),(80,29,23),(117,48,21),
    (66,68,23),(101,71,21)
]:
    flowers+=f'''
    <g transform="translate({x} {y})">
      <circle r="{r}" fill="#994f66"/>
      <path d="M-{r} 0Q-{r} -{r} 0 -{r}
        Q{r} -{r} {r} 0Q{r} {r} 0 {r}
        Q-{r} {r} -{r} 0Z"
        fill="url(#petal)"/>
      <path d="M-13 3Q-18-13 0-12Q17-10 12 6
        Q4 19-9 9Q-14-3 0-5Q10-4 4 5"
        fill="none" stroke="#b85f7c"
        stroke-width="5" stroke-linecap="round"/>
      <path d="M-12-9Q-2-17 9-11"
        fill="none" stroke="#f1b4c5"
        stroke-width="3" opacity=".7"/>
    </g>'''

save('bouquet','''
  <path d="M80 111L20 39Q17 70 49 88Z"
    fill="#7f9775"/>
  <path d="M80 111L140 36Q147 72 111 95Z"
    fill="#68846a"/>
  <path d="M33 57L79 120L129 57"
    stroke="#75926c" stroke-width="5" fill="none"/>
'''+flowers+'''
  <path d="M10 73L80 96L150 73L98 145H62Z"
    fill="url(#wrap)"/>
  <path d="M10 73L80 96L62 145Z" fill="#e9d2bc"/>
  <path d="M150 73L80 96L98 145Z" fill="#c9a994"/>
  <path d="M80 112Q37 85 43 108Q48 123 80 117
    Q123 85 117 108Q112 123 80 117Z"
    fill="url(#bow)"/>
  <path d="M76 118L58 138L72 134L77 142L83 118
    L97 139L102 128L111 134L86 116"
    fill="#ba7d97"/>
  <rect x="72" y="106" width="16" height="15"
    rx="5" fill="#e7b3c7"/>
''',{
 'petal':['#f3bdc9','#d68aa0','#af5c78'],
 'wrap':['#fff0d7','#e4cbb3','#ba9b87'],
 'bow':['#f4cadc','#c387a3']
})

save('teddy','''
  <circle cx="43" cy="32" r="24" fill="url(#fur)"/>
  <circle cx="117" cy="32" r="24" fill="url(#fur)"/>
  <circle cx="43" cy="32" r="14" fill="#a77c62"/>
  <circle cx="117" cy="32" r="14" fill="#a77c62"/>
  <ellipse cx="80" cy="106" rx="40" ry="40"
    fill="url(#fur)"/>
  <ellipse cx="36" cy="102" rx="19" ry="28"
    transform="rotate(24 36 102)" fill="url(#fur)"/>
  <ellipse cx="124" cy="102" rx="19" ry="28"
    transform="rotate(-24 124 102)" fill="url(#fur)"/>
  <ellipse cx="50" cy="134" rx="24" ry="15"
    fill="url(#fur)"/>
  <ellipse cx="110" cy="134" rx="24" ry="15"
    fill="url(#fur)"/>
  <ellipse cx="50" cy="136" rx="15" ry="9" fill="#d3b293"/>
  <ellipse cx="110" cy="136" rx="15" ry="9" fill="#d3b293"/>
  <ellipse cx="80" cy="58" rx="49" ry="42"
    fill="url(#fur)"/>
  <ellipse cx="80" cy="74" rx="25" ry="19"
    fill="url(#muzzle)"/>
  <circle cx="62" cy="54" r="5" fill="#44332c"/>
  <circle cx="98" cy="54" r="5" fill="#44332c"/>
  <circle cx="61" cy="52" r="1.5" fill="#fff"/>
  <circle cx="97" cy="52" r="1.5" fill="#fff"/>
  <path d="M70 66Q80 60 90 66Q90 75 80 77
    Q70 75 70 66Z" fill="#735143"/>
  <path d="M80 76V82Q72 88 67 81M80 82Q88 88 93 81"
    stroke="#8e6550" fill="none" stroke-width="2"/>
  <path d="M80 102L49 88L53 112L80 106
    L107 112L111 88Z" fill="url(#bow)"/>
  <rect x="73" y="96" width="14" height="15"
    rx="5" fill="#bd7c93"/>
''',{
 'fur':['#e9c4a3','#c59b78','#9c7459'],
 'muzzle':['#f4ddc1','#dfbb99'],
 'bow':['#e6aebd','#a7627b']
})

save('vinyl','''
  <g transform="rotate(9 110 80)">
    <circle cx="105" cy="80" r="51" fill="#171c24"/>
    <circle cx="105" cy="80" r="49"
      fill="url(#disc)"/>
    <g stroke="#8a95a2" opacity=".24" fill="none">
      <circle cx="105" cy="80" r="44"/>
      <circle cx="105" cy="80" r="39"/>
      <circle cx="105" cy="80" r="34"/>
      <circle cx="105" cy="80" r="29"/>
      <circle cx="105" cy="80" r="24"/>
    </g>
    <circle cx="105" cy="80" r="16" fill="#bc8c83"/>
    <circle cx="105" cy="80" r="3" fill="#eee4d6"/>
  </g>
  <g transform="rotate(-9 56 84)">
    <rect x="10" y="27" width="98" height="108"
      rx="4" fill="#333b48"/>
    <rect x="10" y="24" width="98" height="108"
      rx="4" fill="url(#cover)"/>
    <rect x="19" y="42" width="80" height="64"
      fill="#273447"/>
    <circle cx="67" cy="63" r="16" fill="#e6b69a"/>
    <path d="M19 89L41 57L65 89L81 72L99 96V106H19Z"
      fill="#6f8a91"/>
    <path d="M19 99L50 78L72 98L99 88V106H19Z"
      fill="#a7aca3"/>
    <text x="59" y="36" font-size="8"
      text-anchor="middle" letter-spacing="2"
      fill="#f1e4d4">AFTER HOURS</text>
    <path d="M25 117H93M32 122H86"
      stroke="#c4b4a8" opacity=".6"/>
  </g>
''',{
 'disc':['#515661','#10141d','#353b48'],
 'cover':['#8295a0','#4d6276','#344352']
})

save('musicbox','''
  <path d="M26 65V26Q80 0 134 26V65L80 84Z"
    fill="url(#wood)" stroke="#6a4835" stroke-width="2"/>
  <path d="M34 29Q80 9 126 29V59L80 75L34 59Z"
    fill="url(#velvet)"/>
  <path d="M42 31Q80 16 118 31"
    stroke="#d4ad71" fill="none" stroke-width="2"/>
  <path d="M15 82L80 56L145 82L80 108Z"
    fill="url(#gold)" stroke="#8c6945"/>
  <path d="M25 82L80 63L135 82L80 101Z"
    fill="#67464d"/>
  <ellipse cx="80" cy="82" rx="28" ry="11"
    fill="url(#gold)"/>
  <ellipse cx="80" cy="79" rx="22" ry="8"
    fill="#a88a59"/>
  <path d="M80 79V47" stroke="#c9a96c" stroke-width="4"/>
  <path d="M66 47Q80 26 94 47L80 58Z"
    fill="url(#gold)" stroke="#c29c5f"/>
  <circle cx="80" cy="28" r="7" fill="#e9c994"/>
  <path d="M15 82L80 108V143L15 117Z"
    fill="url(#wood)"/>
  <path d="M80 108L145 82V117L80 143Z"
    fill="url(#woodDark)"/>
  <path d="M20 96L75 117M20 104L75 125
    M85 117L140 96M85 125L140 104"
    stroke="#c49a70" opacity=".4" fill="none"/>
  <path d="M17 82L80 107L143 82"
    stroke="#e3bd81" fill="none" stroke-width="3"/>
  <rect x="34" y="105" width="17" height="13"
    rx="3" transform="rotate(21 34 105)"
    fill="url(#gold)"/>
  <circle cx="43" cy="113" r="2" fill="#6f503c"/>
  <path d="M121 40V22L134 18V33"
    stroke="#e4c47f" stroke-width="2" fill="none"/>
  <ellipse cx="116" cy="41" rx="6" ry="4" fill="#e4c47f"/>
  <ellipse cx="129" cy="34" rx="6" ry="4" fill="#e4c47f"/>
''',{
 'wood':['#b58b65','#906044','#633e30'],
 'woodDark':['#916244','#6a4334','#4c3028'],
 'velvet':['#9d6373','#513343'],
 'gold':['#fff0b5','#d7b574','#9d7848']
})

save('crystal','''
  <path d="M80 8L102 52L151 60L115 96
    L123 145L80 121L37 145L45 96L9 60L58 52Z"
    fill="url(#crystal)" stroke="#c2b0dd" stroke-width="2"/>
  <path d="M80 8L80 80L58 52Z" fill="#e8ddff"/>
  <path d="M80 8L102 52L80 80Z" fill="#a99dd4"/>
  <path d="M9 60L58 52L80 80Z" fill="#dce5ff"/>
  <path d="M151 60L102 52L80 80Z" fill="#ece5ff"/>
  <path d="M9 60L45 96L80 80Z" fill="#a69acb"/>
  <path d="M151 60L115 96L80 80Z" fill="#8c8ac0"/>
  <path d="M37 145L45 96L80 80Z" fill="#b7c6e9"/>
  <path d="M123 145L115 96L80 80Z" fill="#c5b2e3"/>
  <path d="M37 145L80 121V80Z" fill="#8d82b8"/>
  <path d="M123 145L80 121V80Z" fill="#756da8"/>
  <path d="M80 8L80 80L151 60M9 60L80 80L37 145"
    stroke="#f3ebff" stroke-width="2"
    fill="none" opacity=".8"/>
  <path d="M34 13L38 25L50 29L38 33L34 45
    L30 33L18 29L30 25Z" fill="#fff8ed"/>
  <path d="M134 106L138 116L148 120L138 124
    L134 134L130 124L120 120L130 116Z"
    fill="#f5edff"/>
''',{
 'crystal':['#f4edff','#b7b4e2','#8574b9']
})

ticks=''

import math

for i in range(60):
    a=i*math.pi/30
    r=29 if i%5==0 else 33
    ticks+=(
      f'<line x1="{80+r*math.sin(a):.2f}" '
      f'y1="{80-r*math.cos(a):.2f}" '
      f'x2="{80+36*math.sin(a):.2f}" '
      f'y2="{80-36*math.cos(a):.2f}" '
      f'stroke="#e4e2db" '
      f'stroke-width="{2 if i%5==0 else .7}"/>'
    )

save('watch','''
  <rect x="52" y="4" width="56" height="151"
    rx="17" fill="url(#steel)"/>
'''+''.join(
    f'<rect x="54" y="{y}" width="52" height="12" '
    'rx="3" fill="url(#steel)" stroke="#727c88"/>'
    for y in [7,21,35,117,131,145]
)+'''
  <rect x="69" y="4" width="22" height="151"
    fill="#edf0f3" opacity=".25"/>
  <rect x="121" y="70" width="12" height="19"
    rx="4" fill="url(#steel)" stroke="#7b858d"/>
  <circle cx="80" cy="80" r="49"
    fill="#77838f"/>
  <circle cx="80" cy="80" r="47"
    fill="url(#steel)" stroke="#e8ecee"/>
  <circle cx="80" cy="80" r="40"
    fill="url(#dial)" stroke="#667581" stroke-width="3"/>
'''+ticks+'''
  <text x="80" y="64" font-size="6"
    letter-spacing="1.5" text-anchor="middle"
    fill="#eee3ca">PUNKSHIT</text>
  <path d="M80 80L63 63M80 80L102 67"
    stroke="#ede2cc" stroke-width="4"
    stroke-linecap="round"/>
  <path d="M80 80L88 110"
    stroke="#c8a477" stroke-width="1.5"/>
  <circle cx="80" cy="80" r="4" fill="#e9d8b6"/>
  <path d="M49 55Q68 31 94 43"
    stroke="#fff" stroke-width="3" opacity=".35"
    fill="none" stroke-linecap="round"/>
''',{
 'steel':['#fafbfc','#b5bfc8','#727e8b','#d4dbe1'],
 'dial':['#516676','#263b50','#182331']
})

print('ALL NINE GIFT ARTWORKS GENERATED')
