"""Small 2x drawing surface. Coordinates and pen widths are in finished pixels."""
from math import sin, cos, pi, tau
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageColor, ImageFilter

OUT = Path(__file__).resolve().parents[1] / 'public/assets/sprites'
S = 2
BRASS = '#5b2913 #c47929 #ffe492 #fff4bd #ce8737 #7d3f19 #edac49'
GOLD = '#9f4717 #ffda59 #fff9bc #fbb03d #843710 #e79c28'
IRON = '#384460 #9aadcb #ffffff #c0cee0 #737a97 #efffff'
RUBY = '#ffb19a #ff3642 #aa052c #490827 #de3742'
JADE = '#faffe9 #82ffe6 #17aeae #074056 #032534'
WOOD = '#401622 #a14e27 #d08751 #7f321f #35101c #77361c'
INK, HONEY, GLINT = '#2a1420', '#de9a42', '#fff3b0'


def polar(p, r, a):
    return (p[0] + r*cos(a), p[1] + r*sin(a))


def bez(*ps, n=48):
    """Quadratic or cubic Bezier sampled in path order."""
    result = []
    for i in range(n+1):
        u = i/n
        q = ps
        while len(q) > 1:
            q = [(x+(a-x)*u, y+(b-y)*u) for (x,y),(a,b) in zip(q,q[1:])]
        result.append(q[0])
    return result


def ramp(colors, t):
    rgb = np.array([ImageColor.getrgb(c) for c in colors.split()], dtype=float)
    v = np.clip(t, 0, 0.99999)*(len(rgb)-1)
    k = v.astype(int)
    return rgb[k] + (rgb[k+1]-rgb[k])*(v-k)[...,None]


def col(colors, t):
    return tuple(ramp(colors, t).astype('uint8'))


def xy(ps):
    return [(round(x*S), round(y*S)) for x,y in ps]


class Art:
    def __init__(self, w, h=None):
        self.size = (w, h or w)
        self.im = Image.new('RGBA', (w*S, (h or w)*S))
        self.draw = ImageDraw.Draw(self.im)

    def save(self, name, grain=3):
        a = np.asarray(self.im.resize(self.size, Image.Resampling.LANCZOS)).astype(float)
        if grain:
            a[:,:,:3] += np.random.default_rng(23).normal(0,grain,(*a.shape[:2],1))
        a[a[:,:,3] < 3] = 0
        Image.fromarray(a.clip(0,255).astype('uint8')).save(OUT / (name+'.png'))

    def line(self, path, c, w=1):
        self.draw.line(xy(path), fill=c, width=max(1,round(w*S)), joint='curve')

    def wire(self, path, w=4, main=HONEY, light=GLINT, dark=INK):
        self.line(path, dark, w+1.5)
        self.line(path, main, w)
        self.line([(x-.3,y-w*.18) for x,y in path], light, w*.35)

    def poly(self, path, c, border=None, w=1):
        self.draw.polygon(xy(path), fill=c)
        if border:
            self.line([*path,path[0]],border,w)

    def oval(self, x, y, rx, ry, c, edge=None, w=1):
        self.draw.ellipse(xy([(x-rx,y-ry),(x+rx,y+ry)]),fill=c,outline=edge,width=round(w*S))

    def shade(self, shape, colors, mode='y', edge=INK, w=1, hollow=0, rounding=0):
        """Light a masked shape with rolled metal, a specular dome, or dyed enamel."""
        ellipse = isinstance(shape,tuple)
        if ellipse:
            x,y,rx,ry = shape
            path = [(x-rx,y-ry),(x+rx,y+ry)]
        else:
            path = shape
        pts = xy(path)
        x,y = zip(*pts)
        a,b = min(x),min(y)
        width,height = max(x)-a,max(y)-b
        mask = Image.new('L',(width+1,height+1))
        d = ImageDraw.Draw(mask)
        r = (0,0,width,height)
        if rounding:
            d.rounded_rectangle(r, rounding*S, fill=255)
        elif ellipse:
            d.ellipse(r,fill=255)
            if hollow:
                j = round(hollow*S)
                d.ellipse((j,j,width-j,height-j),fill=0)
        else:
            d.polygon([(i-a,j-b) for i,j in pts],fill=255)
        v,u = np.mgrid[:height+1,:width+1]
        u,v = u/max(1,width),v/max(1,height)
        if mode == 'dome':
            t = np.hypot((u-.33)*1.38,(v-.25)*1.3)
        elif mode == 'radial':
            t = np.hypot((u-.5)*2,(v-.5)*2)
        elif mode == 'diag':
            t = .64*u+.36*v
        else:
            t = u if mode=='x' else v
        rgb = Image.fromarray(ramp(colors,t).astype('uint8'))
        self.im.paste(rgb,(a,b),mask)
        if edge:
            if rounding:
                self.draw.rounded_rectangle((a,b,a+width,b+height),rounding*S,outline=edge,width=round(w*S))
            elif ellipse:
                self.oval(*shape,None,edge,w)
            else:
                self.line([*path,path[0]],edge,w)

    def stud(self, x, y, r, colors=BRASS):
        self.shade((x,y,r,r),colors,'dome',INK,min(r*.2,1.4))
        self.oval(x-r*.28,y-r*.42,r*.22,r*.14,'#fffee2')

    def star(self,x,y,r,c=GLINT):
        self.poly([polar((x,y),r*(1 if i%2==0 else .18),i*pi/4) for i in range(8)],c)

    def halo(self,x,y,r,color):
        mask = Image.new('L', self.im.size)
        ImageDraw.Draw(mask).ellipse(xy([(x-r,y-r),(x+r,y+r)]),fill=210)
        haze = Image.new('RGBA',self.im.size,color)
        haze.putalpha(mask.filter(ImageFilter.GaussianBlur(r*S*.8)))
        self.im.alpha_composite(haze)

    def ticks(self, center, r, n, c, width=1.5, depth=3, bias=0):
        for i in range(n):
            a = tau*i/n
            self.line([polar(center,r,a),polar(center,r-depth,a+bias)],c,width)
