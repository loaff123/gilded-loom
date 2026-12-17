"""Rebuild the complete sprite set with Python 3.11, Pillow, NumPy and SciPy."""
from math import pi, tau, sin, cos
from PIL import Image, ImageOps
import numpy as np
from scipy.ndimage import gaussian_filter
from atelier import (OUT, Art, BRASS, GOLD, IRON, RUBY, JADE, WOOD, INK,
                     HONEY, GLINT, bez, polar)
from embroidery import garden, crest, stamps
from cloisonne import medallions


def velvet():
    # All phases have integer periods across the tile. Wrap the nap filters too.
    rng = np.random.default_rng(1049)
    y,x = np.mgrid[:1024,:1024] * tau/1024
    def noise(sigma):
        n = gaussian_filter(rng.normal(size=x.shape),sigma,mode='wrap')
        return n/n.std()
    warp = np.sin(128*x+.18*noise((24,3)))
    weft = np.sin(128*y+.18*noise((3,24)))
    twill = np.sin((x+y)*64)
    sheen = warp*(.55+.45*twill)+weft*(.55-.45*twill)
    nap = 1.5*noise(34)+.93*noise((2,11))+.7*noise((12,1))
    lamp = (np.cos(x-2.6)+np.cos(y-2.5))*.75
    tone = 5.8*sheen + 2*twill + nap + rng.normal(size=x.shape)*4
    rgb = np.stack([17+tone*.7+lamp,25+tone*.93+lamp,46+tone+lamp*.4],axis=-1)
    fabric = Image.fromarray(rgb.clip(0,255).astype('uint8'))
    fabric.resize((512,512),Image.Resampling.LANCZOS).save(OUT/'velvet_tile.png')


def fittings():
    a = Art(256,96)
    a.shade([(19,22),(231,44)],BRASS,rounding=5)
    for x in range(64,208,6):
        a.line([(x,23),(x-6,42)],'#5f3219',2)
        a.line([(x+2,24),(x-4,40)],GLINT,1)
    for x in [62,194]:
        a.shade([(x-21,23),(x+21,85)],BRASS,'x',rounding=7)
        a.shade([(x-29,66),(x+29,91)],BRASS,rounding=5)
        a.shade([(x-24,11),(x+24,56)],BRASS,'x',rounding=8)
        for h in [15,48]:
            a.shade([(x-26,h),(x+26,h+6)],GOLD,rounding=3)
        a.stud(x,33,11)
        a.line([(x-6,37),(x+6,29)],INK,2.5)
        for side in [-16,16]:
            a.stud(x+side,78,5)
    a.shade([(4,9),(35,57)],BRASS,rounding=7)
    for h in range(14,55,5):
        a.line([(6,h),(33,h-1)],'#74421c',2)
        a.line([(6,h+1),(33,h)],GLINT,1)
    a.shade([(218,17),(242,49)],GOLD,rounding=6)
    a.save('hoop_clasp')
    a = Art(64)
    for r,c in [(29,BRASS),(24,GOLD),(20,'#773313 #ffdf7c #361121')]:
        a.shade((32,32,r,r),c,'diag')
    a.ticks((32,32),27,32,INK,1.3,5,.065)
    a.shade((32,32,17,17),'#ffffff #fff6cf #e1c49c #a76b45 #fff7d5','dome')
    a.star(26,24,6,'white')
    a.save('brass_pin')


def shuttle():
    a = Art(128)
    def lens(l,r,h):
        return bez((l,64),(40,64-h),(87,64-h),(r,64))+bez((r,64),(87,64+h),(40,64+h),(l,64))
    a.shade(lens(2,125,41),GOLD,'diag',INK,2)
    a.shade(lens(7,120,34),BRASS,'y','#ffe481',1.5)
    a.shade(lens(19,107,25),'#5d1f10 #180e22 #984319','y','#661815',1.8)
    for s in [-1,1]:
        a.wire(bez((6,64),(52,64+s*39),(83,64+s*32),(122,64)),4,'#dc8625','#fff5a9')
        for x in [27,36,88,97]:
            d = (x-63)/abs(x-63)
            a.wire([(x,64+s*13),(x+d*6,64+s*19)],2.5)
    for x in [17,109]:
        a.stud(x,64,6,JADE)
    a.shade([(31,60),(96,69)],BRASS,rounding=4)
    a.shade([(42,49),(84,79)],'#f4a947 #fffaf0 #fff8cc #dfa35e #fff59e',rounding=10)
    for i in range(46,82,3):
        a.line([(i+4,51),(i-2,76)],'#d59555',.8)
        a.line([(i+5,52),(i-1,74)],'#fffde5',1.3)
    for x in [42,84]:
        a.shade((x,64,4,16),GOLD)
    a.star(80,55,7,'#ffffff')
    a.save('shuttle')


