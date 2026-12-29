// AUTO-GENERATED from dashboard/index.html by tools_embed_dashboard.py - do not edit by hand
#pragma once
#include <pgmspace.h>
const char DASHBOARD_HTML[] PROGMEM = R"rawliteral(<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>AirGuard AI Dashboard</title>
<style>
:root{
  --bg:#0c1015;--panel:#141a22;--panel2:#1a222c;--line:#263140;--text:#e6edf3;--muted:#8b98a8;
  --ok:#2fbf71;--warn:#f2a900;--danger:#ff4d4f;--fault:#a77bff;--info:#3fa7ff;--teal:#25c2b0;
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
header{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 16px;border-bottom:1px solid var(--line);background:#0f141b;position:sticky;top:0;z-index:5}
.logo{display:flex;align-items:center;gap:10px;font-weight:700;font-size:17px;letter-spacing:.3px}
.logo svg{width:28px;height:28px}
.logo small{display:block;font-weight:400;font-size:11px;color:var(--muted);letter-spacing:0}
.pills{display:flex;gap:8px;flex-wrap:wrap;margin-left:auto}
.pill{background:var(--panel2);border:1px solid var(--line);border-radius:999px;padding:4px 10px;font-size:12px;color:var(--muted);white-space:nowrap}
.pill b{color:var(--text);font-weight:600}
.dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;vertical-align:middle;background:var(--muted)}
button{background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:8px;padding:6px 12px;font:inherit;cursor:pointer}
button:hover{border-color:var(--info)}
main{max-width:1280px;margin:0 auto;padding:16px;display:grid;gap:16px}
.banner{display:grid;grid-template-columns:200px 1fr;gap:16px;align-items:center;background:var(--panel);border:1px solid var(--line);border-left:6px solid var(--muted);border-radius:12px;padding:14px 18px}
.banner h1{margin:0;font-size:26px;letter-spacing:.5px}
.banner p{margin:4px 0 0;color:var(--muted)}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.chip{font-size:12px;padding:3px 9px;border-radius:6px;background:var(--panel2);border:1px solid var(--line)}
.chip.d{border-color:var(--danger);color:#ffb3b4}.chip.w{border-color:var(--warn);color:#ffd88a}.chip.f{border-color:var(--fault);color:#d3bdff}
.gauge{position:relative;width:200px;height:118px}
.gauge svg{width:200px;height:118px}
.gauge .v{position:absolute;left:0;right:0;top:52px;text-align:center;font-size:30px;font-weight:700}
.gauge .l{position:absolute;left:0;right:0;top:90px;text-align:center;font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:1px}
.cards{display:grid;grid-template-columns:repeat(6,1fr);gap:12px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px 14px;position:relative;overflow:hidden}
.card .k{font-size:12px;color:var(--muted);display:flex;justify-content:space-between;gap:6px;white-space:nowrap}.card .k>span:first-child{overflow:hidden;text-overflow:ellipsis}
.card .val{font-size:28px;font-weight:700;margin-top:4px;font-variant-numeric:tabular-nums}
.card .u{font-size:13px;color:var(--muted);font-weight:400;margin-left:4px}
.card .sub{font-size:11px;color:var(--muted);margin-top:2px}
.bar{height:6px;border-radius:3px;background:var(--panel2);margin-top:10px;position:relative;overflow:hidden}
.bar i{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:var(--ok);transition:width .6s}
.bar .wm{position:absolute;top:-2px;bottom:-2px;width:2px;background:var(--warn)}
.z{font-size:11px;padding:1px 6px;border-radius:4px;background:var(--panel2);flex:none}
.z.hot{background:rgba(255,77,79,.18);color:#ffb3b4}
.grid2{display:grid;grid-template-columns:1.6fr 1fr;gap:16px}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px 16px}
.panel h2{margin:0 0 10px;font-size:14px;text-transform:uppercase;letter-spacing:1px;color:var(--muted);display:flex;justify-content:space-between;align-items:center}
canvas{width:100%;height:220px;display:block}
.legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--muted);margin-top:6px}
.legend span::before{content:"";display:inline-block;width:12px;height:3px;border-radius:2px;margin-right:5px;vertical-align:middle;background:var(--c)}
.insight{border-left:3px solid var(--info);background:var(--panel2);border-radius:6px;padding:8px 10px;margin-bottom:8px}
.insight.d{border-color:var(--danger)}.insight.w{border-color:var(--warn)}.insight.f{border-color:var(--fault)}.insight.ok{border-color:var(--ok)}
.insight b{display:block;font-size:13px}
.insight span{font-size:12px;color:var(--muted)}
table{width:100%;border-collapse:collapse;font-size:12px}
th,td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--line)}
th{color:var(--muted);font-weight:500}
.health{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.hs{background:var(--panel2);border-radius:8px;padding:8px 10px;font-size:12px}
.hs b{display:block;font-size:13px}
.fc{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}
.fc div{background:var(--panel2);border-radius:8px;padding:8px 10px;font-size:12px;color:var(--muted)}
.fc div b{display:block;color:var(--text);font-size:15px}
footer{color:var(--muted);font-size:11px;text-align:center;padding:4px 0 18px}
.blink{animation:bl 1s steps(2) infinite}@keyframes bl{50%{opacity:.35}}
@media (max-width:1050px){.cards{grid-template-columns:repeat(3,1fr)}.grid2{grid-template-columns:1fr}}
@media (max-width:600px){.cards{grid-template-columns:repeat(2,1fr)}.banner{grid-template-columns:1fr;justify-items:center;text-align:center}.chips{justify-content:center}.health,.fc{grid-template-columns:1fr 1fr}.pills{margin-left:0}}
</style>
</head>
<body>
<header>
  <div class="logo">
    <svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="14" stroke="#25c2b0" stroke-width="2.5"/><path d="M7 19c3-6 6 2 9-4s6 2 9-3" stroke="#3fa7ff" stroke-width="2.5" stroke-linecap="round"/></svg>
    <div>AirGuard AI<small>Industrial air quality &amp; machine health &middot; LoRa SX1278</small></div>
  </div>
  <div class="pills">
    <span class="pill"><span class="dot" id="linkDot"></span>Link <b id="link">--</b></span>
    <span class="pill">Node <b id="node">--</b></span>
    <span class="pill">RSSI <b id="rssi">--</b></span>
    <span class="pill">SNR <b id="snr">--</b></span>
    <span class="pill">Loss <b id="loss">--</b></span>
    <span class="pill">Updated <b id="upd">--</b></span>
    <button id="muteBtn">Mute alarm</button>
  </div>
</header>

<main>
  <section class="banner" id="banner">
    <div class="gauge">
      <svg viewBox="0 0 200 118"><path d="M20 105 A80 80 0 0 1 180 105" stroke="#263140" stroke-width="16" fill="none" stroke-linecap="round"/>
      <path id="garc" d="M20 105 A80 80 0 0 1 180 105" stroke="#2fbf71" stroke-width="16" fill="none" stroke-linecap="round" stroke-dasharray="0 252"/></svg>
      <div class="v" id="risk">--</div><div class="l">AI risk score</div>
    </div>
    <div>
      <h1 id="statusText">CONNECTING&hellip;</h1>
      <p id="statusSub">Waiting for the first LoRa packet from the TX node.</p>
      <div class="chips" id="chips"></div>
    </div>
  </section>

  <section class="cards">
    <div class="card" id="c-mq135"><div class="k"><span>MQ-135 &middot; Air quality</span> <span class="z" id="z-mq135">z --</span></div><div class="val"><span id="v-mq135">--</span><span class="u">ppm</span></div><div class="sub">CO&#8322; / NH&#8323; / smoke / VOC</div><div class="bar"><i id="b-mq135"></i><span class="wm" id="w-mq135"></span></div></div>
    <div class="card" id="c-mq2"><div class="k"><span>MQ-2 &middot; Combustible gas</span> <span class="z" id="z-mq2">z --</span></div><div class="val"><span id="v-mq2">--</span><span class="u">ppm</span></div><div class="sub">LPG / methane / H&#8322; / smoke</div><div class="bar"><i id="b-mq2"></i><span class="wm" id="w-mq2"></span></div></div>
    <div class="card" id="c-mq3"><div class="k"><span>MQ-3 &middot; Solvent vapour</span> <span class="z" id="z-mq3">z --</span></div><div class="val"><span id="v-mq3">--</span><span class="u">mg/L</span></div><div class="sub">Alcohol / solvent vapour</div><div class="bar"><i id="b-mq3"></i><span class="wm" id="w-mq3"></span></div></div>
    <div class="card" id="c-vib"><div class="k"><span>SW-420 &middot; Vibration</span> <span class="z" id="z-vib">z --</span></div><div class="val"><span id="v-vib">--</span><span class="u">pulses/s</span></div><div class="sub">Machine vibration index</div><div class="bar"><i id="b-vib"></i><span class="wm" id="w-vib"></span></div></div>
    <div class="card" id="c-t"><div class="k">DHT11 &middot; Temperature</div><div class="val"><span id="v-t">--</span><span class="u">&deg;C</span></div><div class="sub">Heat stress / overheating</div><div class="bar"><i id="b-t"></i><span class="wm" id="w-t"></span></div></div>
    <div class="card" id="c-h"><div class="k">DHT11 &middot; Humidity</div><div class="val"><span id="v-h">--</span><span class="u">%RH</span></div><div class="sub">Safe band 20&ndash;85 %</div><div class="bar"><i id="b-h"></i><span class="wm" id="w-h"></span></div></div>
  </section>

  <section class="grid2">
    <div class="panel">
      <h2>Gas trends &amp; AI forecast <span style="font-size:11px;text-transform:none;letter-spacing:0">% of danger limit &middot; dashed = 5-min forecast</span></h2>
      <canvas id="chGas"></canvas>
      <div class="legend"><span style="--c:#3fa7ff">MQ-135</span><span style="--c:#ff7a45">MQ-2</span><span style="--c:#c77dff">MQ-3</span><span style="--c:#f2a900">Warning</span><span style="--c:#ff4d4f">Danger</span></div>
      <div class="fc" id="fc"></div>
    </div>
    <div class="panel">
      <h2>AI insights &amp; actions</h2>
      <div id="insights"></div>
    </div>
  </section>

  <section class="grid2">
    <div class="panel">
      <h2>Machine &amp; environment</h2>
      <canvas id="chEnv"></canvas>
      <div class="legend"><span style="--c:#25c2b0">Vibration (pulses/s)</span><span style="--c:#ff6b9a">Temperature (&deg;C)</span><span style="--c:#8fd14f">Humidity (%)</span></div>
    </div>
    <div class="panel">
      <h2>Sensor health (AI self-diagnosis)</h2>
      <div class="health" id="health"></div>
      <h2 style="margin-top:14px">Event log</h2>
      <div style="max-height:220px;overflow:auto"><table><thead><tr><th>Time</th><th>Status</th><th>Event</th></tr></thead><tbody id="events"></tbody></table></div>
    </div>
  </section>
</main>
<footer id="foot">AirGuard AI &middot; ESP32 + SX1278 Ra-02 LoRa &middot; edge AI on TX, predictive AI on RX &amp; dashboard</footer>

<script>
const DEMO = location.protocol === 'file:' || /[?&]demo=1/.test(location.search);
const ST = ['WARM-UP','NORMAL','WARNING','DANGER','SENSOR FAULT'];
const SC = ['#3fa7ff','#2fbf71','#f2a900','#ff4d4f','#a77bff'];
let TH = {mq135:[1000,2000],mq2:[1000,2100],mq3:[0.5,1.5],vib:[15,40],t:[40,48],h:[20,85]};
const H = {t:[],mq135:[],mq2:[],mq3:[],vib:[],tc:[],h:[]};   // history (t = ms, browser clock)
const MAXH = 240;
let last = null, events = [], muted = false, audioCtx = null, lastBeep = 0;

const $ = id => document.getElementById(id);
const fmt = (v, d) => (v === undefined || v === null || isNaN(v)) ? '--' : Number(v).toFixed(d);

/* ---------------- AI helpers (browser side) ---------------- */
// Holt's double-exponential smoothing: level + trend, forecast h steps ahead
function holt(arr, a = 0.5, b = 0.3) {
  if (arr.length < 3) return null;
  let L = arr[0], T = arr[1] - arr[0];
  for (let i = 1; i < arr.length; i++) {
    const pL = L; L = a * arr[i] + (1 - a) * (L + T); T = b * (L - pL) + (1 - b) * T;
  }
  return {L, T};
}
// least-squares slope (units per second) over the last n points
function slope(ts, ys, n = 30) {
  const k = Math.min(n, ys.length); if (k < 4) return 0;
  const t0 = ts[ts.length - k]; let sx=0,sy=0,sxx=0,sxy=0;
  for (let i = ys.length - k; i < ys.length; i++) { const x=(ts[i]-t0)/1000, y=ys[i]; sx+=x; sy+=y; sxx+=x*x; sxy+=x*y; }
  const den = k*sxx - sx*sx; return den ? (k*sxy - sx*sy)/den : 0;
}
function etaText(s) { if (s === null) return 'stable'; if (s < 60) return Math.round(s) + ' s'; return Math.round(s/60) + ' min'; }

/* ---------------- drawing ---------------- */
function setupCanvas(c) {
  const r = window.devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
  if (c.width !== w * r) { c.width = w * r; c.height = h * r; }
  const g = c.getContext('2d'); g.setTransform(r,0,0,r,0,0); g.clearRect(0,0,w,h); return {g,w,h};
}
function drawChart(c, series, o) {
  const {g,w,h} = setupCanvas(c), pl=38, pr=10, pt=10, pb=22, W=w-pl-pr, Hh=h-pt-pb;
  const span = o.span, tEnd = o.tEnd, tStart = tEnd - span;
  const X = t => pl + (t - tStart) / span * W, Y = v => pt + Hh - (v - o.min) / (o.max - o.min) * Hh;
  g.font = '11px system-ui'; g.fillStyle = '#8b98a8'; g.strokeStyle = '#263140'; g.lineWidth = 1;
  for (let i = 0; i <= 4; i++) { const v = o.min + (o.max - o.min) * i / 4, y = Y(v);
    g.beginPath(); g.moveTo(pl, y); g.lineTo(w - pr, y); g.stroke(); g.fillText(Math.round(v) + (o.unit||''), 2, y + 4); }
  const nowX = X(o.now); g.setLineDash([2,3]); g.beginPath(); g.moveTo(nowX, pt); g.lineTo(nowX, pt + Hh); g.stroke(); g.setLineDash([]);
  g.fillText('now', nowX - 10, h - 6); g.fillText('-' + Math.round((o.now - tStart)/60000) + ' min', pl, h - 6);
  (o.lines||[]).forEach(l => { g.strokeStyle = l.c; g.setLineDash([6,4]); g.beginPath(); g.moveTo(pl, Y(l.v)); g.lineTo(w-pr, Y(l.v)); g.stroke(); g.setLineDash([]); });
  series.forEach(s => {
    g.strokeStyle = s.c; g.lineWidth = 2; g.beginPath(); let first = true;
    for (let i = 0; i < s.t.length; i++) { if (s.t[i] < tStart) continue; const x = X(s.t[i]), y = Y(Math.min(o.max, Math.max(o.min, s.y[i])));
      first ? g.moveTo(x, y) : g.lineTo(x, y); first = false; }
    g.stroke();
    if (s.f) { g.setLineDash([4,4]); g.beginPath(); g.moveTo(X(s.f[0][0]), Y(Math.min(o.max,s.f[0][1]))); g.lineTo(X(s.f[1][0]), Y(Math.min(o.max, Math.max(o.min, s.f[1][1])))); g.stroke(); g.setLineDash([]); }
    g.lineWidth = 1;
  });
}

function render() {
  if (!H.t.length) return;
  const now = H.t[H.t.length - 1], span = 15 * 60000, fut = 5 * 60000;
  const pct = (arr, k) => arr.map(v => v / TH[k][1] * 100);
  const gs = [['mq135','#3fa7ff'],['mq2','#ff7a45'],['mq3','#c77dff']].map(([k,c]) => {
    const y = pct(H[k], k), s = slope(H.t, y), end = y[y.length-1] + s * fut/1000;
    return {t:H.t, y, c, f:[[now, y[y.length-1]], [now + fut, end]]};
  });
  const mx = Math.max(120, ...gs.map(s => Math.max(...s.y.slice(-200), s.f[1][1])));
  drawChart($('chGas'), gs, {span: span + fut, tEnd: now + fut, now, min:0, max: Math.min(400, Math.ceil(mx/20)*20), unit:'%',
    lines:[{v: TH.mq2[0]/TH.mq2[1]*100, c:'#f2a900'}, {v:100, c:'#ff4d4f'}]});
  drawChart($('chEnv'), [{t:H.t,y:H.vib,c:'#25c2b0'},{t:H.t,y:H.tc,c:'#ff6b9a'},{t:H.t,y:H.h,c:'#8fd14f'}],
    {span, tEnd: now, now, min:0, max:100, lines:[{v:TH.vib[0], c:'#f2a900'}]});
}

/* ---------------- UI update ---------------- */
const ALERT_TXT = {
  0:['Poor air quality','w','MQ-135 above limit: CO2/NH3/smoke/VOC build-up. Increase ventilation, check exhaust fans and combustion sources.'],
  1:['Combustible gas leak','d','MQ-2 above limit. Stop hot work, isolate ignition sources, shut the gas supply valve and ventilate. Evacuate if it keeps rising.'],
  2:['Solvent / alcohol vapour','w','MQ-3 above limit. Close solvent containers, check paint/cleaning booths, use extraction and respirators.'],
  3:['High machine vibration','w','SW-420 vibration above normal. Inspect bearings, mounting bolts, imbalance or misalignment on the nearby machine.'],
  4:['Rapid concentration rise','d','Gas level rising very fast - typical of a fresh leak or a burst line. Act before the danger limit is reached.'],
  5:['AI anomaly detected','w','A sensor is far outside its learned baseline (|z| > 4). Unusual process condition or developing fault.'],
  6:['FIRE RISK','d','Combustible gas together with smoke/VOC or high temperature. Activate the fire protocol, keep extinguishers ready.'],
  7:['STRUCTURAL / IGNITION RISK','d','Gas leak while machinery is vibrating hard - sparks or a cracked line are possible. Stop the machine and isolate the area.'],
  8:['Sensor malfunction','f','A sensor failed the self-test. Readings may not be trusted - inspect wiring and replace the sensor if needed.'],
  9:['High temperature','w','Temperature above limit: heat stress for workers or equipment overheating. Check cooling and ventilation.'],
  10:['Humidity out of range','w','Humidity outside 20-85 %. Affects worker comfort, corrosion, static electricity and MQ sensor accuracy.']
};
const FAULT_TXT = {0:'MQ-135 open circuit',1:'MQ-135 saturated',2:'MQ-135 frozen',3:'MQ-2 open circuit',4:'MQ-2 saturated',5:'MQ-2 frozen',
  6:'MQ-3 open circuit',7:'MQ-3 saturated',8:'MQ-3 frozen',9:'Vibration output stuck',10:'Sensors warming up',11:'DHT11 not responding'};

function setCard(k, v, d, max, warn, z) {
  $('v-' + k).textContent = fmt(v, d);
  const p = Math.max(0, Math.min(100, v / max * 100)), bar = $('b-' + k);
  bar.style.width = p + '%';
  bar.style.background = v >= max ? 'var(--danger)' : v >= warn ? 'var(--warn)' : 'var(--ok)';
  $('w-' + k).style.left = (warn / max * 100) + '%';
  if (z !== undefined && $('z-' + k)) { const e = $('z-' + k); e.textContent = Math.abs(z) > 99 ? 'z >99' : 'z ' + fmt(z, 1); e.className = 'z' + (Math.abs(z) > 4 ? ' hot' : ''); }
}

function update(d) {
  if (d.th) TH = d.th;
  const linkOk = d.link === 'OK';
  $('link').textContent = d.link; $('linkDot').style.background = linkOk ? 'var(--ok)' : d.link === 'LOST' ? 'var(--danger)' : 'var(--warn)';
  $('node').textContent = d.node ?? '--'; $('rssi').textContent = d.rssi !== undefined ? d.rssi + ' dBm' : '--';
  $('snr').textContent = d.snr !== undefined ? fmt(d.snr,1) + ' dB' : '--'; $('loss').textContent = d.loss !== undefined ? fmt(d.loss,1) + ' %' : '--';
  $('upd').textContent = d.age !== undefined ? (d.age < 1500 ? 'just now' : Math.round(d.age/1000) + ' s ago') : '--';
  muted = !!d.muted; $('muteBtn').textContent = muted ? 'Unmute alarm' : 'Mute alarm';
  if (!d.ok) return;

  setCard('mq135', d.mq135, 0, TH.mq135[1], TH.mq135[0], d.z[0]);
  setCard('mq2', d.mq2, 0, TH.mq2[1], TH.mq2[0], d.z[1]);
  setCard('mq3', d.mq3, 2, TH.mq3[1], TH.mq3[0], d.z[2]);
  setCard('vib', d.vib, 0, TH.vib[1], TH.vib[0], d.z[3]);
  setCard('t', d.t, 1, 50, TH.t[0]);
  $('v-h').textContent = fmt(d.h, 0); const hb = $('b-h'); hb.style.width = Math.min(100, d.h) + '%';
  hb.style.background = (d.h > TH.h[1] || d.h < TH.h[0]) ? 'var(--warn)' : 'var(--ok)'; $('w-h').style.left = TH.h[1] + '%';

  // status banner
  let s = d.status, txt = d.statusText, col = SC[s];
  if (!linkOk) { txt = 'LINK LOST'; col = 'var(--danger)'; }
  $('statusText').textContent = txt; $('statusText').style.color = col; $('banner').style.borderLeftColor = col;
  $('statusText').className = (s === 3 || !linkOk) ? 'blink' : '';
  const r = linkOk ? d.risk : 0; $('risk').textContent = linkOk ? r + '%' : '--';
  const gc = r >= 75 ? '#ff4d4f' : r >= 40 ? '#f2a900' : '#2fbf71';
  $('garc').setAttribute('stroke-dasharray', (r * 2.52) + ' 252'); $('garc').setAttribute('stroke', gc);
  const sub = { 0:'Sensors are pre-heating. Readings stabilise in about 2 minutes.', 1:'All parameters inside the safe band. AI baseline is tracking normal behaviour.',
    2:'One or more parameters need attention. See AI insights for actions.', 3:'Hazardous condition detected. Follow the emergency actions below immediately.',
    4:'A sensor failed its self-test. Inspect the TX node.' };
  $('statusSub').textContent = linkOk ? sub[s] : 'No LoRa packet from the TX node for ' + Math.round(d.age/1000) + ' s. Check power, antenna and range - hazards could go unseen.';

  // chips
  const chips = [];
  for (let b = 0; b <= 10; b++) if (d.alerts & (1 << b)) chips.push(`<span class="chip ${ALERT_TXT[b][1]}">${ALERT_TXT[b][0]}</span>`);
  if (!chips.length && linkOk && s === 1) chips.push('<span class="chip">No active alerts</span>');
  $('chips').innerHTML = chips.join('');

  // AI insights
  const ins = [];
  if (!linkOk) ins.push(['d','Communication lost','The RX has not heard the TX node. Treat the area as unmonitored until the link returns.']);
  for (let b = 0; b <= 10; b++) if (d.alerts & (1 << b)) ins.push([ALERT_TXT[b][1], ALERT_TXT[b][0], ALERT_TXT[b][2]]);
  (d.forecast || []).forEach(f => ins.push([f.level === 'DANGER' ? 'd' : 'w', 'Predicted: ' + f.ch + ' ' + f.level.toLowerCase() + ' in ~' + etaText(f.eta),
    'Trend model (RX) projects ' + f.ch + ' crossing its ' + f.level.toLowerCase() + ' limit at the current rate of ' + fmt(f.slope * 60, 1) + ' /min. Act early.']));
  if (!ins.length) ins.push(['ok','Plant air is healthy','No anomalies, no rising trends and all sensors pass self-diagnosis. Keep the TX node clear of direct drafts for best accuracy.']);
  $('insights').innerHTML = ins.slice(0, 6).map(i => `<div class="insight ${i[0]}"><b>${i[1]}</b><span>${i[2]}</span></div>`).join('');

  // health
  const hs = [['MQ-135',[0,1,2]],['MQ-2',[3,4,5]],['MQ-3',[6,7,8]],['SW-420',[9]],['DHT11',[11]],['LoRa link',[]]].map(([n, bits]) => {
    let bad = bits.filter(b => d.faults & (1 << b)).map(b => FAULT_TXT[b]);
    if (n === 'LoRa link') bad = linkOk ? (d.loss > 20 ? ['High packet loss'] : []) : ['No packets'];
    const warm = d.faults & (1 << 10) && n.startsWith('MQ');
    const c = bad.length ? 'var(--fault)' : warm ? 'var(--info)' : 'var(--ok)';
    return `<div class="hs"><b style="color:${c}">${n}</b>${bad.length ? bad.join(', ') : warm ? 'Warming up' : 'OK'}</div>`;
  });
  $('health').innerHTML = hs.join('');

  // forecast tiles (browser Holt model)
  const fc = [['mq135','MQ-135','ppm',0],['mq2','MQ-2','ppm',0],['mq3','MQ-3','mg/L',2]].map(([k,n,u,dp]) => {
    const steps = H.t.length > 2 ? Math.round(300000 / Math.max(1000, (H.t[H.t.length-1] - H.t[0]) / (H.t.length-1))) : 0;
    const m = holt(H[k].slice(-60)); const v = m ? Math.max(0, m.L + m.T * steps) : null;
    const lvl = v === null ? '' : v >= TH[k][1] ? ' &#9888;' : '';
    return `<div>${n} in 5 min<b>${v === null ? '--' : fmt(v, dp) + ' ' + u}${lvl}</b></div>`;
  });
  $('fc').innerHTML = fc.join('');

  // events
  if (d.events) events = d.events;
  $('events').innerHTML = events.slice(0, 30).map(e => `<tr><td>${new Date(Date.now() - e.ago).toLocaleTimeString()}</td><td style="color:${SC[e.s] || 'var(--danger)'}">${e.st}</td><td>${e.msg}</td></tr>`).join('') || '<tr><td colspan="3" style="color:var(--muted)">No events yet</td></tr>';

  // audible alarm in the browser (after first click on the page)
  if ((s === 3 || !linkOk) && !muted && audioCtx && Date.now() - lastBeep > 1500) { lastBeep = Date.now(); beep(); }
  $('foot').textContent = `AirGuard AI · node ${d.node} · packet #${d.seq} · TX uptime ${Math.round(d.txUp/60)} min · RX uptime ${Math.round(d.rxUp/60)} min` + (DEMO ? ' · DEMO MODE (simulated data)' : '');
}

function push(d) {
  if (!d.ok || (last && last.seq === d.seq)) return;
  H.t.push(Date.now()); H.mq135.push(d.mq135); H.mq2.push(d.mq2); H.mq3.push(d.mq3); H.vib.push(d.vib); H.tc.push(d.t); H.h.push(d.h);
  for (const k in H) if (H[k].length > MAXH) H[k].shift();
  last = d;
}

function beep() {
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination); g.gain.value = 0.15; o.start(); o.stop(audioCtx.currentTime + 0.35);
}
document.addEventListener('click', () => { if (!audioCtx) try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} });
$('muteBtn').onclick = () => { if (DEMO) { demo.muted = !demo.muted; return; } fetch('/api/mute?on=' + (muted ? 0 : 1), {method:'POST'}); };

