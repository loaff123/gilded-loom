"""Satin stitches follow curved petals. Knotwork and couching outline their edges."""
from math import sin, cos, pi, tau
from random import Random
from PIL import ImageColor
from atelier import Art, bez, polar, col, GOLD, RUBY, JADE, GLINT, HONEY

LEAF = '#13203a #13415a #388085 #6faba4'
ROSE = '#7c283f #b8404b #f5846a #ffd69c'
PEARL = '#97452f #e89260 #fff0c6 #ffddd1'
TEAL = '#102a42 #196769 #6dada1 #ffdd90'
FLAX = '#815228 #ce893b #ffdd84 #fff4b6'
BRONZE = '#342435 #745031 #bc8649 #f8d783'
DUSK = '#09132b #0d273f #184259 #396373'


def mix(x,y,t):
    return (x[0]*(1-t)+y[0]*t,x[1]*(1-t)+y[1]*t)


def fibre(c,k):
    return tuple(max(0,min(255,int(i*k))) for i in c)


def couch(a,path,ink='#aa7240',light='#ffe792',w=1.6):
    a.line(path,'#11162b',w+1.7)
    a.line(path,ink,w)
    a.line([(x-.3,y-.5) for x,y in path],light,w*.43)
    for i in range(0,len(path)-1,6):
        a.line(path[i:i+2],light,w)


def petal(a,start,angle,r,w,dye,curve=0,edge='#efbd67',tip=.88,vein=False):
    # Two bent rails define a petal. Stitches fan out from the central vein.
    def p(u,v):
        return polar(polar(start,r*u,angle),v*w,angle+pi/2)
    left = bez(start,p(.32,curve-1),p(tip,curve-1),p(1,curve*.4))
    right = bez(start,p(.27,curve+1),p(tip,curve+1),p(1,curve*.4))
    a.poly(left+right[::-1],dye.split()[0],'#080d1e',3)
    steps = max(12,round(w*1.85))
    for j in range(steps+1):
        t = j/steps
        rail = [mix(q,z,t) for q,z in zip(left,right)]
        k = (.84+.15*sin(t*pi*2)+.11*cos(j*2.8))*(1 if t<.5 else .89)
        for i in range(0,48,4):
            c = col(dye,i/50+.26*abs(t-.5))
            a.line(rail[i:i+5],fibre(c,k),1.6)
    if edge:
        a.line(left,edge,1.15)
        a.line(right,edge,.74)
        for j in range(12,46,5):
            a.line(left[j:j+2],fibre(ImageColor.getrgb(edge),1.3),1.65)
    if vein:
        mid = [mix(q,z,.5) for q,z in zip(left,right)]
        for i in range(4,36,5):
            for rail in (left,right):
                a.line([mid[i],mix(rail[i+10],mid[i+10],.17)],edge,.55)
        a.line(mid,edge,1)


def center(a,c,r):
    for i in range(31):
        b = tau*i/31
        p = polar(c,r*(1.25+.19*cos(i*8)),b)
        a.line([c,p],'#ffd677',r*.07)
        a.stud(*p,r*.097)
    a.shade((*c,r*.82,r*.82),GOLD,'dome')
    for i in range(23):
        a.oval(*polar(c,r*.13*i**.5,i*2.4),r*.068,r*.063,'#9d5430','#ffed95',.55)


def peony(a,c,r,turn=0,dyes=(ROSE,ROSE,PEARL,ROSE)):
    for j,(n,h,w) in enumerate([(13,1,.37),(10,.8,.35),(9,.61,.26),(7,.39,.22)]):
        for i in range(n):
            b = i*tau/n+turn+j*.77
            petal(a,c,b,r*h*(1+sin(7*i+j)*.095),r*w,dyes[j],
                  .36*cos(i*3+j),'#f7bf75',1.23)
    center(a,c,.17*r)


