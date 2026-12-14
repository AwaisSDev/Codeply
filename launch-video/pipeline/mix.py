"""Yune launch film: music bed (Mixkit "Miles Away", Eugenio Mininni) + VO mix.
usage: mix.py [base_db] [duck_db] [memo_gain_db]
"""
import sys, subprocess, numpy as np, soundfile as sf, librosa, warnings
warnings.filterwarnings('ignore')
BASE = float(sys.argv[1]) if len(sys.argv) > 1 else -6.5
DUCK = float(sys.argv[2]) if len(sys.argv) > 2 else -7.5
MEMO = float(sys.argv[3]) if len(sys.argv) > 3 else 4.0
SR = 48000; TOTAL = 118.2; N = int(TOTAL * SR)

y, _ = librosa.load('cand/569.mp3', sr=SR, mono=False)
if y.ndim == 1: y = np.stack([y, y])
A0, A1, B0 = 0.684, 107.926, 124.06           # groove phrase lands on the title cut; bar-aligned jump into the breakdown
segA = y[:, int(A0 * SR):int(A1 * SR)]
segB = y[:, int(B0 * SR):int(B0 * SR) + (N - segA.shape[1]) + int(0.3 * SR)]
xf = int(0.09 * SR)
music = np.zeros((2, N + int(0.3 * SR)))
music[:, :segA.shape[1]] += segA
music[:, segA.shape[1] - xf:segA.shape[1]] *= np.cos(np.linspace(0, np.pi / 2, xf))
tb = segB.copy(); tb[:, :xf] *= np.sin(np.linspace(0, np.pi / 2, xf))
o = segA.shape[1] - xf
music[:, o:o + tb.shape[1]] += tb[:, :music.shape[1] - o]
music = music[:, :N]
t = np.arange(N) / SR
env = np.clip(t / 1.8, 0, 1) ** 1.5 * np.clip((TOTAL - t) / 3.2, 0, 1) ** 1.3

vo = sf.read('vo_main.wav')[0] + sf.read('vo_memo_dry.wav')[0]
hop = 480; fr = np.abs(vo[:N // hop * hop]).reshape(-1, hop).max(1)
act = fr > 0.02
g = np.zeros(len(act)); up = 1 - np.exp(-1 / (0.12 * SR / hop)); dn = 1 - np.exp(-1 / (0.7 * SR / hop)); hold = 0
for i, v in enumerate(act):
    if v: hold = int(0.25 * SR / hop)
    tgt = 1.0 if (v or hold > 0) else 0.0; hold = max(0, hold - 1)
    g[i] = (g[i - 1] + (tgt - g[i - 1]) * (up if tgt > g[i - 1] else dn)) if i else tgt
duck = DUCK * np.repeat(g, hop); duck = np.pad(duck, (0, N - len(duck)), mode='edge')
music *= env * 10 ** ((BASE + duck) / 20)
sf.write('music_bed.wav', music.T, SR)

run = lambda *a: subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
run('-i', 'vo_memo_dry.wav', '-af', f'highpass=f=330,lowpass=f=3300,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,equalizer=f=1800:t=q:w=1.2:g=4,volume={MEMO}dB', '-ar', '48000', 'vo_memo.wav')
run('-i', 'vo_main.wav', '-i', 'vo_memo.wav', '-i', 'music_bed.wav', '-filter_complex',
    '[0:a]highpass=f=70,acompressor=threshold=-22dB:ratio=2.5:attack=8:release=120:makeup=2,equalizer=f=3500:t=q:w=1:g=1.5[v];'
    '[v][1:a]amix=inputs=2:normalize=0[vo];[vo]pan=stereo|c0=c0|c1=c0[vos];'
    '[vos][2:a]amix=inputs=2:normalize=0,alimiter=limit=0.9:level=disabled[mix]',
    '-map', '[mix]', '-ar', '48000', '-c:a', 'pcm_s16le', 'mix_pre.wav')
run('-i', 'mix_pre.wav', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', '48000', 'mix_final.wav')

m, sr = sf.read('mix_final.wav'); mono = m.mean(1)
lu = lambda a, b: 20 * np.log10(np.sqrt((mono[int(a * sr):int(b * sr)] ** 2).mean()) + 1e-9)
for name, (a, b) in {'dawn+VO1': (1, 6.5), 'chaos': (7, 10.8), 'VO2': (11, 14.5), 'title music': (16, 20.5), 'VO4': (30.5, 37),
                     'memo': (46.5, 52), 'chess music': (77, 82.5), 'VO10': (83, 88.5), 'cinema music': (96, 101.5), 'VO11': (101.6, 103.9),
                     'end pads': (105.5, 111)}.items():
    print(f'{name:14s} {lu(a, b):6.1f} dB')
