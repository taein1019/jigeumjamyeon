"""위젯용 공룡 그림을 만든다(1회용). assets/dino/<mood>/ 레이어를 앱과 같은 순서로 합쳐
투명 여백을 자르고 높이 300px로 줄여 assets/widget/widget-dino-v1-<mood>.png 로 저장한다.
실행: python scripts/make-widget-dino.py
그림을 바꾸면 파일 이름의 v1을 v2로 올려 예전 복사본과 섞이지 않게 한다."""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORDER = ['under', 'tail', 'base', 'head', 'arm', 'lines', 'front']
MOODS = ['awake', 'sleepy', 'tired', 'angry']
HEIGHT = 300

os.makedirs(os.path.join(ROOT, 'assets', 'widget'), exist_ok=True)
for mood in MOODS:
    d = os.path.join(ROOT, 'assets', 'dino', mood)
    canvas = None
    for name in ORDER:
        p = os.path.join(d, name + '.png')
        if not os.path.exists(p):
            continue
        layer = Image.open(p).convert('RGBA')
        if canvas is None:
            canvas = Image.new('RGBA', layer.size, (0, 0, 0, 0))
        canvas = Image.alpha_composite(canvas, layer)
    canvas = canvas.crop(canvas.getbbox())
    w = round(canvas.width * HEIGHT / canvas.height)
    out = canvas.resize((w, HEIGHT), Image.LANCZOS)
    dest = os.path.join(ROOT, 'assets', 'widget', f'widget-dino-v1-{mood}.png')
    out.save(dest)
    print(mood, out.size, os.path.getsize(dest))