def lotus(a,c,r,turn=0,main=PEARL):
    for n,span,h,w,dye in [(7,1.56,1,.37,ROSE if main==PEARL else TEAL),
                            (5,1.71,.86,.34,main),(3,1.95,.69,.33,main)]:
        for i in range(n):
            t = span*(i/(n-1)*2-1)
            petal(a,c,turn-pi/2+t,r*h*(1-.12*cos(t)),r*w,dye,.28*t,'#ffd281')
    center(a,polar(c,r*.34,turn-pi/2),r*.119)
    for i in [0,4,1,3,2]:
        petal(a,c,turn-1.36+i*.68-pi/2,r*(.23+.13*abs(i-2)),r*.21,main,0,'#ffd281',.92)


def fan(a,c,b,r,dye):
    # Ginkgo veins radiate between scalloped lobes with a split at the crown.
    rng = Random(63)
    for s in [-1,1]:
        edge = []
        for i in range(81):
            u = i/80
            t = b+s*(.014+u*1.14)
            h = r*(.98-.26*u**5-.25*(1-u)**24+.025*sin(t*21))
            end = polar(c,h,t)
            path = bez(c,polar(c,h*.57,b+s*.57*u),end,n=12)
            edge.append(end)
            for j in range(0,12,3):
                a.line(path[j:j+4],fibre(col(dye,.24+j/13),rng.uniform(.65,1.16)),2)
            if i%9==0:
                a.line(path,'#d99b52',.7)
        a.line(edge,'#f7cd7d',1.5)


def stamps():
    for name in ['lotus','ginkgo','chrysanthemum','peony']:
        a = Art(320)
        c = (160,160)
        for i in range(8):
            b = i*pi/4
            couch(a,bez(polar(c,68,b),polar(c,184,b+.62),polar(c,128,b+.8),polar(c,125,b+.64)))
            petal(a,polar(c,75,b),b,76,22,TEAL,.6,vein=True)
            a.stud(*polar(c,140,b+.4),3)
        if name=='lotus':
            lotus(a,(160,205),129,0,FLAX)
        elif name=='ginkgo':
            for i in range(3):
                fan(a,polar(c,14,i*tau/3),i*tau/3,111,FLAX)
            center(a,c,17)
        elif name=='chrysanthemum':
            for j in range(3):
                for i in range(19):
                    petal(a,c,i*tau/19+j*.49,126-29*j,16-j*2,FLAX,1.15,'#fee2a5')
            center(a,c,25)
        else:
            peony(a,c,122,.25,(FLAX,ROSE,FLAX,PEARL))
        a.save('stamp_'+name)


