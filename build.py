"""Build portable single-file dist/BotanicaFind.html and app icons."""
import base64
import json
import math
import os
import re
import struct
import zlib
from pathlib import Path

root = Path(__file__).resolve().parent
os.chdir(root)
out = root / "dist"
out.mkdir(exist_ok=True)


def write_png(path: Path, width: int, height: int, rgba_bytes: bytes):
    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)
        raw.extend(rgba_bytes[y * stride : (y + 1) * stride])
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png)


def generate_icon_png(path: Path, size: int):
    buf = bytearray(size * size * 4)
    s = float(size)
    for y in range(size):
        ny = (y + 0.5) / s
        for x in range(size):
            nx = (x + 0.5) / s
            # Rounded square mask
            rx = max(0.0, abs(nx - 0.5) - 0.26)
            ry = max(0.0, abs(ny - 0.5) - 0.26)
            d_box = math.hypot(rx, ry) - 0.20
            alpha = max(0.0, min(1.0, 0.5 - d_box * s * 0.8))
            if alpha <= 0.0:
                continue
            # Deep emerald gradient background
            t = (nx * 0.45 + ny * 0.55)
            r = 25 * (1 - t) + 9 * t
            g = 77 * (1 - t) + 31 * t
            b = 59 * (1 - t) + 24 * t

            # Gold border ring
            if -0.045 < d_box < 0.0:
                r, g, b = 228, 188, 108

            # Magnifying glass lens centered at (0.44, 0.43), radius 0.23
            dx, dy = nx - 0.44, ny - 0.43
            dist = math.hypot(dx, dy)
            if dist < 0.255:
                if dist > 0.205:
                    # Gold bezel
                    r, g, b = 238, 202, 122
                else:
                    # Dark jade lens interior
                    r, g, b = 13, 44, 34
                    # Stylized emerald leaf inside lens
                    lx, ly = (dx + 0.01) * 4.5, (dy - 0.01) * 4.5
                    # Rotated leaf shape
                    u = lx * 0.707 - ly * 0.707
                    v = lx * 0.707 + ly * 0.707
                    if abs(u) < 0.65 and abs(v) < 0.36 * (1.0 - (u / 0.68) ** 2):
                        r, g, b = 122, 232, 180
                        if abs(v) < 0.035:
                            r, g, b = 18, 56, 42
                    # Specular highlight dot
                    if math.hypot(nx - 0.35, ny - 0.33) < 0.038:
                        r, g, b = 247, 224, 158

            # Magnifier handle from (0.61, 0.60) to (0.80, 0.79)
            hx, hy = nx - 0.61, ny - 0.60
            proj = max(0.0, min(0.27, (hx + hy) * 0.7071))
            px = 0.61 + proj * 0.7071
            py = 0.60 + proj * 0.7071
            if math.hypot(nx - px, ny - py) < 0.045:
                r, g, b = 224, 180, 96

            idx = (y * size + x) * 4
            buf[idx] = int(max(0, min(255, r)))
            buf[idx + 1] = int(max(0, min(255, g)))
            buf[idx + 2] = int(max(0, min(255, b)))
            buf[idx + 3] = int(max(0, min(255, alpha * 255)))
    write_png(path, size, size, bytes(buf))


def build_html():
    config = json.loads((root / "config.json").read_text(encoding="utf-8-sig"))
    logo_b64 = "data:image/svg+xml;base64," + base64.b64encode((root / "web/logo.svg").read_bytes()).decode()
    html = (root / "web/index.html").read_text(encoding="utf-8")
    css = (root / "web/style.css").read_text(encoding="utf-8")
    html = html.replace("logo.svg", logo_b64)
    html = re.sub(r'<link rel="stylesheet" href="style\.css"\s*/?>', lambda _: f"<style>\n{css}\n</style>", html)
    html = re.sub(r'<script defer src="(?:audio|scenes|engine|app)\.js"></script>\s*', "", html)

    bundle = [
        f"window.__BOTANICA_CONFIG__ = {json.dumps(config, ensure_ascii=False).replace('<', '\\u003c')};",
        (root / "web/audio.js").read_text(encoding="utf-8"),
        (root / "web/scenes.js").read_text(encoding="utf-8"),
        (root / "web/engine.js").read_text(encoding="utf-8"),
        (root / "web/app.js").read_text(encoding="utf-8"),
    ]
    script_tag = "<script>\n" + "\n;\n".join(bundle) + "\n</script>"
    html = html.replace("</body>", script_tag + "\n</body>")
    target = out / "BotanicaFind.html"
    target.write_text(html, encoding="utf-8")
    print(f"Built {target.relative_to(root)} ({target.stat().st_size:,} bytes)")


if __name__ == "__main__":
    build_html()
    generate_icon_png(root / "macos/Icon.png", 512)
    generate_icon_png(root / "windows/icon.png", 256)
    print("Generated macos/Icon.png and windows/icon.png")
