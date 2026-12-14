"""Physically rigid green-screen composite.

The screen is modelled as a flat 16:10 rectangle seen through a pinhole camera. Every frame we fit the
visible green boundary to the projected rectangle edges and solve the 6-DOF pose (rotation + translation)
with a robust least-squares fit, starting from the previous frame's pose. Edges out of frame or hidden by
hands simply contribute no points, so they are filled in by geometry, not guessed. The app can therefore
only move in true perspective: it cannot stretch.

usage: comp4.py in.mp4 out.mp4 ui.png "x,y x,y x,y x,y" [blur] [ref=first|last] [focal|auto] [dump.npy]
"""
import sys, subprocess, cv2, numpy as np
from scipy.optimize import least_squares

src, dst, uip, cs = sys.argv[1:5]
blur = float(sys.argv[5]) if len(sys.argv) > 5 else 0
REF = sys.argv[6] if len(sys.argv) > 6 else 'first'
FOC = sys.argv[7] if len(sys.argv) > 7 else 'auto'
DUMP = sys.argv[8] if len(sys.argv) > 8 else None
REGW = float(sys.argv[9]) if len(sys.argv) > 9 else 0.35
Q0 = np.array([[float(v) for v in p.split(',')] for p in cs.split()], np.float64)
ui = cv2.imread(uip).astype(np.float32)
uh, uw = ui.shape[:2]
U = np.array([[0, 0], [uw, 0], [uw, uh], [0, uh]], np.float32)
OBJ = np.array([[0, 0, 0], [1.6, 0, 0], [1.6, 1.0, 0], [0, 1.0, 0]], np.float64)   # TL TR BR BL, 16:10

cap = cv2.VideoCapture(src)
fps = cap.get(cv2.CAP_PROP_FPS); W = int(cap.get(3)); H = int(cap.get(4))
frames = []
while True:
    ok, fr = cap.read()
    if not ok: break
    frames.append(fr)
N = len(frames)

def skin(fr):
    hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)
    hh, ss, vv = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    o = ((hh < 28) | (hh > 98)) & (ss > 48) & (vv > 40)
    o = cv2.morphologyEx(o.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    return cv2.morphologyEx(o, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))

def keymask(fr):
    hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV).astype(np.float32)
    h, s_, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    a = np.clip(1 - np.abs(h - 62) / 30, 0, 1) * np.clip((s_ - 18) / 40, 0, 1) * np.clip((v - 15) / 30, 0, 1)
    return np.clip(a * 1.6, 0, 1)

def boundary(fr, sk):
    hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)
    blob = cv2.inRange(hsv, (38, 60, 45), (88, 255, 255))
    blob = cv2.morphologyEx(blob, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    cs_, _ = cv2.findContours(blob, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    if not cs_: return np.zeros((0, 2))
    P = max(cs_, key=cv2.contourArea).reshape(-1, 2).astype(np.float64)
    keep = (P[:, 0] > 4) & (P[:, 0] < W - 5) & (P[:, 1] > 4) & (P[:, 1] < H - 5)
    near = cv2.dilate(sk, np.ones((25, 25), np.uint8))
    keep &= near[P[:, 1].astype(int).clip(0, H - 1), P[:, 0].astype(int).clip(0, W - 1)] == 0
    return P[keep][::2]

skins = [skin(f) for f in frames]
bnds = [boundary(f, s) for f, s in zip(frames, skins)]

def K_of(f): return np.array([[f, 0, W / 2], [0, f, H / 2], [0, 0, 1]], np.float64)

def project(p, f):
    pts, _ = cv2.projectPoints(OBJ, p[:3], p[3:6], K_of(f), None)
    return pts.reshape(-1, 2)

def assign(Q, P, thr):
    sel = []
    for i in range(4):
        a, b = Q[i], Q[(i + 1) % 4]
        d = b - a; L = np.hypot(*d); n = np.array([-d[1], d[0]]) / max(L, 1e-6)
        t = ((P - a) @ d) / max(L * L, 1e-6)
        dist = np.abs((P - a) @ n)
        sel.append(P[(dist < thr) & (t > -0.03) & (t < 1.03)])
    return sel

def solve(p0, P, f, prev, thr_list=(45, 22, 12), reg=None):
    p = p0.copy(); edges = 0
    for thr in thr_list:
        Q = project(p, f)
        sel = assign(Q, P, thr)
        edges = sum(len(s) > 40 for s in sel)
        if sum(len(s) for s in sel) < 60: return p0, 0
        # strong temporal prior when an edge is missing (the pose is then under-constrained)
        rg = reg if reg is not None else (0.03 if edges >= 4 else REGW)
        def res(x):
            Qx = project(x, f); r = []
            for i in range(4):
                if len(sel[i]) < 15: continue
                a, b = Qx[i], Qx[(i + 1) % 4]
                d = b - a; n = np.array([-d[1], d[0]]) / max(np.hypot(*d), 1e-6)
                r.append((sel[i] - a) @ n)
            r.append(rg * np.concatenate([(x[:3] - prev[:3]) * 2000, (x[3:] - prev[3:]) * 300]))
            return np.concatenate(r)
        p = least_squares(res, p, loss='huber', f_scale=2.0, max_nfev=200).x
    return p, edges

def init_pose(Q, f):
    ok, r, t = cv2.solvePnP(OBJ, Q.astype(np.float64), K_of(f), None, flags=cv2.SOLVEPNP_IPPE)
    return np.concatenate([r.ravel(), t.ravel()])

order = list(range(N)) if REF == 'first' else list(range(N - 1, -1, -1))
r0 = order[0]

# focal length: pick the value that best explains the reference frame's visible edges
if FOC == 'auto':
    best = None
    for f in np.linspace(1100, 4200, 32):
        p = init_pose(Q0, f)
        p, e = solve(p, bnds[r0], f, p)
        Q = project(p, f); sel = assign(Q, bnds[r0], 6)
        score = sum(len(s) for s in sel) - 0.0
        if best is None or score > best[0]: best = (score, f)
    FOCAL = best[1]
else:
    FOCAL = float(FOC)
print('focal', round(FOCAL), flush=True)

poses = [None] * N
p = init_pose(Q0, FOCAL)
p, _ = solve(p, bnds[r0], FOCAL, p)
poses[r0] = p
for k in range(1, N):
    i = order[k]
    prev = poses[order[k - 1]]
    pi, e = solve(prev, bnds[i], FOCAL, prev)
    poses[i] = pi
QA = np.array([project(p, FOCAL) for p in poses])

# light temporal smoothing of the (already rigid) corner paths
sig = max(1.2, fps / 12.0)
kk = np.arange(-int(3 * sig), int(3 * sig) + 1); g = np.exp(-kk ** 2 / (2 * sig ** 2)); g /= g.sum()
pad = len(kk) // 2
QP = np.concatenate([QA[:1].repeat(pad, 0), QA, QA[-1:].repeat(pad, 0)], 0)
QS = np.stack([np.tensordot(g, QP[i:i + len(kk)], axes=(0, 0)) for i in range(N)])
if DUMP: np.save(DUMP, QS)
c = QS.mean(1, keepdims=True); d = QS - c; nd = np.linalg.norm(d, axis=2, keepdims=True)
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
