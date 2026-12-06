# Bangun ../index.html dari template.html + app.js + app.css + data/ (jalankan: python3 build.py, butuh Pillow)
import json, base64, os
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data') + '/'
imgs = {k: 'data:image/webp;base64,' + base64.b64encode(open(D + f'{k}.webp', 'rb').read()).decode()
        for k in ['hd', 'hb', 'pd', 'pb', 'bd', 'bb']}
meta = json.load(open(D + 'meta.json'))
here = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(here, 'template.html')).read()
js = open(os.path.join(here, 'app.js')).read().replace('__IMGS__', json.dumps(imgs)).replace('__META__', json.dumps(meta))
t = t.replace('/*__APPCSS__*/', open(os.path.join(here, 'app.css')).read()).replace('/*__APPJS__*/', js)
for i in range(1, 7):
    im = Image.open(D + f'h{i}s.jpg')
    t = t.replace(f'<img src="__H{i}__"', f'<img width="{im.width}" height="{im.height}" src="__H{i}__"')
    t = t.replace(f'__H{i}__', 'data:image/jpeg;base64,' + base64.b64encode(open(D + f'h{i}s.jpg', 'rb').read()).decode())
open(os.path.join(here, '..', 'index.html'), 'w').write(t)
print('index.html', len(t) // 1024, 'KB')
