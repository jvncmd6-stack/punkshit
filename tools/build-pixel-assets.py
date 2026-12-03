import json
import struct
import zlib
import base64
import subprocess
from pathlib import Path

W,H=96,128

def rgb(c):
    c=c.lstrip('#')
    return tuple(int(c[i:i+2],16) for i in (0,2,4))+(255,)

def shade(c,n):
    return '#'+''.join(
        '%02x'%max(0,min(255,x+n))
        for x in rgb(c)[:3]
    )

class Sprite:
    def __init__(self):
        self.data=bytearray(W*H*4)

    def pixel(self,x,y,c):
        if 0<=x<W and 0<=y<H:
            i=(y*W+x)*4
            self.data[i:i+4]=bytes(rgb(c))

    def rect(self,x,y,w,h,c):
        for yy in range(y,y+h):
            for xx in range(x,x+w):
                self.pixel(xx,yy,c)

    def poly(self,points,c):
        for y in range(H):
            intersections=[]

            for i,(x1,y1) in enumerate(points):
                x2,y2=points[(i+1)%len(points)]

                if min(y1,y2)<=y<max(y1,y2):
                    intersections.append(
                        x1+(y+.5-y1)*(x2-x1)/(y2-y1)
                    )

            intersections.sort()

            for i in range(0,len(intersections)-1,2):
                for x in range(
                    round(intersections[i]),
                    round(intersections[i+1])
                ):
                    self.pixel(x,y,c)

    def png(self):
        def chunk(t,d):
            return (
                struct.pack('>I',len(d))+t+d+
                struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
            )

        raw=b''.join(
            b'\0'+self.data[y*W*4:(y+1)*W*4]
            for y in range(H)
        )

        return (
            b'\x89PNG\r\n\x1a\n'+
            chunk(b'IHDR',struct.pack(
                '>IIBBBBB',W,H,8,6,0,0,0
            ))+
            chunk(b'IDAT',zlib.compress(raw,9))+
            chunk(b'IEND',b'')
        )

OUT='#20202b'
assets={}

def save(key,s):
    assets[key]=(
        'data:image/png;base64,'+
        base64.b64encode(s.png()).decode()
    )

catalog=json.loads(subprocess.check_output([
    'node','--input-type=module','-e',
    """
    import {PALETTE,OPTIONS} from
      './src/api/personalization/catalog.js';
    console.log(JSON.stringify({PALETTE,OPTIONS}));
    """
],text=True))

P=catalog['PALETTE']

# CHARACTER BASE

for gender in ['male','female']:
    for skin in P['skin']:
        s=Sprite()
        dark=shade(skin,-32)
        light=shade(skin,18)

        s.poly([
            (29,13),(65,13),(74,22),(77,41),
            (72,51),(62,58),(54,60),(42,60),
            (29,55),(21,45),(21,25)
        ],OUT)

        s.poly([
            (30,17),(64,17),(70,25),(73,42),
            (66,51),(55,56),(41,56),
            (30,51),(25,43),(25,27)
        ],skin)

        s.rect(22,34,6,11,OUT)
        s.rect(24,36,5,7,skin)
        s.rect(68,36,7,9,OUT)
        s.rect(68,38,5,5,skin)

        s.rect(30,46,7,4,dark)
        s.rect(61,47,6,3,dark)
        s.rect(39,21,13,4,light)

        s.rect(41,55,14,10,OUT)
        s.rect(43,55,10,10,skin)

        # Hands
        s.rect(20,79,10,15,OUT)
        s.rect(22,82,6,9,skin)
        s.rect(66,79,10,15,OUT)
        s.rect(68,82,6,9,skin)

        if gender=='female':
            for x in [33,53]:
                s.rect(x,32,12,3,OUT)
                s.rect(x-2,31,3,3,OUT)
                s.rect(x,35,11,13,OUT)
                s.rect(x+2,36,8,10,'#fff7ef')
                s.rect(x+4,36,5,10,'#526983')
                s.rect(x+4,36,3,5,'#25263b')
                s.rect(x+4,37,2,3,'#ffffff')

            s.rect(29,46,8,3,'#dc9c9e')
            s.rect(61,46,8,3,'#dc9c9e')
            s.rect(45,51,6,2,'#aa6970')

        else:
            for x in [32,54]:
                s.rect(x,33,12,3,OUT)
                s.rect(x+1,36,10,10,OUT)
                s.rect(x+2,36,8,8,'#e9e4dd')
                s.rect(x+4,36,5,8,'#493d39')
                s.rect(x+4,36,2,3,'#ffffff')

            s.rect(44,51,8,2,dark)

        save('base:'+gender+':'+skin,s)

