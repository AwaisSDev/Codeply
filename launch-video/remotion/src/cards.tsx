import React from 'react';
import {Img, staticFile} from 'remotion';
import {bot, Icon, I, useT, prog, clamp01, easeOut} from './ui';
// The markup and copy below are taken from the Yune homepage (index.html).
import yaRaw from './ya';

// rows reveal one after another, like the app filling in
const useRow = (at: number, i: number, gap = 0.14) => {
  const t = useT();
  const p = prog(t, at + 0.25 + i * gap, 0.45);
  return {opacity: p, transform: `translateY(${(1 - p) * 8}px)`, filter: `blur(${(1 - p) * 3}px)`} as React.CSSProperties;
};

export const Tag: React.FC<{icon: string; children: React.ReactNode}> = ({icon, children}) => (
  <span className="ppic-tag y"><Icon d={icon} />{children}</span>
);

export const InboxSheet: React.FC<{at: number}> = ({at}) => {
  const r = (i: number) => useRow(at, i);
  return (
    <div className="sheet sq y">
      <div className="sheet-h"><Img className="bot" src={bot('bluebird')} /><div><b>Inbox</b><small>42 sorted overnight</small></div></div>
      <div className="row" style={r(0)}><span className="av" style={{'--c': '#c0563b'} as React.CSSProperties}>L</span><div><b>Landlord</b><small>Boiler service on Thursday?</small></div><span className="pill-st wait">Draft ready</span></div>
      <div className="row" style={r(1)}><span className="av" style={{'--c': '#b77a1b'} as React.CSSProperties}>T</span><div><b>Flight booking</b><small>Lisbon, Friday 9:40 is confirmed</small></div><span className="pill-st grey">Filed</span></div>
      <div className="row" style={r(2)}><span className="av" style={{'--c': '#2f6bff'} as React.CSSProperties}>K</span><div><b>Kenji at Lumen</b><small>Can we move the demo to 3pm?</small></div><span className="pill-st">Moved</span></div>
    </div>
  );
};

export const CodeSheet: React.FC<{at: number}> = ({at}) => {
  const r = (i: number) => useRow(at, i, 0.22);
  return (
    <div className="sheet sq y">
      <div className="sheet-h"><Img className="bot" src={bot('peacock')} /><div><b>Frontend</b><small>src/cart.ts</small></div><span className="pill-st" style={r(4)}>Checked</span></div>
      <div className="diff sq" style={r(0)}><div className="rm">−  const total = price + tax + tax</div><div className="ad">+  const total = price + tax</div></div>
      <div className="row" style={r(1)}><Icon d={I.check} /><div>Opened checkout in a real browser</div></div>
      <div className="row" style={r(2)}><Icon d={I.check} /><div>No console errors</div></div>
      <div className="row" style={r(3)}><Icon d={I.check} /><div>24 of 24 tests pass</div></div>
    </div>
  );
};

export const ComingUp: React.FC<{at: number; gap?: number}> = ({at, gap = 0.2}) => {
  const r = (i: number) => useRow(at, i, gap);
  const b: React.CSSProperties = {width: 36, height: 36, margin: '-5px -3px'};
  return (
    <div className="sheet sq y">
      <div className="sheet-h"><Img className="bot" src={bot('yune')} /><b>Coming up</b></div>
      <div className="row" style={r(0)}><Img className="bot" src={bot('bluebird')} style={b} /><div><b>Flight to Lisbon, Friday 9:40</b><small>Spotted in your inbox</small></div></div>
      <div className="row" style={r(1)}><Img className="bot" src={bot('goldfish')} style={b} /><div><b>Rent, due on the 1st</b><small>From last month’s receipt</small></div></div>
      <div className="row" style={r(2)}><Img className="bot" src={bot('angelfish')} style={b} /><div><b>Mum’s birthday is Sunday</b><small>Peonies, not roses</small></div></div>
    </div>
  );
};

export const TripsSheet: React.FC<{at: number}> = ({at}) => {
  const t = useT();
  const r = (i: number) => useRow(at, i, 0.35);
  const done3 = t > at + 2.4;
  return (
    <div className="sheet sq y">
      <div className="sheet-h"><Img className="bot" src={bot('cockatoo')} /><div><b>Trips</b><small>In the cloud · laptop closed</small></div><span className="pill-st grey">Working</span></div>
      <div className="row" style={r(0)}><Icon d={I.check} /><div>Booked a cab for 7:15, room for two bags</div></div>
      <div className="row" style={r(1)}><Icon d={I.check} /><div>Checked you in, window seat</div></div>
      <div className="row" style={r(2)}><Icon d={done3 ? I.check : I.clock} className={done3 ? 'ic' : 'ic wait'} /><div>Finding a table for Friday, no mushrooms</div></div>
    </div>
  );
};

