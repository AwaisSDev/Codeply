# Yune launch video: interpolate graded 24fps shots to 60fps with RIFE v4.26 on GPU.
import os, sys, glob, subprocess, time, shutil
import numpy as np, torch, torch.nn.functional as F, cv2

IN = None
for root, dirs, files in os.walk('/kaggle/input'):
    if 'flownet.pkl' in files and root.endswith('train_log'):
        IN = os.path.dirname(os.path.dirname(root)); break
print('input root', IN, flush=True)
RIFE = os.path.join(IN, 'rife')
work = '/kaggle/working/rife'; shutil.copytree(RIFE, work, dirs_exist_ok=True)
sys.path.insert(0, work); os.chdir(work)
from train_log.RIFE_HDv3 import Model
torch.backends.cudnn.benchmark = True
dev = torch.device('cuda')
model = Model(); model.load_model('train_log', -1); model.eval(); model.device()
print('model loaded, gpu:', torch.cuda.get_device_name(0), flush=True)

OUT = '/kaggle/working/out60'; os.makedirs(OUT, exist_ok=True)
SRC_FPS, DST_FPS = 24.0, 60.0
has_ffmpeg = shutil.which('ffmpeg') is not None
print('ffmpeg:', has_ffmpeg, flush=True)

def to_t(fr):
    t = torch.from_numpy(fr).to(dev, non_blocking=True).permute(2, 0, 1).unsqueeze(0).float() / 255.0
    return t

@torch.no_grad()
def interp(a, b, ts):
    h, w = a.shape[2], a.shape[3]
    ph, pw = ((h - 1) // 128 + 1) * 128, ((w - 1) // 128 + 1) * 128
    pad = (0, pw - w, 0, ph - h)
    a2, b2 = F.pad(a, pad), F.pad(b, pad)
    with torch.autocast('cuda', dtype=torch.float16):
        out = model.inference(a2, b2, ts, 1.0)
    return out[:, :, :h, :w].float()

def to_np(t):
    return (t[0].clamp(0, 1).permute(1, 2, 0) * 255.0 + 0.5).byte().cpu().numpy()

files = sorted(glob.glob(os.path.join(IN, 'shots', '*.mp4')))
print(len(files), 'shots', flush=True)
for f in files:
    name = os.path.basename(f)
    t0 = time.time()
    cap = cv2.VideoCapture(f)
    frames = []
    while True:
        ok, fr = cap.read()
        if not ok: break
        frames.append(fr)
    n_src = len(frames)
    H, W = frames[0].shape[:2]
    n_dst = int(round((n_src - 1) * DST_FPS / SRC_FPS)) + 1
    dst = os.path.join(OUT, name)
    if has_ffmpeg:
        enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '60', '-i', '-',
                                '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-g', '30', '-pix_fmt', 'yuv420p', dst], stdin=subprocess.PIPE)
        write = lambda img: enc.stdin.write(img.tobytes())
    else:
        vw = cv2.VideoWriter(dst, cv2.VideoWriter_fourcc(*'mp4v'), 60, (W, H)); write = vw.write
    cache = {}
    def T(i):
        if i not in cache:
            if len(cache) > 6: cache.pop(min(cache))
            cache[i] = to_t(frames[i])
        return cache[i]
    for k in range(n_dst):
        pos = k * SRC_FPS / DST_FPS
        i0 = int(np.floor(pos + 1e-6)); frac = pos - i0
        if i0 >= n_src - 1: write(frames[-1]); continue
        if frac < 1e-3: write(frames[i0]); continue
        if frac > 1 - 1e-3: write(frames[i0 + 1]); continue
        write(to_np(interp(T(i0), T(i0 + 1), float(frac))))
    if has_ffmpeg:
        enc.stdin.close(); enc.wait()
    else:
        vw.release()
    print(f'{name}: {n_src} -> {n_dst} frames in {time.time() - t0:.1f}s', flush=True)
print('ALL DONE', flush=True)
