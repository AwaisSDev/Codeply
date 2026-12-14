"""Composite the homepage app window into a green-screen laptop shot, with clean edges.

Each frame: predict the screen quad from the previous one (ECC on the green mask), then snap every
edge that is visible in this frame to a straight line fitted to the green boundary. Edges that are out
of frame or hidden by hands keep the prediction. The UI is warped into the quad, the alpha is the quad
itself (anti-aliased) minus occluders (skin / denim), so edges are always straight and sharp.

usage: comp2.py in.mp4 out.mp4 ui.png "x,y x,y x,y x,y" [blur]
corners = where the UI's TL,TR,BR,BL sit on frame 0 (rough is fine for visible edges).
"""
import sys, subprocess, cv2, numpy as np

src, dst, uip, cs = sys.argv[1:5]
blur = float(sys.argv[5]) if len(sys.argv) > 5 else 0
REV = len(sys.argv) > 6 and sys.argv[6] == 'rev'
Q = np.array([[float(v) for v in p.split(',')] for p in cs.split()], np.float64)
ui = cv2.imread(uip).astype(np.float32)
uh, uw = ui.shape[:2]
U = np.array([[0, 0], [uw, 0], [uw, uh], [0, uh]], np.float32)

cap = cv2.VideoCapture(src)
fps = cap.get(cv2.CAP_PROP_FPS); W = int(cap.get(3)); H = int(cap.get(4))
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(fps), '-i', '-',
                        '-c:v', 'libx264', '-crf', '15', '-preset', 'medium', '-g', str(int(round(fps))), '-pix_fmt', 'yuv420p', dst], stdin=subprocess.PIPE)
SC = 0.25
S = np.diag([SC, SC, 1.0]); Si = np.linalg.inv(S)
crit = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 50, 1e-5)

def keymask(fr):
    hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV).astype(np.float32)
    h, s_, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    a = np.clip(1 - np.abs(h - 62) / 30, 0, 1) * np.clip((s_ - 18) / 40, 0, 1) * np.clip((v - 15) / 30, 0, 1)
    return np.clip(a * 1.6, 0, 1)

