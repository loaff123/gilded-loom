"""Paint a 2× storefront cover from the game's own embroidery, then print at 630×500.

Uses Pillow, NumPy and the Windows KaiTi and Times New Roman Bold typefaces.
"""
from math import cos, sin, tau, pi, hypot
from pathlib import Path
from random import Random

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps

from atelier import Art, OUT, S, bez, polar, ramp
from embroidery import petal, fan, TEAL, BRONZE, FLAX

W, H = 630, 500
DEST = Path(__file__).resolve().parents[1] / 'release/itch_cover.png'
C = (315, 287)
R = 247
INK = '#07081d'
GILT = '#ffe9a2'


def plate(name, width, angle=0):
    src = Image.open(OUT / (name + '.png')).convert('RGBA')
    im = src.resize((round(width*S), round(width*S*src.height/src.width)), Image.Resampling.LANCZOS)
    return im.rotate(angle, Image.Resampling.BICUBIC, expand=True) if angle else im


def place(a, im, x, y):
    a.im.alpha_composite(im, (round(x*S-im.width/2), round(y*S-im.height/2)))


def tint(a, mask, color, blur, strength=1, offset=0):
    if blur:
        mask = mask.filter(ImageFilter.GaussianBlur(blur*S))
    if strength != 1:
        mask = mask.point(lambda k: min(255,k*strength))
    a.im.paste(color, (0, round(offset*S), a.im.width, a.im.height+round(offset*S)), mask)


def gleam(a, x, y, r, hue='#ffb232'):
    # Droplets of light on metallic edges.
    d = round(8*r*S)
    mist = Image.new('RGBA', (d,d), hue)
    alpha = Image.new('L', (d,d))
    ImageDraw.Draw(alpha).ellipse((.38*d,.38*d,.62*d,.62*d), fill=255)
    mist.putalpha(alpha.filter(ImageFilter.GaussianBlur(.11*d)))
    place(a,mist,x,y)
    a.star(x,y,r*1.5)
    a.star(x,y,r,'white')


