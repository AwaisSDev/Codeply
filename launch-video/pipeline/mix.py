"""Yune film v3 mix: "Swings and Slides" (Ahjay Stelino, Mixkit free license) arranged to the cut + playful VO."""
import json, subprocess, numpy as np, soundfile as sf, librosa, warnings
warnings.filterwarnings('ignore')
SR = 48000; TOTAL = 116.7; N = int(TOTAL * SR); END_CARD = 106.2
P = json.load(open('music_pts.json'))
y, _ = librosa.load('../audio/cand2/14.mp3', sr=SR, mono=False)
if y.ndim == 1: y = np.stack([y, y])
segs = [(0.0, P['A1']), (P['B0'], P['B1']), (P['C0'], P['C0'] + 30)]   # intro+groove A | build+groove B | soft breakdown under the logo
lenAB = (P['A1'] - 0.0) + (P['B1'] - P['B0'])
F0 = END_CARD - lenAB                                                    # breakdown starts on the end-card cut
music = np.zeros((2, N)); pos = int(F0 * SR); xf = int(0.06 * SR)
for k, (a, b) in enumerate(segs):
    seg = y[:, int(a * SR):int(b * SR)].copy()
    if k > 0: seg[:, :xf] *= np.sin(np.linspace(0, np.pi / 2, xf))
    if k < len(segs) - 1: seg[:, -xf:] *= np.cos(np.linspace(0, np.pi / 2, xf))
    st = pos - (xf if k > 0 else 0); en = min(N, st + seg.shape[1])
    if st < 0: seg = seg[:, -st:]; st = 0; en = min(N, seg.shape[1])
    music[:, st:en] += seg[:, :en - st]; pos = st + seg.shape[1]
t = np.arange(N) / SR
env = np.clip((t - max(0, F0)) / 1.5, 0, 1) ** 1.5 * np.clip((TOTAL - t) / 3.0, 0, 1) ** 1.3
env *= np.where(t >= END_CARD, 10 ** (5.0 / 20), 1.0)                    # let the soft breakdown sing a little under the logo
vo = sf.read('vo_main.wav')[0]
hop = 480; fr = np.abs(vo[:N // hop * hop]).reshape(-1, hop).max(1); act = fr > 0.02
g = np.zeros(len(act)); up = 1 - np.exp(-1 / (0.12 * SR / hop)); dn = 1 - np.exp(-1 / (0.6 * SR / hop)); hold = 0
for i, v in enumerate(act):
    if v: hold = int(0.25 * SR / hop)
    tg = 1.0 if (v or hold > 0) else 0.0; hold = max(0, hold - 1)
    g[i] = (g[i - 1] + (tg - g[i - 1]) * (up if tg > g[i - 1] else dn)) if i else tg
duck = -9.0 * np.repeat(g, hop); duck = np.pad(duck, (0, N - len(duck)), mode='edge')
music *= env * 10 ** ((-3.0 + duck) / 20)
sf.write('music_bed.wav', music.T, SR)
run = lambda *a: subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
run('-i', 'vo_main.wav', '-i', 'music_bed.wav', '-filter_complex',
    '[0:a]highpass=f=70,acompressor=threshold=-22dB:ratio=2.5:attack=8:release=120:makeup=2,equalizer=f=3500:t=q:w=1:g=1.5,pan=stereo|c0=c0|c1=c0[v];'
    '[v][1:a]amix=inputs=2:normalize=0,alimiter=limit=0.9:level=disabled[mix]', '-map', '[mix]', '-ar', '48000', '-c:a', 'pcm_s16le', 'mix_pre.wav')
run('-i', 'mix_pre.wav', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', '48000', 'mix_final.wav')
m, sr = sf.read('mix_final.wav'); mono = m.mean(1)
lu = lambda a, b: 20 * np.log10(np.sqrt((mono[int(a * sr):int(b * sr)] ** 2).mean()) + 1e-9)
print('music starts at film', round(F0, 2), '| groove A at', round(F0 + 8.15, 2), '| groove B at', round(F0 + P['A1'] + (78.79 - P['B0']), 2))
for n, (a, b) in {'VO1': (3.3, 8.8), 'flood/sweep': (9, 11), 'title music': (15.6, 20.4), 'VO4': (30.5, 36.4), 'call VO6': (46.6, 50.8),
                  'Book/tap VO8': (62, 68.6), 'chess music': (78.3, 83.5), 'VO10': (83.9, 87.9), 'cinema music': (97.3, 102.8), 'end pads': (106.5, 113)}.items():
    print(f'{n:14s} {lu(a, b):6.1f} dB')
