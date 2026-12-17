"""Independent PNG inventory and integrity checks, plus a review sheet."""
from pathlib import Path
from hashlib import sha256
from PIL import Image, ImageDraw, ImageFont
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SPRITES = ROOT/'public/assets/sprites'
SIZES = {
    'velvet_tile': (512,512), 'hoop_clasp': (256,96), 'shuttle': 128, 'brass_pin': 64,
    'burr_beetle': 128, 'shear_moth': 160, 'spool_weaver': 160,
    'thimble_warden': 160, 'thimble_warden_cracked': 160, 'spool_sentinel': 160,
    'boss_blade_left': 256, 'boss_blade_right': 256, 'boss_pivot': 256,
    **{'relic_'+i:128 for i in ('double_stitch','gilded_barbs','resonant_loom','silk_magnet',
                                'quicksilver_bobbin','crimson_velvet','brocade_nova',
                                'koto_harmonics','sovereign_thread')},
    **{'stamp_'+i:320 for i in ('lotus','ginkgo','chrysanthemum','peony')},
    'crest': (520,268), 'garden': (1280,720),
}


def check(name, size):
    with Image.open(SPRITES/(name+'.png')) as im:
        assert im.format=='PNG' and im.size==size, (name,im.format,im.size,size)
        assert im.mode==('RGB' if name=='velvet_tile' else 'RGBA'), name
        img = im.convert('RGBA')
    data = np.asarray(img).astype(float)
    alpha = data[:,:,3] > 128
    rgb = data[:,:,:3][alpha]
    assert len(rgb)>0 and np.isfinite(rgb).all(), name
    value = rgb @ [.2126,.7152,.0722]
    if name=='velvet_tile':
        assert 2 < value.std() < 12 and 14 < value.mean() < 36, name
        assert rgb[:,2].mean() > 1.7*rgb[:,0].mean(), name
        for axis in [0,1]:
            seam = np.abs(data.take(0,axis)-data.take(-1,axis)).mean()
            assert seam < 1.5*np.abs(np.diff(data,axis=axis)).mean(), (name,axis,seam)
    else:
        assert .06 < alpha.mean() < .88 and data[:,:,3].max()==255, name
        assert np.percentile(value,99)-np.percentile(value,1)>80, name
        assert np.ptp(rgb,axis=1).mean()>25 and value.std()>23, name
        if name.startswith('relic_'):
            # Catch duplicates even when the outer bezel or grain changes.
            assert alpha[32:96,32:96].mean()>.95, name
    return img


def main():
    files = {p.stem for p in SPRITES.glob('*.png')}
    assert files==set(SIZES), ('Unexpected/missing sprites',files.symmetric_difference(SIZES))
    sheet = Image.new('RGB',(1280,7*228+60),'#0b1123')
    draw = ImageDraw.Draw(sheet)
    title = ImageFont.truetype('georgia.ttf',22)
    label = ImageFont.truetype('arial.ttf',15)
    draw.text((24,18),'G I L D E D   L O O M     /     Atelier   I',fill='#ffdf92',font=title)
    hashes = set()
    for i,(name,s) in enumerate(SIZES.items()):
        size = (s,s) if isinstance(s,int) else s
        img = check(name,size)
        digest = sha256(img.tobytes()).digest()
        assert digest not in hashes, ('Duplicate sprite',name)
        hashes.add(digest)
        img.thumbnail((290,184),Image.Resampling.LANCZOS)
        x,y = (i%4)*320+160,(i//4)*228+155
        draw.rounded_rectangle((x-154,y-94,x+154,y+124),8,fill='#15213a',outline='#38313a')
        sheet.paste(img,(x-img.width//2,y-img.height//2),img)
        draw.text((x,y+105),name.replace('_',' '),font=label,anchor='mm',fill='#ffe5ad')
    target = ROOT/'qa/screenshots/m1_sprites_contact.png'
    target.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(target)
    print(f'PASS | {len(SIZES)} unique sprites | size, alpha, luminance, chroma, seams | {target.name}')


if __name__=='__main__':
    main()
