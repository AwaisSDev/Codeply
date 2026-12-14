"""Render a green-screen composite from precomputed (un-grown) screen quads.
usage: render_q.py in.mp4 quads.npy out.mp4 ui.png [blur] [smooth_sec]"""
import sys, subprocess, cv2, numpy as np
src, qf, dst, uip = sys.argv[1:5]
blur = float(sys.argv[5]) if len(sys.argv) > 5 else 0
SM = float(sys.argv[6]) if len(sys.argv) > 6 else 0
ui = cv2.imread(uip).astype(np.float32); uh, uw = ui.shape[:2]
U = np.array([[0, 0], [uw, 0], [uw, uh], [0, uh]], np.float32)
cap = cv2.VideoCapture(src); fps = cap.get(cv2.CAP_PROP_FPS); W = int(cap.get(3)); H = int(cap.get(4))
frames = []
while True:
    ok, fr = cap.read()
    if not ok: break
    frames.append(fr)
N = len(frames)
def skin(fr):
    hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV); hh, ss, vv = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    o = ((hh < 28) | (hh > 98)) & (ss > 48) & (vv > 40)
    o = cv2.morphologyEx(o.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    return cv2.morphologyEx(o, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
def keymask(fr):
    hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV).astype(np.float32); h, s_, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    a = np.clip(1 - np.abs(h - 62) / 30, 0, 1) * np.clip((s_ - 18) / 40, 0, 1) * np.clip((v - 15) / 30, 0, 1)
    return np.clip(a * 1.6, 0, 1)
skins = [skin(f) for f in frames]
QA = np.load(qf)
if SM > 0:
    sig = fps * SM; kk = np.arange(-int(3 * sig), int(3 * sig) + 1); g = np.exp(-kk ** 2 / (2 * sig ** 2)); g /= g.sum(); pad = len(kk) // 2
    QP = np.concatenate([QA[:1].repeat(pad, 0), QA, QA[-1:].repeat(pad, 0)], 0)
    QA = np.stack([np.tensordot(g, QP[i:i + len(kk)], axes=(0, 0)) for i in range(N)])
np.save(qf.replace('.npy', '_sm.npy'), QA)
c = QA.mean(1, keepdims=True); d = QA - c; nd = np.linalg.norm(d, axis=2, keepdims=True)
QS = c + d * (1 + 3.0 / np.maximum(nd, 1))
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(fps), '-i', '-',
                        '-c:v', 'libx264', '-crf', '15', '-preset', 'medium', '-g', str(int(round(fps))), '-pix_fmt', 'yuv420p', dst], stdin=subprocess.PIPE)
for i in range(N):
    fr = frames[i]; q = QS[i]
    M = cv2.getPerspectiveTransform(U, q.astype(np.float32))
    wu = cv2.warpPerspective(ui, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT)
    if blur > 0: wu = cv2.GaussianBlur(wu, (0, 0), blur)
    f = fr.astype(np.float32)
    luma = cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY).astype(np.float32)
    wu = wu * 0.9 + (luma - cv2.GaussianBlur(luma, (0, 0), 18))[..., None] * 0.15
    mx = np.maximum(f[..., 2], f[..., 0]); f[..., 1] = np.minimum(f[..., 1], mx + 4)
    qm = np.zeros((H, W), np.uint8)
    cv2.fillConvexPoly(qm, np.round(q * 4).astype(np.int32), 255, lineType=cv2.LINE_AA, shift=2)
    am = qm.astype(np.float32) / 255
    a = keymask(fr)
    hand = cv2.GaussianBlur(skins[i].astype(np.float32), (0, 0), 1.6) * (1 - np.clip(a * 1.5, 0, 1))
    am = am * (1 - hand)
    if blur > 0: am = cv2.GaussianBlur(am, (0, 0), blur * 0.6)
    out = wu * am[..., None] + f * (1 - am[..., None])
    enc.stdin.write(np.clip(out, 0, 255).astype(np.uint8).tobytes())
enc.stdin.close(); enc.wait()
print(dst, N, 'frames')