# HAIRSTYLE SPRITES

styles=[
    'short','middle','long','messy','buzz',
    'wolf_cut','mullet','curtain','wavy',
    'bob','ponytail','twintail'
]

for style in styles:
    for color in P['hairColor']:
        hi=shade(color,27)
        mid=shade(color,12)
        low=shade(color,-22)

        back=Sprite()
        front=Sprite()

        if style in [
            'long','wavy','wolf_cut',
            'mullet','ponytail','twintail'
        ]:
            end=88 if style in ['long','wavy'] else 67

            back.poly([
                (23,19),(73,19),(80,43),
                (77,59),(82,end),(64,end),
                (59,61),(36,61),(31,end),
                (14,end),(19,57),(16,43)
            ],OUT)

            back.poly([
                (25,22),(71,22),(76,44),
                (72,60),(78,end-3),
                (67,end-3),(61,57),
                (35,57),(28,end-3),
                (18,end-3),(23,56),(20,43)
            ],low)

        front.poly([
            (20,20),(25,10),(37,6),
            (59,6),(72,11),(79,23),
            (77,37),(69,39),(65,23),
            (54,24),(47,34),(39,29),
            (32,36),(23,38)
        ],OUT)

        front.poly([
            (24,21),(29,13),(39,9),
            (57,9),(69,14),(75,24),
            (73,34),(70,35),(65,20),
            (52,20),(46,30),(39,25),
            (32,32),(25,34)
        ],color)

        front.poly([
            (29,15),(43,10),(57,10),
            (64,15),(46,14),(36,19)
        ],hi)

        front.rect(27,22,5,8,mid)
        front.rect(66,21,5,9,low)

        if style=='buzz':
            front=Sprite()
            front.rect(27,14,42,15,OUT)
            front.rect(30,17,36,9,color)
            front.rect(34,18,22,2,hi)

        if style in ['middle','curtain','bob']:
            front.poly([
                (23,20),(43,13),(44,25),
                (34,31),(30,43),(22,45)
            ],color)

            front.poly([
                (53,14),(73,20),(74,44),
                (65,43),(61,30),(53,24)
            ],color)

        if style in ['long','wavy','wolf_cut','bob']:
            end=81 if style in ['long','wavy'] else 60

            for x in [19,65]:
                front.poly([
                    (x,27),(x+10,27),
                    (x+13,45),(x+9,54),
                    (x+13,end),(x,end),
                    (x-3,55),(x+1,42)
                ],OUT)

                front.poly([
                    (x+2,30),(x+8,30),
                    (x+10,44),(x+6,54),
                    (x+9,end-3),(x+2,end-3),
                    (x,55),(x+4,42)
                ],color)

                front.rect(x+3,42,3,10,hi)
                front.rect(x+5,57,3,8,mid)

        save('hairback:'+style+':'+color,back)
        save('hairfront:'+style+':'+color,front)

# CLOTHING SPRITES

for style in catalog['OPTIONS']['top']:
    for color in P['topColor']:
        s=Sprite()
        dark=shade(color,-35)
        hi=shade(color,25)

        s.poly([
            (36,58),(60,58),(73,65),
            (77,82),(66,89),(63,84),
            (66,94),(30,94),(33,84),
            (30,89),(19,84),(23,65)
        ],OUT)

        s.poly([
            (37,61),(59,61),(70,67),
            (73,81),(67,84),(61,77),
            (63,91),(33,91),(35,77),
            (29,84),(23,81),(26,67)
        ],color)

        s.rect(29,69,4,10,dark)
        s.rect(64,69,4,10,dark)
        s.rect(35,87,26,4,dark)
        s.rect(35,65,9,3,hi)
        s.rect(53,79,7,2,dark)

        if style in ['hoodie','sweater','oversized']:
            s.rect(41,77,14,9,dark)
            s.rect(43,78,10,6,color)

        if style=='hoodie':
            s.rect(41,61,3,13,dark)
            s.rect(52,61,3,13,dark)

        if style in ['jacket','varsity','cardigan']:
            s.rect(44,61,8,27,'#e8e2d7')
            s.rect(42,64,2,26,dark)
            s.rect(52,64,2,26,dark)
            s.rect(34,68,5,5,'#e8e2d7')

        if style in ['striped','flannel']:
            for y in range(67,89,6):
                s.rect(34,y,28,2,dark)

        if style=='crop_jacket':
            s.rect(43,61,10,25,'#e8e2d7')
            s.rect(34,85,28,4,dark)

        save('top:'+style+':'+color,s)

