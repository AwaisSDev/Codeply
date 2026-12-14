import React from 'react';
import {AbsoluteFill, Sequence, OffthreadVideo, staticFile, Img, interpolate, random, useVideoConfig, getInputProps} from 'remotion';
import {globalCss} from './styles';
import {Trail, ghostOutline, Pt} from './Trail';
import {useT, prog, clamp01, Float, Notif, AppIcon, Avatar, Ghost, Captions, Finish, Mist, bot, easeOut, easeInOut, useSpring} from './ui';
import {InboxSheet, CodeSheet, ComingUp, TripsSheet, BookSheet, AnaBubbles} from './cards';
import {SHOTS, COMPED} from './edl';


// ---------- footage ----------
const NOVIDEO = !!(getInputProps() as any).novideo;
const DIR = (getInputProps() as any).shotdir || 'shots';
const Shots: React.FC = () => { const {fps} = useVideoConfig(); const sec = (x: number) => Math.round(x * fps); return NOVIDEO ? <AbsoluteFill style={{background: 'linear-gradient(#3a4250,#20252c)'}} /> : (
  <>
    {SHOTS.map(s => (
      <Sequence key={s.id} from={sec(s.at)} durationInFrames={sec(s.dur)} layout="none">
        <AbsoluteFill><OffthreadVideo src={staticFile(`${DIR}/${s.id}${COMPED.includes(s.id) ? 'c' : ''}.mp4`)} muted /></AbsoluteFill>
      </Sequence>
    ))}
  </>
);};