def garden():
    a = Art(1280,720)
    rng = Random(121)
    for s in [1,-1]:
        def p(x,y):
            return (x if s==1 else 1280-x,y)
        def branch(coords,count,r,dye,edge):
            rail = bez(*[p(*q) for q in coords],n=96)
            couch(a,rail,'#615035',edge,2.6)
            for i in range(count):
                j = int(12+74*i/count)
                side = 1 if i%2 else -1
                angle = .7*i/count + (.25 if side==1 else -1.7)
                if rail[-1][1] > rail[0][1]:
                    angle = -angle
                length = r*(.52+.55*rng.random())
                petal(a,rail[j],angle if s==1 else pi-angle,length,
                      length*rng.uniform(.21,.41),dye,.6*side*s,edge,vein=True)
        # A second, dark layer gives the sprays depth.
        branch([(-45,600),(185,421),(244,670),(444,434)],13,115,DUSK,'#497177')
        branch([(-48,35),(82,4),(23,249),(176,331)],10,99,DUSK,'#3b5969')
        branch([(225,-40),(259,53),(456,36),(424,192)],8,86,DUSK,'#415b69')
        branch([(-40,27),(159,110),(151,-13),(349,86)],11,88,LEAF,'#a58756')
        branch([(-83,408),(20,486),(225,331),(134,157)],9,70,DUSK,'#908058')
        branch([(-25,672),(-38,419),(295,528),(271,388)],11,108,LEAF,'#c19455')
        branch([(135,766),(354,668),(314,611),(448,666)],11,98,TEAL,'#c79b60')
        branch([(0,704),(103,681),(13,471),(187,443)],8,92,LEAF,'#eda959')
        # Fine gold tendrils, knots and berries.
        for y,d in [(289,-1),(427,1),(693,1)]:
            path = bez(p(-18,y),p(118,y-d*8),p(146,y-d*132),p(267,y-d*78),n=110)
            couch(a,path,'#a5773c','#e4b97b',1.3)
            for i in range(9,110,8):
                pos = polar(path[i],4+rng.random()*15,rng.uniform(0,tau))
                a.line([path[i],pos],'#ceb27a',1)
                a.stud(*pos,rng.uniform(1,3.8),RUBY if i%3==0 else GOLD)
        for x,y,b,h in [(88,336,-2.1,58),(178,146,-.15,79),(67,158,1.49,62),
                        (234,584,-.56,75),(309,687,-1.4,68),(358,101,1.1,49)]:
            fan(a,p(x,y),b if s==1 else pi-b,h,BRONZE)
        for x,y,r,t in [(40,372,41,-.6),(262,268,35,.54),(309,550,42,.5)]:
            if s==-1:
                y -= 52
            couch(a,bez(p(x-56,y+135),p(x+37,y+78),p(x,y)),w=2)
            for j in [-1,0,1]:
                petal(a,p(x,y),-pi/2+s*(t+j*.4),r*(1-.25*abs(j)),r*.38,
                      ROSE if j else PEARL,0,tip=1.06)
        if s==1:
            peony(a,p(49,92),79,.4)
            lotus(a,p(168,550),134,.26)
            peony(a,p(42,657),111,.82)
            peony(a,p(213,692),58,1)
        else:
            lotus(a,p(99,200),109,-.49)
            peony(a,p(129,542),116,1.2)
            peony(a,p(21,692),73,.2)
            lotus(a,p(261,675),91,-.3)
    a.save('garden',5)


def crest():
    a = Art(520,268)
    # A swallowtail night moth with couched wing ribs and paired eyespots.
    for s in [-1,1]:
        def p(x,y):
            return (260+s*x,y)
        def curve(*ps):
            return bez(*[p(x,y) for x,y in ps])
        tail = curve((5,132),(144,101),(88,263),(187,209))
        couch(a,tail,w=3.5)
        couch(a,curve((5,140),(167,136),(153,250),(230,165)),w=1.6)
        for i in (29,34,39,44):
            a.stud(*tail[i],3)
        for i in range(6):
            petal(a,p(8,131),.95*s+.0-i*.22*s+(pi if s<0 else 0),100+6*i,25,
                  TEAL if i%2 else FLAX,-.55*s,'#ffd485')
        wing = (curve((4,132),(28,32),(134,65),(202,19))+
                curve((202,19),(197,121),(118,165),(6,141)))
        a.shade(wing,'#f1b458 #562834 #123f52 #15717d #102239','diag','#ffdd86',4)
        for i in range(8):
            f = i/7
            tip = wing[int(51+i*3.8)]
            rail = bez(p(12,133),p(45,65+68*f),p(127,69+83*f),tip)
            couch(a,rail,w=2.3)
            a.stud(*rail[36],3,GOLD if i%2 else JADE)
        couch(a,curve((7,130),(54,46),(129,78),(197,26)),w=5)
        for x,y,r in [(142,86,17),(81,166,12)]:
            a.stud(*p(x,y),r+4)
            a.stud(*p(x,y),r,JADE if y>90 else RUBY)
            a.star(*p(x,y),r*.82)
        for i in range(3):
            petal(a,p(9,132),(-.9+i*.31)*s+(pi if s<0 else 0),84-i*7,14,FLAX,-.52*s,'#ffedb4')
        couch(a,curve((3,99),(11,35),(59,29),(40,45)),w=2)
        a.stud(*p(40,44),3)
        a.star(*p(205,132),9)
    a.shade((260,139,11,51),GOLD,'x','#602722',2)
    for i in range(8):
        a.stud(260,178-i*9,6+i*.61)
    a.stud(260,127,13,JADE)
    a.stud(260,96,10,GOLD)
    a.star(260,50,17)
    a.save('crest')