/* ---------------- data sources ---------------- */
async function loadHistory() {
  try {
    const r = await (await fetch('/api/history')).json(), n = Date.now();
    H.t = r.ago.map(a => n - a); ['mq135','mq2','mq3','vib','h'].forEach(k => H[k] = r[k]); H.tc = r.t;
  } catch (e) {}
}
async function poll() {
  try { const d = await (await fetch('/api/data', {cache:'no-store'})).json(); push(d); update(d); render(); }
  catch (e) { $('link').textContent = 'RX offline'; $('linkDot').style.background = 'var(--danger)'; }
}

// ---- demo mode: simulated plant scenario (normal -> gas leak -> recovery) ----
const demo = {seq:0, muted:false, n0:Date.now(), sc0:560, ev:[]};
function demoData(sc) {
  const s = sc % 900, n = () => Math.random() - .5;
  let mq2 = 4 + n()*2, mq135 = 430 + n()*20, mq3 = 0.03 + n()*0.01, vib = 3 + Math.random()*3, t = 31 + n(), h = 58 + n()*2, faults = 0;
  if (s > 650 && s < 800) { const k = Math.min(1, (s - 650) / 110); mq2 = 4 + 2600 * k * k + n()*40; mq135 = 430 + 900 * k + n()*30; vib = 6 + 22 * k + Math.random()*4; t = 31 + 4*k; }
  if (s >= 800) { const k = Math.max(0, 1 - (s - 800) / 60); mq2 = 4 + 2600 * k * k; mq135 = 430 + 900 * k; }
  const z = [(mq135-430)/15, (mq2-4)/5, (mq3-0.03)/0.01, (vib-4)/2];
  let alerts = 0; if (mq135 >= 1000) alerts |= 1; if (mq2 >= 1000) alerts |= 2; if (vib >= 15) alerts |= 8; if (Math.abs(z[1]) > 4) alerts |= 32;
  if (mq2 >= 1000 && (mq135 >= 1000)) alerts |= 64; if (mq2 >= 1000 && vib >= 15) alerts |= 128; if (s > 650 && s < 780 && mq2 > 60) alerts |= 16;
  const x = -4.5 + 6*Math.min(mq135/2000,2) + 6*Math.min(mq2/2100,2) + 6*Math.min(mq3/1.5,2) + 4*Math.min(vib/40,2) + ((alerts&32)?0.25*Math.min(8,Math.max(...z.map(Math.abs))):0) + ((alerts&16)?0.8:0);
  const risk = Math.round(100 / (1 + Math.exp(-x)));
  const status = (mq2 >= 2100 || risk >= 75 || (alerts & 192)) ? 3 : alerts ? 2 : 1;
  if (!demo.ev.length || demo.ev[0].s !== status) demo.ev.unshift({t:Date.now(), s:status, st:ST[status], msg: status === 3 ? 'Gas leak + vibration: fire / ignition risk' : status === 2 ? 'Combustible gas rising (AI anomaly)' : 'Back to normal'});
  const fcst = []; if (H.t.length > 5) { const sl = slope(H.t, H.mq2); if (sl > 0.5 && mq2 < 2100) fcst.push({ch:'MQ2', level:'DANGER', eta:(2100 - mq2)/sl, slope:sl}); }
  return {ok:true, node:1, seq:++demo.seq, txUp:3600 + demo.seq*2, rxUp:3700 + demo.seq*2, age:400, link:'OK', rssi:-78 + Math.round(n()*6), snr:8.5 + n(), loss:0.8,
    mq135, mq2, mq3, vib, t, h, z, risk, status, statusText:ST[status], alerts, faults, muted:demo.muted, forecast:fcst,
    events: demo.ev.slice(0, 20).map(e => ({ago: Date.now() - e.t, s:e.s, st:e.st, msg:e.msg}))};
}
function demoPoll() { const d = demoData(demo.sc0 + (Date.now() - demo.n0) / 1000); push(d); update(d); render(); }

if (DEMO) {
  const pre = new URLSearchParams(location.search).get('t'); if (pre) demo.sc0 = +pre;   // ?t=730 jumps into the leak
  for (let i = 200; i > 0; i--) {                                   // pre-fill ~7 minutes of history
    const d = demoData(demo.sc0 - i * 2); H.t.push(demo.n0 - i * 2000);
    H.mq135.push(d.mq135); H.mq2.push(d.mq2); H.mq3.push(d.mq3); H.vib.push(d.vib); H.tc.push(d.t); H.h.push(d.h); }
  demo.ev = [];
  demoPoll(); setInterval(demoPoll, 2000);
} else {
  loadHistory().then(poll); setInterval(poll, 1500);
}
window.addEventListener('resize', render);
</script>
</body>
</html>
)rawliteral";
