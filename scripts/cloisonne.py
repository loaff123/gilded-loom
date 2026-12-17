"""Nine individually drawn enamel inlays. Each sits inside the same wire bezel."""
from math import pi, sin, tau
from atelier import Art, GOLD, BRASS, IRON, RUBY, JADE, INK, GLINT, HONEY, polar, bez

C = (64,64)


def double_stitch(a):
    for s in [-1,1]:
        path = [(64+24*s*sin(t*pi/28),33+t*.55) for t in range(113)]
        a.wire(path,5,*(('#5edacf','#d9ffeb') if s==1 else (HONEY,GLINT)))
    for y in (33,64,95):
        a.stud(64,y,4)
    for x in [31,97]:
        for y in range(44,86,8):
            a.line([(x,y),(x,y+4)],GLINT,1.6)


def barbs(a):
    a.wire(bez((30,92),(65,89),(52,46),(91,31)),4)
    for i in range(4):
        for s in [-1,1]:
            x,y = 48+i*9,81-i*12
            a.shade([(x,y),(x+s*25,y-17+s*6),(x+s*9,y+4)],GOLD,'diag',GLINT)
    a.star(89,34,11)


def loom(a):
    for x in [41,52,64,76,87]:
        a.line([(x,42),(x,86)],GLINT,2)
    for s in [-1,1]:
        y = 64+s*22
        a.shade([(32,y-5),(96,y+5)],BRASS,rounding=4)
        for x in [40,88]:
            a.stud(x,y,4)
        a.wire(bez((64+s*32,51),(64+s*45,64),(64+s*32,77)),2,'#83ffee')
    a.wire([(40,65),(51,57),(64,72),(76,56),(88,63)],4,'#52efe2','#f4ffc4')


def magnet(a):
    path = bez((37,44),(21,114),(107,114),(91,44))
    a.wire(path,17)
    a.line(path,'#9c1634',11)
    for x in [37,91]:
        a.shade([(x-9,35),(x+9,51)],IRON,'x',rounding=2)
    a.star(64,46,14)
    a.wire([(64,54),(64,73)],2)


def silver(a):
    for x in range(44,85,4):
        a.wire([(x,49),(x-3,82)],3,'#7ba5c3','white')
    for y in [44,83]:
        a.shade([(34,y-7),(94,y+6)],IRON,rounding=4)
    for i in range(3):
        a.line([(26,57+6*i),(41,57+6*i)],GLINT,2)
    a.wire([(87,44),(70,63),(82,63),(67,90)],4)
    a.star(92,38,7,'white')


def velvet(a):
    path = bez((64,98),(9,63),(38,19),(64,48))+bez((64,48),(91,19),(119,63),(64,98))
    a.shade(path,RUBY,'diag',GLINT,2.5)
    a.wire(bez((46,51),(39,64),(63,79)),2)
    a.star(78,54,11)
    a.stud(64,86,4)


def nova(a):
    for i in range(12):
        t = tau*i/12
        a.shade([polar(C,11,t-.48),polar(C,39 if i%2 else 29,t),polar(C,11,t+.48)],
                JADE if i%2==0 else RUBY,'diag',GLINT,1.6)
    a.stud(*C,13,GOLD)
    a.star(*C,10,'white')


def koto(a):
    for i in range(6):
        a.line([(33+i*7,76+i*4),(62+i*6,31+i*4)],GLINT,1.6)
    for i in range(2):
        x,y = 45+i*29,87-i*47
        a.wire(bez((x-18,y-12),(x-3,y+2),(x+20,y+6)),7)
    for i in range(3):
        x,y = 50+10*i,65-i*3
        a.shade([(x-6,y+4),(x+4,y-6),(x+6,y+7)],JADE,'diag',GLINT)
    a.star(86,76,7)


def sovereign(a):
    a.shade([(32,48),(51,64),(64,34),(77,64),(96,48),(85,84),(43,84)],GOLD,'diag',GLINT,2)
    for x,y in [(32,48),(64,34),(96,48),(64,66)]:
        a.stud(x,y,6,RUBY)
    a.wire(bez((43,85),(64,94),(85,85)),4)
    a.wire(bez((31,76),(70,106),(100,48),(96,75)),2)


def medallions():
    for name,paint,enamel in [
        ('double_stitch',double_stitch,'#2f969c'), ('gilded_barbs',barbs,'#c03a34'),
        ('resonant_loom',loom,'#4067a6'), ('silk_magnet',magnet,'#378890'),
        ('quicksilver_bobbin',silver,'#6764ac'), ('crimson_velvet',velvet,'#a31742'),
        ('brocade_nova',nova,'#743f90'), ('koto_harmonics',koto,'#208764'),
        ('sovereign_thread',sovereign,'#a94d2a')]:
        a = Art(128)
        a.shade((*C,61,61),BRASS,'diag',INK,2)
        a.shade((*C,56,56),f'{enamel} #15233f #090f25','radial',GLINT)
        a.ticks(C,54,72,HONEY,2.2,5,.04)
        a.ticks(C,54,72,GLINT,1,3,.04)
        a.shade((*C,47,47),GOLD,'diag',hollow=2)
        for i in range(4):
            x,y = polar(C,51,i*pi/2)
            a.stud(x,y,6)
            a.stud(x,y,3,JADE if i%2 else RUBY)
        paint(a)
        a.save('relic_'+name,4)
