import json,subprocess,os,sys,concurrent.futures as cf
edl=json.load(open('edl.json'))
G={
 'std':  "eq=contrast=1.05:saturation=0.86:gamma=0.97,colorbalance=rs=-0.02:bs=0.03:rh=0.02:bh=-0.02",
 'dawn': "eq=contrast=1.06:saturation=0.85:gamma=0.92,colorbalance=rs=-0.03:bs=0.05",
 'gold': "eq=contrast=1.04:saturation=0.9:gamma=0.95",
 'night':"eq=contrast=1.04:saturation=0.88:gamma=1.0,colorbalance=rs=-0.01:bs=0.02",
 'cine': "eq=contrast=1.04:saturation=0.82:gamma=1.0,colorbalance=bs=0.01",
 'end':  "eq=contrast=1.08:saturation=0.75:gamma=0.78:brightness=-0.04,colorbalance=rs=-0.04:bs=0.06",
}
SRC='/tmp/claude-0/s/574519444484/scratchpad/footage'
def run(e):
    name,src,i,d,g=e; out=f'public/shots/{name}.mp4'
    if os.path.exists(out): return name,'skip'
    vf=f"{G[g]},minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,format=yuv420p"
    r=subprocess.run(['ffmpeg','-v','error','-y','-ss',str(i),'-t',str(d+0.2),'-i',f'{SRC}/{src}.mp4','-an','-vf',vf,'-c:v','libx264','-crf','14','-preset','medium','-g','30',out+'.tmp.mp4'])
    os.rename(out+'.tmp.mp4',out); return name,r.returncode
# longest first
edl.sort(key=lambda e:-e[3])
with cf.ThreadPoolExecutor(4) as ex:
    for n,rc in ex.map(run,edl): print(n,rc,flush=True)
