"""Put the studio monitor's picture (shorts/screen.mjs frames) on the monitor in a news-desk clip.
   python3 shorts/screen.py <clip.mp4> <frames-dir> <out.mp4> x0,y0 x1,y1 x2,y2 x3,y3
Corners: the monitor's screen, top-left, top-right, bottom-right, bottom-left, in the clip's pixels (the camera is
locked off in these clips, so they are fixed). Only the screen's own navy pixels inside those corners are replaced,
so anything in front of the monitor (the presenter, the basket) stays in front. The picture keeps a little of the
screen's own tint and texture, with a soft glow, so it reads as lit. The clip's sound is kept as it is."""
import subprocess, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter

clip, frames, out = sys.argv[1:4]
quad = [tuple(map(float, p.split(','))) for p in sys.argv[4:8]]
W, H = map(int, subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height',
                                '-of', 'csv=p=0', clip], capture_output=True, text=True).stdout.strip().split(','))
SW, SH = 960, 540
rate = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', clip],
                      capture_output=True, text=True).stdout.strip()
fps = eval(rate)  # e.g. 24/1: the clip keeps its own frame rate, the picture follows the clip's clock

def coeffs(dst, src):
    # PIL's perspective transform maps output (clip) pixels back to input (screen picture) pixels
    A, b = [], []
    for (x, y), (u, v) in zip(dst, src):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; b += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(b, float)).tolist()

C = coeffs(quad, [(0, 0), (SW, 0), (SW, SH), (0, SH)])
region = Image.new('L', (W, H), 0)
cx, cy = sum(p[0] for p in quad) / 4, sum(p[1] for p in quad) / 4
grow = [(x + 3 * np.sign(x - cx), y + 3 * np.sign(y - cy)) for x, y in quad]  # reach the bezel's inner edge
ImageDraw.Draw(region).polygon(grow, fill=255)
region = np.asarray(region, np.float32) / 255

dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', clip, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', rate, '-i', '-',
                        '-i', clip, '-map', '0:v', '-map', '1:a?', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', '-c:a', 'copy',
                        '-shortest', out], stdin=subprocess.PIPE)
import glob
pics = sorted(glob.glob(f'{frames}/f*.png'))
i = 0
while True:
    raw = dec.stdout.read(W * H * 3)
    if len(raw) < W * H * 3: break
    f = np.frombuffer(raw, np.uint8).reshape(H, W, 3).astype(np.float32)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    # the screen's navy, soft-edged: anything in front of it (skin, wicker, oranges, paper) scores 0
    key = np.clip((b - r - 25) / 30, 0, 1) * np.clip((b - g - 10) / 25, 0, 1) * np.clip((110 - r) / 40, 0, 1)
    m = Image.fromarray((key * region * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    m = np.asarray(m, np.float32)[..., None] / 255
    pic = Image.open(pics[min(int(i / fps * 30), len(pics) - 1)]).convert('RGB')
    warped = pic.transform((W, H), Image.PERSPECTIVE, C, Image.BICUBIC).filter(ImageFilter.GaussianBlur(0.5))
    s = np.asarray(warped, np.float32)
    # lit look: mostly our picture, a little of the screen's own tint and texture, a faint bloom
    lum = f.mean(axis=2, keepdims=True)
    screen = s * 0.88 + f * 0.12 + (lum - lum.mean()) * 0.15
    glow = np.asarray(warped.filter(ImageFilter.GaussianBlur(6)), np.float32)
    screen = screen + 0.10 * glow
    o = f * (1 - m) + np.clip(screen, 0, 255) * m
    enc.stdin.write(o.astype(np.uint8).tobytes()); i += 1
enc.stdin.close(); enc.wait(); dec.wait()
print('screen composited', i, 'frames')
