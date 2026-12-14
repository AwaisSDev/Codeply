import {staticFile} from 'remotion';

// Styles lifted from the Yune homepage (site-e26bd4c4.css + squircle.css), kept at site sizes.
// Cards are scaled up in the video with a transform so they stay crisp.
export const globalCss = () => `
@font-face { font-family: "Yune Sans"; src: url("${staticFile('YuneSans-Variable.woff2')}") format("woff2"); font-weight: 100 900; font-style: normal; }
:root { --bg:#fff; --blue:#108ced; --card:#f6f6f6; --ink:#171717; --ink-2:#575957; --ink-3:#676a70; --line:#eee; --ok:#1f8a4c; --wait:#a86100; --white:#fff;
  --mono: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace; --yb:#1aa3ff; }
* { box-sizing: border-box; }
body, .y { font-family: "Yune Sans", system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
.sq { --sq-r: 20px; border-radius: calc(var(--sq-r) * 1.6); corner-shape: squircle; }
.ic { width: 18px; height: 18px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.bot { display: inline-block; flex: none; object-fit: contain; }
.sheet { background: var(--white); --sq-r: 18px; padding: 14px; font-size: 14px; line-height: 1.45; color: var(--ink); position: relative; width: 380px;
  box-shadow: 0 2px 5px #151b2410, 0 10px 26px -12px #15223632, 0 30px 60px -20px rgba(0,0,0,.35); }
.sheet-h { display: flex; align-items: center; gap: 9px; margin-bottom: 10px; }
.sheet-h .bot { width: 38px; height: 38px; margin: -6px -4px; }
.sheet-h b { font-weight: 600; font-size: 14.5px; }
.sheet-h small { display: block; color: var(--ink-3); font-size: 12px; }
.row { display: flex; align-items: center; gap: 10px; padding: 9px 0; border-top: 1px solid var(--line); }
.sheet-h + .row { border-top: 0; }
.row .ic { width: 16px; height: 16px; color: var(--ok); }
.row .ic.wait { color: var(--ink-3); }
.row .av { width: 28px; height: 28px; flex: none; border-radius: 50%; display: grid; place-items: center; font-size: 12px; font-weight: 600; color: #fff; background: var(--c, #555); }
.row > div { min-width: 0; flex: 1; }
.row b { display: block; font-weight: 500; }
.row small { display: block; color: var(--ink-3); font-size: 12.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.row .new { margin-left: auto; font-size: 12px; color: var(--blue); }
.pill-st { margin-left: auto; flex: none; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 500; background: #e6f4ec; color: var(--ok); }
.pill-st.wait { background: #fbf0e0; color: var(--wait); }
.pill-st.grey { background: var(--card); color: var(--ink-2); }
.diff { font: 12.5px/1.7 var(--mono); padding: 8px 10px; --sq-r: 10px; background: #f7f7f5; margin-bottom: 8px; }
.diff .rm { color: #b3261e; } .diff .ad { color: var(--ok); }
.ok2 { display: flex; gap: 8px; margin-top: 12px; }
.ok2 span { flex: 1; text-align: center; padding: 7px 0; border-radius: 999px; font-size: 13px; box-shadow: inset 0 0 0 1px var(--line); background: #fff; }
.ok2 .y { background: var(--ink); color: #fff; box-shadow: none; }
.bub { color: var(--ink); max-width: 86%; padding: 9px 14px; --sq-r: 16px; font-size: 14px; line-height: 1.45; }
.bub.u { margin-left: auto; background: #e4ecfd; }
.bub.a { display: flex; gap: 9px; align-items: flex-start; background: var(--white); box-shadow: 0 0 0 1px var(--line); }
.bub.a .bot { width: 32px; height: 32px; margin: -5px -4px -4px; }
.ppic-tag { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; background: rgba(255,255,255,.92); font-size: 13px; color: var(--ink); }
.ppic-tag .ic { width: 14px; height: 14px; }
.ya-head .bot { width: 24px; height: 24px; margin: -4px -2px; }
.ya-pc .bot { width: 24px; height: 24px; }
.ya-big.bot { width: 64px; height: 64px; margin: -6px 0 -4px; }
.ya-ag .bot { width: 34px; height: 34px; margin: -6px -5px -6px -6px; }
.ya-with .bot { width: 24px; height: 24px; margin: -4px -1px; }
.ya-model .em { color: var(--ya-3); }
.ya-sess .em, .ya-loop .em { margin-left: auto; font-size: 10.5px; color: var(--ya-3); }
.ya-me .i { width: 24px; height: 24px; flex: none; border-radius: 50%; display: grid; place-items: center; background: #2f8f5b; color: #fff; font-weight: 600; font-size: 11px; }
.ya { height: 100%; display: flex; flex-direction: column; background: #fff; }
.ya-body { flex: 1; min-height: 0; }
`;