def beetle():
    a = Art(128)
    for s in [-1,1]:
        for i,(x,h) in enumerate([(24,13),(8,64),(19,108)]):
            p = (64+28*s,43+15*i)
            q = (64+(42+6*(i==1))*s, (32,54,86)[i])
            tip = (64+(64-x)*s,h)
            a.wire([p,q,tip,(tip[0]+s*7,h+3)],5)
            a.stud(*q,5)
            a.wire([(64+13*s,37),(64+25*s,17),(64+17*s,6),(64+14*s,12)],4)
    a.shade((64,31,24,21),'#846457 #311826 #0d1228','dome')
    for x in [51,77]:
        a.stud(x,23,6,RUBY)
    a.shade((64,73,40,47),BRASS,'diag',INK,2)
    a.shade((64,73,37,44),'#eb8766 #ca143e #6c0724 #230b24','dome')
    for s in [-1,1]:
        path = bez((64,38),(64+s*43,16),(64+s*51,98),(64+s*8,113))
        a.shade(path+[(64,111)],'#ff9393 #ff3550 #c60832 #7b062b #540e24','dome','#52091f',2)
        for i in range(4,43,3):
            a.line(path[i:i+2],'#ffbe7d',1.7)
        for i in range(4):
            a.oval(64+s*(22+4*sin(i)),51+i*14,3,4,'#790b29','#ff7464',.8)
    a.line([(64,36),(64,112)],'#350e1b',4)
    for y in range(40,101,14):
        for s in [-1,1]:
            p,q = (64+s*8,y),(64-s*8,y+10)
            for k in [p,q]:
                a.oval(*k,2.5,2.5,INK)
            a.wire([p,q],3,'#ffd791','#fffdda','#851f21')
    a.stud(64,36,5)
    a.save('burr_beetle',8)


def moth():
    a = Art(160)
    for s in [-1,1]:
        def p(x,y):
            return 80+s*x,y
        a.wire(bez(p(4,58),p(27,19),p(9,19),p(24,11)),2)
        a.stud(*p(24,11),4,RUBY)
        for y,h,t in [(148,105,68),(14,93,76)]:
            path = bez(p(4,92),p(33,h),p(t-1,y+24*(1 if y<80 else -1)),p(t,y))
            a.shade(path+bez(p(t,y),p(25,(y+75)/2),p(8,64)),IRON,'diag',INK,2)
            a.shade(path+bez(p(t,y),p(43,(y+113)/2),p(7,79)),IRON,'y','#fff9db')
            a.wire(bez(p(9,82),p(30,(y+131)/2),p(t-7,y+8*(1 if y<80 else -1))),2)
            a.stud(*p(24,88 if y>80 else 69),6,RUBY)
        a.shade((80+s*23,110,14,17),BRASS,'diag',hollow=5)
    a.shade((80,94,13,37),'#555373 #271437 #0b1026','dome',HONEY,2)
    for y in range(82,123,9):
        w = 12-(y-82)*.15
        a.wire(bez((80-w,y),(80,y+10),(80+w,y)),2)
    a.shade((80,59,17,22),'#63546a #301735 #0a0a18','dome',HONEY,2)
    for x in [71,89]:
        a.halo(x,51,8,'#ff1435')
        a.stud(x,51,6,RUBY)
    a.stud(80,76,7)
    a.save('shear_moth')


def spool(legs):
    a = Art(160)
    if legs:
        for s in [-1,1]:
            for i,(y,h) in enumerate([(34,10),(71,55),(109,149)]):
                x = 80+s*(52+8*(i==1))
                a.wire([(80+22*s,80),(x,y),(x+s*11,h)],5,'#ac8490','#fff2c4')
                a.shade((x,y,7,10),BRASS,'diag',hollow=4)
                a.line([(x+s*11,h),(x+s*17,h+(-6 if i<2 else 6))],GLINT,2)
    a.shade([(48,35),(112,122)],WOOD,'x',rounding=5)
    for i in range(40):
        y = 49+i*1.5
        w = 30-3*sin(i/39*pi)
        path = bez((80-w,y),(63,y+7),(88,y-6),(80+w,y+2))
        a.line(path,'#4c186f',3.8)
        a.line(path,['#ff9afe','#7c44ef','#9963ff','#dc67ff'][i%4],1.6)
        a.line(path[10:18],'#ffd8ff',1)
    for y in [36,118]:
        a.shade([(40,y-9),(120,y+13)],WOOD,'x',rounding=6)
        for h in [y-9,y+8]:
            a.shade([(38,h),(122,h+5)],BRASS,rounding=2)
        for x in [49,80,111]:
            a.stud(x,y+2,4)
    a.shade((80,26,41,10),WOOD,'radial',HONEY,2)
    a.shade((80,26,14,6),'#12081d #53182c','radial',GLINT)
    a.wire(bez((52,55),(79,108),(98,82),(109,68)),2,'#ffd8ef','white','#723284')
    a.stud(80,82,12)
    a.stud(80,82,8,'#ffffff #ffaeff #981be8 #42235c')
    a.save('spool_weaver' if legs else 'spool_sentinel')


