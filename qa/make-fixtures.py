"""Generate SYNTHETIC QA media (abstract frames + tiny clips).
Not client content. Used only by the QA harness so pages can be inspected
without Firestore/Vimeo access."""
import math, random, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).parent / "public" / "qa-media"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1280, 720
GRADES = [  # (shadow, mid, highlight, accent)
    ((6, 12, 28), (20, 60, 140), (120, 180, 255), (255, 170, 90)),
    ((18, 8, 14), (120, 40, 40), (255, 190, 130), (80, 150, 255)),
    ((4, 20, 24), (14, 90, 100), (150, 230, 220), (255, 120, 120)),
    ((14, 10, 30), (70, 50, 150), (200, 170, 255), (255, 210, 120)),
    ((10, 14, 10), (50, 90, 50), (210, 230, 150), (120, 160, 255)),
    ((22, 14, 6), (150, 90, 30), (255, 220, 160), (60, 120, 230)),
]

def frame(i):
    rnd = random.Random(i * 97)
    sh, mid, hi, acc = GRADES[i % len(GRADES)]
    img = Image.new("RGB", (W, H), sh)
    px = img.load()
    for y in range(H):
        t = y / H
        for x in range(0, W):
            u = x / W
            k = max(0, min(1, 0.55 * (1 - t) + 0.45 * u))
            px[x, y] = tuple(int(sh[c] + (mid[c] - sh[c]) * k) for c in range(3))
    glow = Image.new("RGB", (W, H), (0, 0, 0))
    d = ImageDraw.Draw(glow)
    cx, cy = rnd.randint(300, 980), rnd.randint(180, 420)
    d.ellipse((cx - 220, cy - 220, cx + 220, cy + 220), fill=hi)
    d.ellipse((cx + 180, cy - 60, cx + 420, cy + 180), fill=acc)
    glow = glow.filter(ImageFilter.GaussianBlur(120))
    img = Image.blend(img, Image.composite(glow, img, glow.convert("L")), 0.85)
    d = ImageDraw.Draw(img)
    horizon = int(H * rnd.uniform(0.62, 0.78))
    pts = [(0, horizon)]
    for x in range(0, W + 40, 40):
        pts.append((x, horizon - rnd.randint(10, 90) * (1 + math.sin(x / 190 + i))))
    pts += [(W, H), (0, H)]
    d.polygon(pts, fill=tuple(int(c * 0.35) for c in sh))
    img = img.filter(ImageFilter.GaussianBlur(1.2))
    grain = Image.effect_noise((W, H), 18).convert("RGB")
    img = Image.blend(img, grain, 0.05)
    return img

for i in range(11):
    frame(i).save(OUT / f"frame-{i+1:02d}.jpg", quality=82, optimize=True)

def clip(n):
    out = OUT / f"clip-{n}.webm"
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i",
           f"gradients=size=640x360:rate=24:duration=6:speed=0.04:c0=0x061030:c1=0x2563eb:c2=0xffb15a:seed={n}",
           "-c:v", "libvpx-vp9", "-crf", "40", "-b:v", "0", "-deadline", "realtime", "-cpu-used", "8", "-pix_fmt", "yuv420p", "-an", str(out)]
    subprocess.run(cmd, check=True)

for n in range(1, 5):
    clip(n)
print("ok", sorted(p.name for p in OUT.iterdir()))