for style in catalog['OPTIONS']['bottom']:
    for color in P['bottomColor']:
        s=Sprite()
        dark=shade(color,-30)
        hi=shade(color,22)

        wide=style in ['baggy','wide_leg','cargo']
        left=23 if wide else 28
        right=73 if wide else 68

        s.poly([
            (30,88),(66,88),(right,118),
            (51,118),(48,102),(45,118),
            (left,118)
        ],OUT)

        s.poly([
            (33,91),(47,91),(44,115),
            (left+3,115)
        ],color)

        s.poly([
            (49,91),(63,91),(right-3,115),
            (52,115)
        ],color)

        s.rect(35,94,3,17,hi)
        s.rect(55,95,3,16,hi)
        s.rect(left+4,111,14,3,dark)
        s.rect(right-18,112,14,3,dark)

        if style in ['cargo','baggy']:
            for x in [30,55]:
                s.rect(x,99,11,9,dark)
                s.rect(x+1,100,9,2,hi)

        save('bottom:'+style+':'+color,s)

# SHOES

for style in catalog['OPTIONS']['shoes']:
    for color in P['shoesColor']:
        s=Sprite()

        for x in [24,50]:
            s.rect(x,113,23,12,OUT)
            s.rect(x+2,115,19,7,color)
            s.rect(x+3,120,17,3,'#eae5dc')
            s.rect(x+5,116,8,2,shade(color,45))
            s.rect(x+5,119,8,1,'#eae5dc')

        save('shoes:'+style+':'+color,s)

# ACCESSORIES

for style in ['none','glasses','round_glasses',
              'beanie','cap','ribbon','hairpin',
              'earrings','chain','headphone']:
    s=Sprite()

    if style in ['glasses','round_glasses']:
        for x in [29,51]:
            s.rect(x,31,16,3,OUT)
            s.rect(x,46,16,3,OUT)
            s.rect(x,34,3,12,OUT)
            s.rect(x+13,34,3,12,OUT)

        s.rect(45,36,6,3,OUT)

    if style=='beanie':
        s.poly([
            (17,16),(23,7),(35,1),(62,1),
            (75,9),(81,20),(78,29),(18,29)
        ],OUT)

        s.poly([
            (21,17),(26,10),(37,4),(60,4),
            (72,11),(77,20),(75,25),(21,25)
        ],'#526684')

        s.rect(20,21,56,6,'#e7e5df')

        for x in range(26,72,8):
            s.rect(x,22,3,4,'#b9bdc2')

    if style=='cap':
        s.rect(23,8,48,16,OUT)
        s.rect(26,11,42,11,'#46566e')
        s.rect(25,22,57,5,OUT)

    if style=='ribbon':
        s.poly([
            (56,10),(69,5),(69,19),
            (56,15),(46,20),(46,6)
        ],'#b95976')
        s.rect(54,10,5,6,'#e5b4c8')

    if style=='hairpin':
        s.rect(25,20,11,3,'#e9b9bc')

    if style=='earrings':
        s.rect(23,43,3,7,'#dab36f')
        s.rect(72,43,3,7,'#dab36f')

    if style=='chain':
        s.poly([
            (38,61),(43,69),(53,69),
            (58,61),(55,61),(51,66),(45,66)
        ],'#dbb969')

    if style=='headphone':
        s.rect(23,11,50,5,OUT)
        s.rect(17,23,8,20,OUT)
        s.rect(71,23,8,20,OUT)
        s.rect(19,26,4,14,'#8190a8')
        s.rect(73,26,4,14,'#8190a8')

    save('accessory:'+style,s)

# Embedded PNG atlas
# Avoid external asset-loading failures.

target=Path('js/personalization/pixel-assets.js')

target.write_text(
    'window.PunkPixelAssets = '+
    json.dumps(assets,separators=(',',':'))+';\n'
)

print('PASS:',len(assets),'transparent PNG layers')
print('Asset atlas:',round(target.stat().st_size/1024),'KB')