// "Yune wants to book" with the tap on "Book it" at tapAt.
export const BookSheet: React.FC<{at: number; tapAt: number}> = ({at, tapAt}) => {
  const t = useT();
  const r = (i: number) => useRow(at, i, 0.2);
  const press = clamp01(1 - Math.abs(t - tapAt) / 0.12);
  const booked = t > tapAt + 0.12;
  const bp = prog(t, tapAt + 0.1, 0.35);
  return (
    <div className="sheet sq y">
      <div className="sheet-h"><Img className="bot" src={bot('yune')} /><div><small>{booked ? 'Booked' : 'Yune wants to book'}</small><b>Table for 2, Friday 8pm</b></div>
        {booked && <span className="pill-st" style={{opacity: bp, transform: `scale(${0.8 + 0.2 * bp})`}}>Done</span>}</div>
      <div className="row" style={r(0)}><div><b>A tasca in Alfama, Lisbon</b><small>Menu checked: nothing with mushrooms</small></div></div>
      <div className="ok2" style={r(1)}>
        <span style={{opacity: booked ? 1 - bp * 0.6 : 1}}>Not now</span>
        <span className="y" style={{transform: `scale(${1 - press * 0.06})`, background: booked ? 'var(--ok)' : 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6}}>
          {booked && <Icon d={I.check} style={{width: 14, height: 14, opacity: bp}} />}{booked ? 'Booked' : 'Book it'}</span>
      </div>
    </div>
  );
};

export const MemorySheet: React.FC<{at: number}> = ({at}) => {
  const r = (i: number) => useRow(at, i, 0.16);
  return (
    <div className="sheet sq y">
      <div className="sheet-h"><Img className="bot" src={bot('yune')} /><b>What Yune knows about you</b></div>
      <div className="row" style={r(0)}><Icon d={I.check} /><div>Window seat, every time</div></div>
      <div className="row" style={r(1)}><Icon d={I.check} /><div>Oat milk, no sugar</div></div>
      <div className="row" style={r(2)}><Icon d={I.check} /><div>Mum’s birthday is Sunday. Peonies, not roses</div></div>
      <div className="row" style={r(3)}><Icon d={I.check} /><div>Ana doesn’t eat mushrooms</div><span className="new">Just learned</span></div>
    </div>
  );
};

export const DoneSheet: React.FC<{at: number; rows: string[]; title?: string}> = ({at, rows, title = 'Yune'}) => {
  const r = (i: number) => useRow(at, i, 0.2);
  return (
    <div className="sheet sq y">
      <div className="sheet-h"><Img className="bot" src={bot('yune')} /><b>{title}</b><span className="pill-st">Done</span></div>
      {rows.map((s, i) => <div className="row" key={i} style={r(i)}><Icon d={I.check} /><div>{s}</div></div>)}
    </div>
  );
};

// Chat bubbles: user line types in, Yune answers.
export const AnaBubbles: React.FC<{at: number; replyAt: number}> = ({at, replyAt}) => {
  const t = useT();
  const msg = 'Ana’s coming Friday. She doesn’t eat mushrooms';
  const n = Math.round(clamp01((t - at) / 1.6) * msg.length);
  const rp = prog(t, replyAt, 0.5);
  return (
    <div className="y" style={{width: 400, display: 'grid', gap: 10}}>
      <div className="bub u sq" style={{minHeight: 40}}>{msg.slice(0, n)}<span style={{opacity: n < msg.length ? (Math.floor(t * 3) % 2) : 0}}>|</span></div>
      <div className="bub a sq" style={{opacity: rp, transform: `translateY(${(1 - rp) * 10}px)`, filter: `blur(${(1 - rp) * 4}px)`}}>
        <Img className="bot" src={bot('yune')} /><span>Noted. I’ll remember.</span></div>
    </div>
  );
};

// The hero app window from the homepage, rendered with the site's own app-window.css.
export const AppWindow: React.FC<{w?: number; h?: number}> = ({w = 1180, h = 740}) => {
  const html = (yaRaw as string)
    .split('BOTS/').join(staticFile('bots/'))
    .split('LOGO').join(staticFile('bots/yune.svg'));
  return (
    <div className="y" style={{width: w, height: h, background: '#fff', overflow: 'hidden'}}>
      <link rel="stylesheet" href={staticFile('css/app-window.css')} />
      <div style={{width: 1000, height: 1000 * h / w, zoom: w / 1000} as React.CSSProperties} dangerouslySetInnerHTML={{__html: html}} />
    </div>
  );
};