def hoop(a):
    tile = Image.open(OUT / 'velvet_tile.png')
    cloth = Image.new('RGB',a.im.size)
    for i in range(0,cloth.width,tile.width):
        for j in range(0,cloth.height,tile.height):
            cloth.paste(tile,(i,j))
    y,x = np.mgrid[:H*S,:W*S]/S
    radius = np.hypot(x-C[0],y-C[1])
    theta = np.arctan2(y-C[1],x-C[0])
    # Raking light reveals the weave, with an inner shadow cast by the hoop.
    cloth = np.array(cloth,dtype=float)
    cloth += np.exp(-((x-271)/245)**2-((y-307)/187)**2)[:,:,None]*[1,24,32]
    cloth *= (.56 + .44*np.clip((R-radius)/24,0,1))[:,:,None]
    a.im.paste(Image.fromarray(cloth.astype('uint8')))
    garden = ImageEnhance.Color(plate('garden',756)).enhance(1.35)
    garden.putalpha(garden.getchannel('A').point(lambda p: p*.8))
    mask = Image.fromarray(np.uint8(np.clip(radius-R,0,1)*255))
    outside = a.im.copy()
    outside.alpha_composite(garden.resize((garden.width,H*S),Image.Resampling.LANCZOS),
                            ((W*S-garden.width)//2,0))
    a.im.paste(outside,mask=mask)

    # Narrow rings of brass, worked over walnut with a broken, wavy grain.
    layer = np.abs(radius-R-9)<=10
    r = radius[layer]-R
    t = theta[layer]
    metal = ramp('#ffde94 #ad571e #ffefa1 #d68a42 #79431e #ffe5a1 #ab5f23 #ffde94', (t/pi+1)/2)
    grain = np.sin(r*6+.6*np.cos(t*29)+2*np.sin(10*t))
    wood = ramp('#130d1c #692e1a #99542e #501921 #aa693a #532214 #150a11',r/18)
    wood += (grain*11 + 13*np.sin(6*t))[:,None]*[1,.84,.4]
    pixels = np.array(a.im)
    for center,width in [(1,1.3),(4,.52),(15,.68),(17.4,1.15)]:
        gold = np.abs(r-center)<width
        wood[gold] = metal[gold]
    pixels[layer,:3] = np.uint8(wood.clip(0,255))
    a.im.paste(Image.fromarray(pixels))
    for r in [R-8,R-12]:
        a.oval(*C,r,r,None,'#715135',.5)
    for i in range(180):
        t = tau*i/180
        a.line([polar(C,R+5,t),polar(C,R+(12 if i%5==0 else 8),t)],'#e8ad63',.9)
        if i%15 == 0:
            p = polar(C,R+9,t)
            a.star(*p,7,'#3b1716')
            a.star(*p,5,GILT)
            a.line([polar(C,R-4,t),polar(C,R-18,t)],'#d1995a',1)
            a.star(*polar(C,R-18,t),3,GILT)
    place(a,plate('hoop_clasp',98),317,22)


def shears(a):
    # An enamel silhouette with a red edge and a live ruby at the pivot.
    enemy = Art(W,H)
    for name,turn in [('left',-180),('right',-200)]:
        place(enemy,plate('boss_blade_'+name,134,turn),392,300)
    blade = enemy.im.getchannel('A')
    tint(a,blade,'#c50e39',20,1.6)
    tint(a,blade.filter(ImageFilter.MaxFilter(5)),'#ff7957',0,.68)
    enamel = ImageOps.colorize(enemy.im.convert('L'),'#100a23','#ff9365','#94082e',midpoint=192)
    a.im.paste(enamel,mask=blade)
    place(a,plate('boss_pivot',48),392,300)
    gleam(a,391,298,4,'#ff1b40')


def petals(a):
    floral = Art(W,H)
    p = (229,348)
    for i in range(12):
        angle = tau*i/12
        petal(floral,polar(p,34,angle),angle,55+10*sin(4*angle),13,TEAL,.45,vein=True)
    for x,y,b in [(181,345,3.35),(257,379,.8),(245,306,5.3)]:
        fan(floral,(x,y),b,33,BRONZE)
    bloom = ImageEnhance.Color(plate('stamp_peony',159,15)).enhance(1.75)
    place(floral,bloom,*p)
    tint(a,floral.im.getchannel('A'),INK,7,1.7,6)
    a.im.alpha_composite(floral.im)
    gleam(a,227,346,7)
    # Ginkgo sprays and roses cross the rim in the foreground.
    for side in [-1,1]:
        def q(x,y):
            return ((x if side<0 else W-x),y)
        for x,y,b in [(26,443,-1.25),(93,453,-.44),(68,477,-.7),(48,435,-1.02)]:
            petal(a,q(x,y),b if side<0 else pi-b,83,20,TEAL,side*.7,vein=True)
        fan(a,q(119,484),-.35 if side<0 else pi+.35,55,FLAX)
        place(a,plate('stamp_peony',172,52*side),*q(42,471))


def silk(a):
    # Measure distance along the loop so the three strands twist at an even pitch.
    rail = [(308,388)]
    for b,c,d in [((386,324),(266,201),(147,271)),((39,340),(145,446),(264,454)),
                   ((343,460),(428,432),(470,341))]:
        rail.extend(bez(rail[-1],b,c,d,n=360)[1:])
    thread = Art(W,H)
    for w,blur,color,k in [(17,17,'#ff721a',1),(9,6,'#ffb116',1.4),(4,3,'#fff68f',1)]:
        mask = Image.new('L',a.im.size)
        ImageDraw.Draw(mask).line([(round(x*S),round(y*S)) for x,y in rail],255,w*S)
        tint(a,mask,color,blur,k)
    rng = Random(102)
    along = 0
    for i,((x,y),(x1,y1)) in enumerate(zip(rail,rail[1:])):
        ds = hypot(x1-x,y1-y)
        def offset(d):
            return (x+(y1-y)*d/ds,y-(x1-x)*d/ds)
        along += ds
        t = i/len(rail)
        theta = along*.41
        width = 1.4+t*2.1
        for j in range(3):
            phi = theta+j*tau/3
            tone = '#fffede' if sin(phi)>.33 else '#ffbd36' if sin(phi)>-.48 else '#cb621c'
            thread.oval(*offset(width*cos(phi)*.69),width*.51,width*.51,tone)
        thread.oval(*offset(6*sin(along*.022)),.5,.5,'#ffde75')
        if rng.random()<.21:
            w = rng.uniform(.26,1.46)
            px,py = offset(rng.gauss(0,15))
            tone = rng.choice(['#fffbd7','#ffb400','#ffea77'])
            if px<323 or py>370:
                a.oval(px,py,w,w,tone)
    a.im.alpha_composite(thread.im)
    place(a,plate('brass_pin',16),*rail[0])
    gleam(a,330,334,10)
    for i in [180,310,584,819,995]:
        gleam(a,*rail[i],rng.uniform(4,9))
    shuttle = Art(W,H)
    sprite = plate('shuttle',150,47).filter(ImageFilter.UnsharpMask(1.3,80,6))
    place(shuttle,sprite,467,342)
    mask = shuttle.im.getchannel('A')
    tint(a,mask,'#14041d',10,2.5)
    tint(a,mask,'#f39a17',15,1.55)
    tint(a,mask,'#fff687',4,1.9)
    a.im.alpha_composite(shuttle.im)
    gleam(a,518,289,13)
    gleam(a,469,325,7)


def lettering(a, text, y, face, size, weight, tracking):
    font = ImageFont.truetype(face,size*S)
    ink = Image.new('L',a.im.size)
    pen = ImageDraw.Draw(ink)
    x = S*8
    for ch in text:
        pen.text((round(x),0),ch,fill=255,font=font,stroke_width=round(weight*S))
        x += font.getlength(ch)+tracking*S
    ink = ink.crop(ink.getbbox())
    left,top = (W*S-ink.width)//2, round(y*S-ink.height/2)
    mask = Image.new('L',a.im.size)
    mask.paste(ink,(left,top))
    tint(a,mask,INK,9,3,3)
    tint(a,mask,INK,5,1.7,0)
    stroke = mask.filter(ImageFilter.MaxFilter(7))
    tint(a,stroke,'#1a0c17',1,1,4)
    for shift,shade in [(3,'#733319'),(1.5,'#c87524'),(0,'#683114')]:
        tint(a,stroke,shade,0,1,shift)
    # Raking light across the relief catches the top and left edges.
    dy,dx = np.gradient(np.array(ink.filter(ImageFilter.GaussianBlur(1.6)),dtype=float)/255)
    v,u = np.mgrid[:ink.height,:ink.width]
    t = .91*v/ink.height + .09*np.sin(13*u/ink.width)
    gold = ramp('#fff3a0 #fffeda #ffdc80 #ffc14f #ffe992 #d98a28 #ffda68',t)
    gold += ((dy+.43*dx)*390+3*np.sin((v+u)*.85))[:,:,None]
    a.im.paste(Image.fromarray(np.uint8(gold.clip(0,255))), (left,top), ink)


def main():
    a = Art(W,H)
    hoop(a)
    shears(a)
    petals(a)
    silk(a)
    lettering(a,'金梭织阵',119,'simkai.ttf',98,1.85,0)
    lettering(a,'GILDED LOOM',194,'timesbd.ttf',35,.25,4)
    for side in [-1,1]:
        x = 315+side*164
        a.line([(x,194),(x+side*42,194)],'#d69e49',1)
        a.star(x,194,5,GILT)
    for p in [(267,54,4),(139,134,6),(491,152,7),(162,228,3),(470,240,4),
              (373,426,3),(246,478,4),(66,284,5),(552,337,4),(206,180,3)]:
        gleam(a,*p)
    DEST.parent.mkdir(exist_ok=True)
    a.im.convert('RGB').resize((W,H),Image.Resampling.LANCZOS).save(DEST,optimize=True)
    with Image.open(DEST) as image:
        assert image.format=='PNG' and image.size==(630,500)
        assert image.getbbox()==(0,0,630,500)
        for size in [(630,500),(315,250)]:
            light = np.asarray(image.resize(size,Image.Resampling.LANCZOS).convert('L'))
            assert light.std()>40 and (light>175).mean()>.04
        print(f'{DEST.name} · 630×500 · {DEST.stat().st_size:,} bytes · thumbnail contrast verified')


if __name__=='__main__':
    main()