// ---------- Beat 1: the noise (notifications flood in, the trail clears them) ----------
const CHAOS: {x: number; y: number; z: number; title: string; sub?: string; body: string; icon: string; time: string}[] = [
  {x: 1180, y: 150, z: 1.25, title: 'Kenji at Lumen', body: 'Can we move the demo to 3pm?', icon: 'slack', time: '9m ago'},
  {x: 240, y: 230, z: 0.85, title: 'Landlord', body: 'Boiler service on Thursday?', icon: 'gmail', time: '2h ago'},
  {x: 640, y: 120, z: 0.6, title: 'Flight booking', body: 'Lisbon, Friday 9:40. Check in now', icon: 'gmail', time: '1h ago'},
  {x: 1420, y: 520, z: 0.7, title: 'Priya', body: 'Are we still on for 8:00?', icon: 'slack', time: 'now'},
  {x: 90, y: 600, z: 1.35, title: 'Rent reminder', body: 'Rent is due on the 1st', icon: 'cal', time: 'today'},
  {x: 760, y: 410, z: 0.55, title: 'GitHub', body: 'CI failed on launch-site · cart.ts', icon: 'github', time: '3m ago'},
  {x: 1000, y: 760, z: 1.0, title: 'Mum', body: 'Don’t forget Sunday! 💐', icon: 'msg', time: 'yesterday'},
  {x: 420, y: 470, z: 0.7, title: 'Calendar', body: 'Dinner with Ana, Friday 8pm', icon: 'cal', time: 'Fri'},
  {x: 1520, y: 300, z: 0.5, title: 'Vercel', body: 'Preview deployment ready', icon: 'vercel', time: '12m ago'},
  {x: 1280, y: 860, z: 0.62, title: 'Kenji at Lumen', body: 'Sending the deck now', icon: 'slack', time: '4m ago'},
  {x: 120, y: 90, z: 0.5, title: 'Inbox', body: '41 more messages', icon: 'gmail', time: ''},
  {x: 560, y: 800, z: 0.8, title: 'Ana', body: 'Friday still good? 🙂', icon: 'msg', time: 'now'},
  {x: 1640, y: 680, z: 1.4, title: 'Bank', body: 'Card payment pending review', icon: 'msg', time: '20m ago'},
  {x: 900, y: 240, z: 0.45, title: 'Design review', body: 'Moved to 10:30', icon: 'cal', time: '1h ago'},
  {x: 300, y: 860, z: 0.5, title: 'Airline', body: 'Choose your seat', icon: 'gmail', time: '5h ago'},
  {x: 1160, y: 420, z: 0.4, title: 'Team standup', body: 'Starting in 5 minutes', icon: 'cal', time: 'now'},
  {x: 1700, y: 120, z: 0.9, title: 'Priya', body: 'Can you review my PR?', icon: 'github', time: '30m ago'},
  {x: 30, y: 380, z: 0.55, title: 'Dentist', body: 'Confirm your appointment', icon: 'msg', time: '2d ago'},
  {x: 820, y: 620, z: 0.42, title: 'Kenji at Lumen', body: '?', icon: 'slack', time: 'now'},
  {x: 1460, y: 960, z: 1.1, title: 'Groceries', body: 'Your order is running late', icon: 'msg', time: 'now'},
];
const iconFor = (k: string) => {
  if (k === 'cal') return <div style={{width: 46, height: 46, background: '#fff', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 600, color: '#e5484d', lineHeight: 1.05, textAlign: 'center'}}>FRI<br /><span style={{fontSize: 19, color: '#111'}}>12</span></div>;
  if (k === 'msg') return <Avatar c="#34c759" l="✉" />;
  return <AppIcon src={staticFile(`${k}.webp`)} />;
};
const SWEEP_A = 11.35, SWEEP_D = 1.9;
const sweepPts: Pt[] = [[-120, 140], [260, 120], [520, 330], [480, 620], [760, 780], [1120, 640], [1380, 380], [1640, 300], [1880, 520], [2080, 700]];
const Chaos: React.FC = () => {
  const t = useT();
  return (
    <AbsoluteFill>
      {CHAOS.map((c, i) => {
        const at = 6.9 + Math.pow(i / CHAOS.length, 0.8) * 3.6;
        const out = SWEEP_A + ((c.x + 200 * c.z) / 2000) * SWEEP_D * 0.95;
        const blur = c.z > 1.05 ? (c.z - 1) * 16 : c.z < 0.5 ? (0.5 - c.z) * 6 : 0;
        return (
          <React.Fragment key={i}>
            <Float at={at} out={out} x={c.x} y={c.y} scale={c.z} z={Math.round(c.z * 10)} drift={[(c.z - 0.7) * -9, -2 * c.z]} origin="top left">
              <div style={{filter: `blur(${blur}px)`, opacity: c.z < 0.5 ? 0.85 : 1}}>
                <Notif icon={iconFor(c.icon)} title={c.title} body={c.body} time={c.time} w={520} />
              </div>
            </Float>
            <Mist x={c.x + 260 * c.z} y={c.y + 50 * c.z} at={out} size={360 * c.z + 120} seed={i} />
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

// Yune's own ping, grown out of the trail loop.
const bannerLoop: Pt[] = [[1980, 760], [1500, 820], [1000, 700], [640, 640], [420, 520], [470, 400], [640, 420], [600, 520], [380, 560]];
const YuneBanner: React.FC<{at: number; out: number; x: number; y: number; title?: string; body: string; time?: string; scale?: number}> = ({at, out, x, y, title = 'Yune', body, time = 'now', scale = 1.55}) => {
  const t = useT();
  const s = useSpring(at, {damping: 20, stiffness: 110, mass: 1});
  if (t < at || t > out + 0.7) return null;
  const o = prog(t, out, 0.55);
  const w = 120 + (560 - 120) * s, h = 60 + (100 - 60) * clamp01(s * 1.2);
  const content = prog(t, at + 0.35, 0.4);
  return (
    <div style={{position: 'absolute', left: x, top: y - o * 24, transform: `scale(${scale})`, transformOrigin: 'left center', opacity: 1 - o, filter: `blur(${o * 18}px)`}}>
      <div className="y sq" style={{'--sq-r': '22px', width: w, height: h, overflow: 'hidden', background: `rgba(242,243,246,${0.35 + 0.53 * clamp01(s)})`, backdropFilter: 'blur(24px) saturate(1.4)',
        boxShadow: `0 0 0 1.5px rgba(26,163,255,${(1 - content) * 0.9}), 0 18px 40px -16px rgba(0,0,0,.45)`} as React.CSSProperties}>
        <div style={{opacity: content, filter: `blur(${(1 - content) * 6}px)`, display: 'flex', gap: 14, padding: '15px 18px', width: 560}}>
          <div style={{width: 46, height: 46, borderRadius: 12, background: '#fff', display: 'grid', placeItems: 'center', flex: 'none'}}><Ghost size={40} /></div>
          <div style={{flex: 1}}>
            <div style={{display: 'flex'}}><b style={{fontWeight: 600, fontSize: 17, color: '#151515'}}>{title}</b><span style={{marginLeft: 'auto', fontSize: 14, color: '#7a7d84'}}>{time}</span></div>
            <div style={{fontSize: 16, color: '#2b2d31', lineHeight: 1.35}}>{body}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------- letter-by-letter write-on (letters arrive tinted blue and settle to white) ----------
const Write: React.FC<{text: string; at: number; per?: number; size: number; weight?: number; x: number; y: number; out?: number; color?: string; anchor?: 'left' | 'center'; tracking?: string}> = ({text, at, per = 0.07, size, weight = 600, x, y, out = 999, color = '#fff', anchor = 'left', tracking = '-0.03em'}) => {
  const t = useT();
  if (t < at - 0.1 || t > out + 0.8) return null;
  const o = prog(t, out, 0.6);
  return (
    <div className="y" style={{position: 'absolute', left: x, top: y, transform: anchor === 'center' ? 'translateX(-50%)' : undefined, whiteSpace: 'pre', fontSize: size, fontWeight: weight, letterSpacing: tracking, lineHeight: 1,
      opacity: 1 - o, filter: `blur(${o * 20}px)`, textShadow: '0 2px 18px rgba(0,0,0,.35)'}}>
      {[...text].map((ch, i) => {
        const p = prog(t, at + i * per, 0.38);
        const c = prog(t, at + i * per + 0.12, 0.5);
        return (
          <span key={i} style={{display: 'inline-block', opacity: p, transform: `translateY(${(1 - p) * size * 0.12}px)`, filter: `blur(${(1 - p) * 6}px)`,
            color: c >= 1 ? color : `color-mix(in srgb, #63c1ff ${(1 - c) * 100}%, ${color})`}}>{ch}</span>
        );
      })}
    </div>
  );
};

// ---------- Beat 2: title ----------
const TitleCard: React.FC = () => {
  const t = useT();
  const gx = 1150, gy = 520, gs = 190;
  const fill = prog(t, 17.45, 0.45);
  const out = prog(t, 20.3, 0.6);
  return (
    <AbsoluteFill>
      <Trail pts={ghostOutline(gx, gy, gs)} start={16.35} end={17.55} hold holdUntil={17.9} fadeOut={0.5} width={7} />
      <Trail pts={[[gx - 120, gy + 140], [gx + 40, gy + 120], [gx + 300, gy + 150], [gx + 520, gy + 100], [gx + 700, gy + 140], [gx + 760, gy + 60]]} start={17.4} end={18.7} tail={0.5} width={6} />
      <div style={{position: 'absolute', left: gx - gs / 2, top: gy - gs / 2, opacity: fill * (1 - out), filter: `blur(${(1 - fill) * 10 + out * 20}px)`, transform: `scale(${0.96 + 0.04 * fill})`}}>
        <Ghost size={gs} mood={t > 18.9 && t < 19.4 ? 'happy' : 'n'} style={{filter: 'drop-shadow(0 8px 30px rgba(26,163,255,.55))'}} />
      </div>
      <Write text="Yune" at={17.75} per={0.11} size={210} x={gx + 125} y={gy - 112} out={20.3} />
    </AbsoluteFill>
  );
};

// ---------- Beat 3: "Morning, Sam!" glyph, then the brief ----------
const Morning: React.FC = () => {
  const t = useT();
  if (t < 21 || t > 24.6) return null;
  const cx = 600, cy = 470;
  const rise = prog(t, 21.55, 0.8);
  const out = prog(t, 24.1, 0.35);
  return (
    <AbsoluteFill>
      <Trail pts={[[cx - 150, cy + 40], [cx - 40, cy + 34], [cx + 60, cy + 44], [cx + 150, cy + 36]]} start={21.15} end={21.6} hold holdUntil={24.0} fadeOut={0.3} width={5} />
      <div style={{position: 'absolute', left: cx - 60, top: cy - 120 + 40, width: 120, height: 162, overflow: 'hidden', opacity: 1 - out}}>
        <div style={{transform: `translateY(${(1 - rise) * 120}px)`}}><Ghost size={120} mood="happy" style={{filter: 'drop-shadow(0 6px 22px rgba(26,163,255,.6))'}} /></div>
      </div>
      <Write text="Morning, Sam!" at={22.1} per={0.045} size={44} weight={520} x={cx} y={cy + 72} anchor="center" out={24.0} tracking="-0.01em" />
    </AbsoluteFill>
  );
};

const Brief: React.FC = () => {
  const t = useT();
  const at = 24.75;
  const s = useSpring(at, {damping: 22, stiffness: 90, mass: 1});
  if (t < 24.5 || t > 31) return null;
  const out = prog(t, 30.0, 0.5);
  const h = 40 + 380 * clamp01(s);   // fits the content: no empty space at the bottom
  const line = (i: number) => {
    const p = prog(t, at + 0.45 + i * 0.22, 0.5);
    return {opacity: p, transform: `translateY(${(1 - p) * 10}px)`, filter: `blur(${(1 - p) * 4}px)`} as React.CSSProperties;
  };
  const chip = (n: string, label: string) => (
    <span style={{display: 'inline-flex', alignItems: 'center', gap: 5, marginLeft: 10}}><Img src={bot(n)} style={{width: 26, height: 26}} />{label}</span>
  );
  return (
    <div style={{position: 'absolute', left: 250, top: 130 - out * 30, opacity: 1 - out, filter: `blur(${out * 22}px)`}}>
      <div className="y sq" style={{'--sq-r': '26px', width: 580, height: h, overflow: 'hidden', padding: '30px 34px 0', background: 'rgba(244,245,247,.88)', backdropFilter: 'blur(26px) saturate(1.3)',
        color: '#1a1a1a', fontSize: 24, lineHeight: 1.45, boxShadow: '0 30px 70px -30px rgba(0,0,0,.6)'} as React.CSSProperties}>
        <p style={{margin: '0 0 14px', ...line(0)}}>Morning. Your flight leaves at 9:40, so I sorted a few things while you slept.</p>
        <div style={{color: '#8a8a8a', fontSize: 21, margin: '0 0 12px', display: 'flex', alignItems: 'center', ...line(1)}}>3 messages with {chip('cockatoo', 'Trips')}{chip('bluebird', 'Inbox')}</div>
        <ul style={{margin: '0 0 14px', paddingLeft: 26}}>
          <li style={{marginBottom: 8, ...line(2)}}><b style={{fontWeight: 600}}>Trips:</b> Cab booked for 7:15 with room for two bags, and you’re checked in. Window seat, like always.</li>
          <li style={line(3)}><b style={{fontWeight: 600}}>Inbox:</b> Moved your 8:00 call to Friday and told Priya why.</li>
        </ul>
        <p style={{margin: 0, ...line(4)}}>Nothing needs you yet. Have a good flight.</p>
      </div>
      <div style={{position: 'absolute', left: 290 - 42, top: -104, zIndex: 3, opacity: clamp01(s * 1.5), transform: `scale(${0.85 + 0.15 * clamp01(s)})`, width: 84, height: 84, borderRadius: '50%', background: 'rgba(242,243,246,.9)', display: 'grid', placeItems: 'center',
        boxShadow: '0 10px 30px -10px rgba(0,0,0,.5)', backdropFilter: 'blur(20px)'}}><Ghost size={66} /></div>
    </div>
  );
};

// ---------- "Listening…" (the ghost with its voice line, like the reference's listening glyph) ----------
const Listening: React.FC<{at: number; out: number; x: number; y: number}> = ({at, out, x, y}) => {
  const t = useT();
  const s = useSpring(at);
  if (t < at || t > out + 0.6) return null;
  const o = prog(t, out, 0.5);
  const amp = 10 + 8 * Math.sin(t * 7.3) * Math.sin(t * 3.1);
  const wave = (dir: number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40, xx = dir * (60 + u * 110), env = Math.sin(Math.PI * u);
      pts.push(`${xx.toFixed(1)},${(Math.sin(u * 14 - t * 9 * dir) * amp * env).toFixed(1)}`);
    }
    return pts.join(' ');
  };
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: clamp01(s * 1.3) * (1 - o), filter: `blur(${(1 - clamp01(s)) * 8 + o * 16}px)`}}>
      <svg width={420} height={120} viewBox="-210 -60 420 120" style={{position: 'absolute', left: -210, top: -60, overflow: 'visible'}}>
        <filter id="lg"><feGaussianBlur stdDeviation="3" /></filter>
        {[1, -1].map(d => <g key={d}><polyline points={wave(d)} fill="none" stroke="#1aa3ff" strokeWidth={9} strokeLinecap="round" filter="url(#lg)" opacity={0.8} /><polyline points={wave(d)} fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" /></g>)}
      </svg>
      <div style={{position: 'absolute', left: -50, top: -58 + Math.sin(t * 4) * 3}}><Ghost size={100} style={{filter: 'drop-shadow(0 6px 22px rgba(26,163,255,.6))'}} /></div>
      <div className="y" style={{position: 'absolute', left: -120, width: 240, top: 58, textAlign: 'center', color: '#fff', fontSize: 34, fontWeight: 520, textShadow: '0 2px 14px rgba(0,0,0,.5)'}}>
        Listening{'.'.repeat(1 + (Math.floor(t * 3) % 3))}
      </div>
    </div>
  );
};

// ---------- End ----------
const EndCard: React.FC = () => {
  const t = useT();
  const gx = 960, gy = 520, gs = 200;
  const fill = prog(t, 121.25, 0.5);
  const slide = prog(t, 121.9, 0.9, easeInOut);
  const word = prog(t, 122.25, 0.6);
  const sub = prog(t, 122.9, 0.7);
  const fadeAll = prog(t, 125.0, 1.0);
  const ghostX = gx - slide * 230;
  return (
    <AbsoluteFill style={{opacity: 1 - fadeAll}}>
      <Trail pts={[[200, 640], [420, 560], [700, 600], [980, 540], [1240, 590], [1500, 520], [1760, 560]]} start={115.9} end={118.4} tail={0.45} width={6} />
      <Write text="Your day, handled." at={116.25} per={0.075} size={92} weight={560} x={960} y={490} anchor="center" out={119.6} />
      <Trail pts={ghostOutline(gx, gy, gs)} start={120.0} end={121.35} hold holdUntil={121.6} fadeOut={0.5} width={7} />
      <div style={{position: 'absolute', left: ghostX - gs / 2, top: gy - gs / 2, opacity: fill, transform: `scale(${(0.95 + 0.05 * fill) * (1 - slide * 0.3)})`, filter: `blur(${(1 - fill) * 10}px)`}}>
        <Ghost size={gs} style={{filter: 'drop-shadow(0 10px 36px rgba(26,163,255,.55))'}} />
      </div>
      <div className="y" style={{position: 'absolute', left: gx - 105, top: gy - 72, fontSize: 150, fontWeight: 620, letterSpacing: '-0.04em', color: '#fff', lineHeight: 1,
        opacity: word, filter: `blur(${(1 - word) * 12}px)`, transform: `translateX(${(1 - word) * 30}px)`}}>Yune</div>
      <div className="y" style={{position: 'absolute', left: 0, right: 0, top: gy + 130, textAlign: 'center', color: 'rgba(255,255,255,.86)', fontSize: 30, fontWeight: 450, opacity: sub, transform: `translateY(${(1 - sub) * 10}px)`}}>
        Your AI companion for email, planning and code.
      </div>
      <div className="y" style={{position: 'absolute', left: 0, right: 0, top: gy + 186, textAlign: 'center', color: 'rgba(255,255,255,.6)', fontSize: 24, fontWeight: 450, opacity: prog(t, 123.4, 0.7)}}>
        Free to start · codeply.app
      </div>
    </AbsoluteFill>
  );
};

const CAPTIONS: [number, number, string][] = [
  [4.32, 10.39, "I used to start every morning buried in notifications… and this low hum of dread."],
  [10.89, 14.9, "Now… with Yune, my mornings actually feel like mine again."],
  [20.67, 23.59, "I get a morning brief, so I wake up knowing what needs me…"],
  [23.67, 25.46, "…and what’s already handled."],
  [30.16, 31.68, "I’m a freelance designer."],
  [31.76, 37.55, "So on any given day, I’m juggling clients, deadlines… and, you know, a life."],
  [37.84, 41.06, "What I love is that Yune already knows what I care about."],
  [41.14, 46.25, "I can hand it something big… or just think out loud, and it figures out the rest."],
  [46.88, 49.54, "“Move my three o’clock to Thursday and tell Kenji why."],
  [49.62, 52.87, "Oh, and find us a table for Friday. Ana doesn’t eat mushrooms.”"],
  [53.16, 58.15, "It notices things before I do. A flight, a bill… my mom’s birthday."],
  [63.28, 65.05, "And it never just goes ahead."],
  [65.2, 68.6, "Anything that books, sends or pays… waits for me."],
  [68.68, 70.35, "One tap, and it’s done."],
  [71.32, 76.61, "Having someone keep things moving in the background… it takes so much weight off."],
  [83.72, 86.02, "It means I actually get to show up…"],
  [86.1, 87.42, "…for the work I love,"],
  [87.5, 89.95, "and for the people I love."],
  [104.46, 106.81, "And tomorrow? Already sorted."],
];

const ChaosGate: React.FC = () => { const t = useT(); return t > 6.4 && t < 16 ? <Chaos /> : null; };

export const Main: React.FC = () => {
  const t = useT();
  const {fps} = useVideoConfig();
  const fadeIn = 1 - prog(t, 0, 1.2);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <style>{globalCss()}</style>
      <Shots />
      {/* Beat 1 */}
      {/* opening beats were authored on the first cut; shifted 0.5s earlier for the new edit */}
      <Sequence from={-Math.round(0.5 * fps)} layout="none">
        <ChaosGate />
        <Trail pts={sweepPts} start={SWEEP_A} end={SWEEP_A + SWEEP_D} tail={0.42} width={11} />
        <Trail pts={bannerLoop} start={13.3} end={14.5} tail={0.5} width={9} />
        <YuneBanner at={14.25} out={15.85} x={300} y={500} body="Morning. I sorted a few things while you slept." />
        <TitleCard />
        <Morning />
        <Brief />
      </Sequence>
      <Float at={39.4} out={46.1} x={1180} y={300} scale={1.9} origin="top left"><AnaBubbles at={39.5} replyAt={41.7} /></Float>
      <Trail pts={[[930, 700], [990, 560], [1100, 470], [1230, 470], [1380, 520]]} start={40.95} end={41.7} tail={0.6} width={6} />
      {/* Work */}
      <Float at={35.4} out={38.7} x={1170} y={190} scale={1.9} origin="top left"><CodeSheet at={35.4} /></Float>
      <Listening at={46.7} out={52.7} x={430} y={420} />
      <Float at={54.6} out={58.0} x={1210} y={200} scale={1.85} origin="top left"><ComingUp at={55.05} gap={1.0} /></Float>
      <Float at={58.5} out={61.0} x={1150} y={140} scale={1.8} origin="top left"><InboxSheet at={58.5} /></Float>
      {/* Tonight */}
      <Float at={61.6} out={65.4} x={150} y={130} scale={1.8} origin="top left"><TripsSheet at={61.6} /></Float>
      <Trail pts={[[1980, 300], [1600, 260], [1350, 420], [1500, 600], [1640, 640]]} start={67.9} end={68.85} tail={0.55} width={7} />
      <Float at={65.9} out={70.8} x={1150} y={250} scale={2.0} origin="top left"><BookSheet at={65.9} tapAt={69.0} /></Float>
      <Trail pts={[[-100, 420], [400, 330], [900, 380], [1300, 300], [1700, 340], [2050, 260]]} start={76.2} end={79.3} tail={0.4} width={7} />
      {/* Evening + night */}
      <YuneBanner at={80.9} out={84.2} x={120} y={150} scale={1.35} body="You’re all set for 8. Enjoy tonight." />
      <YuneBanner at={104.4} out={107.4} x={1010} y={150} scale={1.35} title="Trips" body="Cab booked for 11:40. Nothing else needs you." />
      {/* End */}
      <Sequence from={-Math.round(7.8 * fps)} layout="none"><EndCard /></Sequence>
      <Captions lines={CAPTIONS} />
      <Finish />
      <AbsoluteFill style={{background: '#000', opacity: fadeIn, zIndex: 95}} />
    </AbsoluteFill>
  );
};