def occluders(fr):
    hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)
    hh, ss, vv = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    o = ((hh < 28) | (hh > 98)) & (ss > 48) & (vv > 40)
    o = cv2.morphologyEx(o.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    o = cv2.morphologyEx(o, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    return o

def line_of(p, q):
    # homogeneous line through two points
    return np.cross([p[0], p[1], 1.0], [q[0], q[1], 1.0])

def inter(l1, l2):
    x = np.cross(l1, l2)
    return x[:2] / x[2] if abs(x[2]) > 1e-9 else None

frames = []
while True:
    ok, fr = cap.read()
    if not ok: break
    frames.append(fr)
order = list(range(len(frames)))[::-1] if REV else list(range(len(frames)))
outs = [None] * len(frames); quads = [None] * len(frames); occs = [None] * len(frames); alphas = [None] * len(frames)
prev_small = None; n = 0
for idx in order:
    fr = frames[idx]
    a = keymask(fr)
    small = cv2.GaussianBlur(cv2.resize(a, None, fx=SC, fy=SC), (0, 0), 2).astype(np.float32)
    # 1) predict from previous frame
    if prev_small is not None:
        try:
            _, w = cv2.findTransformECC(prev_small, small, np.eye(3, dtype=np.float32), cv2.MOTION_HOMOGRAPHY, crit, None, 5)
            Hf = Si @ w.astype(np.float64) @ S
            Qp = cv2.perspectiveTransform(Q.reshape(-1, 1, 2), Hf).reshape(-1, 2)
            if np.abs(Qp - Q).max() < 120: Q = Qp
        except cv2.error:
            pass
    prev_small = small
    # 2) refine visible edges with line fits on the green boundary
    occ = occluders(fr)
    occ_near = cv2.dilate(occ, np.ones((21, 21), np.uint8))
    hsv_ = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)
    blob = cv2.inRange(hsv_, (38, 70, 50), (88, 255, 255)) // 255  # strict: bright screen green only
    blob = cv2.morphologyEx(blob, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    cs_, _ = cv2.findContours(blob, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    if cs_:
        P = max(cs_, key=cv2.contourArea).reshape(-1, 2).astype(np.float64)
        keep = (P[:, 0] > 4) & (P[:, 0] < W - 5) & (P[:, 1] > 4) & (P[:, 1] < H - 5)
        keep &= occ_near[P[:, 1].astype(int).clip(0, H - 1), P[:, 0].astype(int).clip(0, W - 1)] == 0
        P = P[keep]
        lines = []
        for i in range(4):
            p, q = Q[i], Q[(i + 1) % 4]
            l = line_of(p, q); nrm = np.hypot(l[0], l[1]); l = l / nrm
            if len(P):
                d = np.abs(P @ l[:2] + l[2])
                # only points that project inside the segment (with margin)
                t = ((P - p) @ (q - p)) / max(1e-6, np.dot(q - p, q - p))
                sel = P[(d < 28) & (t > -0.05) & (t < 1.05)]
            else:
                sel = np.zeros((0, 2))
            if len(sel) > 60:
                vx, vy, x0, y0 = cv2.fitLine(sel.astype(np.float32), cv2.DIST_HUBER, 0, 0.01, 0.01).ravel()
                l2 = line_of((x0, y0), (x0 + vx, y0 + vy)); l2 = l2 / np.hypot(l2[0], l2[1])
                lines.append(l2)
            else:
                lines.append(l)
        Qn = []
        for i in range(4):
            x = inter(lines[(i - 1) % 4], lines[i])
            Qn.append(x if x is not None else Q[i])
        Qn = np.array(Qn)
        if np.abs(Qn - Q).max() < 90:
            Q = 0.8 * Qn + 0.2 * Q
    quads[idx] = Q.copy(); occs[idx] = occ; alphas[idx] = a
    n += 1

# temporal smoothing of the corner paths: kills jitter so the app sits locked on the screen
QA = np.array(quads)                      # (N,4,2)
sig = max(1.5, fps / 8.0)
k = np.arange(-int(3 * sig), int(3 * sig) + 1); g = np.exp(-k**2 / (2 * sig**2)); g /= g.sum()
pad = len(k) // 2
QP = np.concatenate([QA[:1].repeat(pad, 0), QA, QA[-1:].repeat(pad, 0)], 0)
QS = np.stack([np.tensordot(g, QP[i:i + len(k)], axes=(0, 0)) for i in range(len(QA))])
# grow the quad ~3px outward so the app tucks under the bezel (no plate strip at the edges)
c = QS.mean(1, keepdims=True); d = QS - c; nd = np.linalg.norm(d, axis=2, keepdims=True)
QS = c + d * (1 + 3.0 / np.maximum(nd, 1))
for idx in range(len(frames)):
    fr = frames[idx]; Q = QS[idx]; occ = occs[idx]; a = alphas[idx]
    # 3) render
    M = cv2.getPerspectiveTransform(U, Q.astype(np.float32))
    wu = cv2.warpPerspective(ui, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0))
    if blur > 0: wu = cv2.GaussianBlur(wu, (0, 0), blur)
    f = fr.astype(np.float32)
    # keep the glass: faint reflections from the plate ride on top of the UI
    luma = cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY).astype(np.float32)
    refl = (luma - cv2.GaussianBlur(luma, (0, 0), 18))[..., None] * 0.18
    wu = wu * 0.9 + refl
    # despill the plate (green fringe on hands and bezel)
    mx = np.maximum(f[..., 2], f[..., 0]); f[..., 1] = np.minimum(f[..., 1], mx + 4)
    # alpha: anti-aliased quad (supersampled) minus occluders
    SS = 4
    qm = np.zeros((H, W), np.uint8)
    cv2.fillConvexPoly(qm, np.round(Q * SS).astype(np.int32), 255, lineType=cv2.LINE_AA, shift=2)
    am = qm.astype(np.float32) / 255
    hand = cv2.GaussianBlur(occ.astype(np.float32), (0, 0), 1.6)
    # inside the quad, a pixel that is clearly green is screen even if the occluder test fired
    hand = hand * (1 - np.clip(a * 1.5, 0, 1))
    am = (am * (1 - hand))[..., None]
    if blur > 0: am = cv2.GaussianBlur(am, (0, 0), blur * 0.6)[..., None] if am.ndim == 2 else cv2.GaussianBlur(am[..., 0], (0, 0), blur * 0.6)[..., None]
    out = wu * am + f * (1 - am)
    outs[idx] = np.clip(out, 0, 255).astype(np.uint8)
for o in outs: enc.stdin.write(o.tobytes())
enc.stdin.close(); enc.wait()
print(dst, n, 'frames')