def thimble():
    a = Art(160)
    a.shade((80,82,59,64),BRASS,'diag',INK,3)
    a.shade((80,79,55,59),'#fff7b0 #ecc067 #c08233 #6e391c #452121 #ffd06d','dome')
    for j in range(7):
        y = 32+j*10
        for i in range(-4,5):
            x = 80+12*i+6*(j%2)
            if ((x-80)/51)**2 + ((y-81)/53)**2 > .96:
                continue
            v = y+6-((x-80)/16)**2
            a.oval(x,v,4.45,4.7,'#f9cf76')
            a.shade((x,v-1,4.4,4.1),'#3d1520 #78421f #d89a46',edge=None)
    a.shade(bez((27,88),(80,110),(133,88))+[(129,113),(80,128),(31,113)],'#472119 #081827 #022825','y',INK,2.2)
    a.poly([(37,98),(80,108),(122,98),(103,111),(80,116),(57,111)],'#24e9af')
    a.halo(80,110,12,'#09fcbf')
    a.star(80,111,10,'#eefff6')
    for y in [87,112,123]:
        a.wire(bez((24,y),(80,y+27),(136,y)),8)
    for i in range(7):
        a.stud(32+i*16,132-((i-3)**2),4)
    a.save('thimble_warden')
    for path in [[(56,26),(68,48),(61,51),(81,72),(77,86),(96,102)],
                 [(80,71),(98,61),(92,53),(116,38)],[(27,65),(44,73),(42,83),(65,91)],
                 [(132,70),(122,76),(125,80),(100,97)],[(58,140),(65,128),(56,120),(65,114)]]:
        a.line(path,'#401329',9)
        a.line(path,'#fd5828',6)
        a.line(path,'#fff376',2.7)
        a.halo(*path[1],8,'#ffab14')
        a.star(*path[1],5)
    a.save('thimble_warden_cracked')


def shears():
    # Pivot register (128, 128) shared across both blades.
    a = Art(256)
    bow = (184,201)
    for r,w,c in [(48,24,BRASS),(43,15,RUBY),(32,5,GOLD)]:
        a.shade((*bow,r,r-1),c,'diag',hollow=w)
    for i in range(34):
        a.stud(*polar(bow,36,i*tau/34),1.7)
    for s in [-1,1]:
        arc = [polar(bow,43+7*sin(2*i*pi/26),pi/2+s*i*pi/26) for i in range(27)]
        a.wire(arc,2.5)
    a.shade(bez((114,140),(139,151),(150,164),(155,199))+[(168,157),(213,157),(139,114)],RUBY,'diag',HONEY,3)
    a.wire(bez((122,132),(179,161),(146,185),(139,171)),4)
    a.wire(bez((132,121),(178,137),(200,159),(203,145)),3)
    a.shade(bez((9,9),(62,24),(71,14),(146,114))+[(115,145)],IRON,'diag',INK,3)
    a.shade([(9,9),(130,124),(115,145)],'#fffae0 #7285a8 #d6f2ff #ffffff','x','#fffcef',1.4)
    a.shade(bez((10,10),(62,24),(71,14),(146,114))+[(131,119)],BRASS,'diag',HONEY,2)
    a.shade(bez((38,28),(70,33),(101,63),(132,105))+[(124,108)],RUBY,'diag',GLINT,1)
    a.wire(bez((49,36),(102,54),(105,97),(87,76)),2)
    for i in range(4):
        a.stud(64+i*12,45+i*11,2.6)
    a.stud(128,128,19)
    a.stud(214,171,10)
    a.stud(214,171,7,RUBY)
    a.save('boss_blade_left')
    a.im = ImageOps.mirror(a.im)
    a.save('boss_blade_right')
    a = Art(256)
    c = (128,128)
    for i in range(12):
        b = i*pi/6
        a.shade([polar(c,70,b-.17),polar(c,116 if i%3==0 else 96,b),polar(c,70,b+.17),c],GOLD,'diag')
    for r,palette in [(83,BRASS),(74,RUBY),(61,GOLD),(54,INK+' #5c2034')]:
        a.shade((*c,r,r),palette,'diag',INK,2)
    a.ticks(c,81,76,GLINT,2,6,.03)
    for i in range(20):
        a.stud(*polar(c,68,i*pi/10),4)
    for i in range(8):
        b = i*pi/4
        a.wire(bez(polar(c,48,b),polar(c,30,b+.6),polar(c,49,b+.78)),3)
        a.stud(*polar(c,47,b),5)
    a.stud(*c,40)
    for i in range(10):
        b = tau*i/10
        a.shade([c,polar(c,35,b),polar(c,35,b+tau/10)],RUBY,'diag','#fc7274')
    a.stud(*c,21,RUBY)
    a.star(116,112,13,'white')
    a.save('boss_pivot')


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True,parents=True)
    velvet()
    fittings()
    shuttle()
    beetle()
    moth()
    spool(True)
    spool(False)
    thimble()
    shears()
    medallions()
    garden()
    crest()
    stamps()
    print('Generated 2x downsampled artwork in', OUT)
