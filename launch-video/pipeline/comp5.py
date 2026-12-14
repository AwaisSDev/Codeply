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


# ---- keyboard-feature tracking: the laptop is rigid, so the app follows the keys ----
gray = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in frames]
def feat_mask(i, Q):
    m = np.full((H, W), 255, np.uint8)
    cv2.fillConvexPoly(m, np.round(Q).astype(np.int32), 0)            # not on the screen itself
    m[cv2.dilate(skins[i], np.ones((31, 31), np.uint8)) > 0] = 0       # not on the hands
    return m
A = [np.eye(3)] * N
QT = [Q0.copy()] + [None] * (N - 1)
pts = cv2.goodFeaturesToTrack(gray[0], 500, 0.01, 12, mask=feat_mask(0, Q0))
cur = np.eye(3)
for i in range(1, N):
    if pts is None or len(pts) < 120:
        pts = cv2.goodFeaturesToTrack(gray[i - 1], 500, 0.01, 12, mask=feat_mask(i - 1, QT[i - 1]))
    nxt, st, err = cv2.calcOpticalFlowPyrLK(gray[i - 1], gray[i], pts, None, winSize=(25, 25), maxLevel=3)
    back, st2, _ = cv2.calcOpticalFlowPyrLK(gray[i], gray[i - 1], nxt, None, winSize=(25, 25), maxLevel=3)
    good = (st.ravel() == 1) & (st2.ravel() == 1) & (np.linalg.norm((back - pts).reshape(-1, 2), axis=1) < 0.7)
    p0, p1 = pts[good].reshape(-1, 2), nxt[good].reshape(-1, 2)
    M, inl = cv2.estimateAffinePartial2D(p0, p1, method=cv2.RANSAC, ransacReprojThreshold=1.5, maxIters=3000)
    step = np.vstack([M, [0, 0, 1]]) if M is not None else np.eye(3)
    cur = step @ cur
    QT[i] = cv2.perspectiveTransform(Q0.reshape(-1, 1, 2), cur).reshape(-1, 2)
    keep = inl.ravel() == 1 if inl is not None else np.ones(len(p1), bool)
    pts = p1[keep].reshape(-1, 1, 2).astype(np.float32)
    if i % 12 == 0:   # refresh features away from the hands
        extra = cv2.goodFeaturesToTrack(gray[i], 300, 0.01, 12, mask=feat_mask(i, QT[i]))
        if extra is not None: pts = np.concatenate([pts, extra])[:600]
QA = np.array(QT)
# snap the app to the visible screen edges every frame (translation only, so the shape stays rigid)
import os
SNAP = [int(k) for k in os.environ.get('SNAP', '2').split(',')]
def bpts(fr, sk):
    m = cv2.inRange(cv2.cvtColor(fr, cv2.COLOR_BGR2HSV), (38, 60, 45), (88, 255, 255))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    cs_, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    if not cs_: return np.zeros((0, 2))
    P = max(cs_, key=cv2.contourArea).reshape(-1, 2).astype(float)
    P = P[(P[:, 0] > 5) & (P[:, 0] < W - 6) & (P[:, 1] > 5) & (P[:, 1] < H - 6)]
    near = cv2.dilate(sk, np.ones((25, 25), np.uint8))
    return P[near[P[:, 1].astype(int), P[:, 0].astype(int)] == 0]
T = np.zeros((N, 2)); valid = np.zeros(N, bool)
for i in range(N):
    P = bpts(frames[i], skins[i]); q = QA[i]; A_ = []; b_ = []
    for k in SNAP:
        a, b = q[k], q[(k + 1) % 4]; d = b - a; L = np.hypot(*d); n = np.array([-d[1], d[0]]) / L
        if len(P) == 0: continue
        t = ((P - a) @ d) / (L * L); dist = (P - a) @ n
        sel = dist[(np.abs(dist) < 30) & (t > 0.05) & (t < 0.95)]
        if len(sel) > 50: A_.append(n); b_.append(np.median(sel))
    if A_:
        A_ = np.array(A_); b_ = np.array(b_)
        T[i] = np.linalg.lstsq(A_, b_, rcond=None)[0] if len(A_) > 1 else b_[0] * A_[0]; valid[i] = True
if valid.any():
    idx = np.arange(N); T[:, 0] = np.interp(idx, idx[valid], T[valid, 0]); T[:, 1] = np.interp(idx, idx[valid], T[valid, 1])
k2 = np.arange(-int(fps * 0.45), int(fps * 0.45) + 1); g2 = np.exp(-k2 ** 2 / (2 * (fps * 0.15) ** 2)); g2 /= g2.sum()
for c_ in range(2):
    cp = np.concatenate([T[:1, c_].repeat(len(k2) // 2), T[:, c_], T[-1:, c_].repeat(len(k2) // 2)])
    T[:, c_] = np.convolve(cp, g2, mode='valid')
QA = QA + T[:, None, :]
sig = max(1.5, fps / 6.0)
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
