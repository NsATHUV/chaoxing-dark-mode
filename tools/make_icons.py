"""生成学习通深色模式扩展图标（紫罗兰渐变 + 月牙）。"""
from PIL import Image, ImageDraw
import numpy as np
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "icons"
OUT.mkdir(parents=True, exist_ok=True)
S = 2048

# 对角渐变
y, x = np.mgrid[0:S, 0:S]
t = (x / S * 0.55 + y / S * 0.45)
c1 = np.array([109, 93, 252], dtype=float)   # #6D5DFC
c2 = np.array([48, 50, 126], dtype=float)    # #30327E
rgb = (c1[None, None, :] * (1 - t[..., None]) + c2[None, None, :] * t[..., None]).astype(np.uint8)
grad = Image.fromarray(rgb, "RGB").convert("RGBA")

# 圆角方形遮罩
mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, S - 1, S - 1), radius=int(S * 0.235), fill=255)
icon = Image.new("RGBA", (S, S), (0, 0, 0, 0))
icon.paste(grad, (0, 0), mask)

# 内描边
stroke = Image.new("RGBA", (S, S), (0, 0, 0, 0))
ImageDraw.Draw(stroke).rounded_rectangle(
    (int(S * 0.018), int(S * 0.018), S - int(S * 0.018), S - int(S * 0.018)),
    radius=int(S * 0.22), outline=(255, 255, 255, 38), width=int(S * 0.012)
)
icon = Image.alpha_composite(icon, stroke)

# 月牙：白色圆减去偏移圆
crescent = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(crescent)
d.ellipse((int(S * 0.20), int(S * 0.17), int(S * 0.76), int(S * 0.73)), fill=(255, 255, 255, 255))
d.ellipse((int(S * 0.43), int(S * 0.06), int(S * 0.91), int(S * 0.54)), fill=(0, 0, 0, 0))
icon = Image.alpha_composite(icon, crescent)

# 右上角小星芒
def star(cx, cy, r, color=(255, 255, 255, 235)):
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    dd = ImageDraw.Draw(layer)
    pts = []
    for i in range(8):
        ang = i * np.pi / 4
        rr = r if i % 2 == 0 else r * 0.28
        pts.append((cx + rr * np.cos(ang), cy + rr * np.sin(ang)))
    dd.polygon(pts, fill=color)
    return layer

icon = Image.alpha_composite(icon, star(S * 0.79, S * 0.20, S * 0.085))
icon = Image.alpha_composite(icon, star(S * 0.88, S * 0.36, S * 0.038, (255, 255, 255, 190)))

base = icon.resize((1024, 1024), Image.LANCZOS)
for size in (16, 32, 48, 128, 256, 512):
    base.resize((size, size), Image.LANCZOS).save(OUT / f"icon{size}.png")
base.save(OUT / "icon1024.png")
# 生成 SVG 包装，方便预览
print("icons:", ", ".join(p.name for p in sorted(OUT.glob("*.png"))))
