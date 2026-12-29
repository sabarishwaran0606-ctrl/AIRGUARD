// Builds the AirGuard AI presentation (.pptx)
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");
const fa = require("react-icons/fa");
const md = require("react-icons/md");
const { applyTheme } = require("/mnt/skills/public/pptx/scripts/apply_theme.js");

const ROOT = "/home/claude/AirGuard_AI_Project";
const FIG = path.join(ROOT, "docs/figures");
const DIMS = JSON.parse(fs.readFileSync(path.join(FIG, "dims.json")));
const SIM = JSON.parse(fs.readFileSync(path.join(FIG, "sim_results.json")));
const OUT = path.join(ROOT, "docs/AirGuard_AI_Presentation.pptx");

const THEME = {
  name: "AirGuard Industrial",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1B2A35", lt1: "FFFFFF", dk2: "12324A", lt2: "EEF3F7",
    accent1: "1F9E8F", accent2: "E8A317", accent3: "D64545", accent4: "7B5CC4", accent5: "2F7FC1", accent6: "5B6770",
    hlink: "2F7FC1", folHlink: "7B5CC4",
  },
};
const HEX = THEME.colors;

async function icon(Comp, color = "FFFFFF", size = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color: "#" + color, size: String(size) }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
  pres.title = "AirGuard AI - Industrial Air Quality Monitoring";
  pres.author = "AirGuard AI project team";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;
  const W = 13.333, H = 7.5;

  // ------------------------------------------------------------ layouts
  pres.defineSlideMaster({
    title: "AG_TITLE", background: { color: HEX.dk2 },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 2.0, w: 8.2, h: 1.9, fontSize: 44, bold: true, color: C.background1, fontFace: THEME.headFontFace, valign: "bottom", margin: 0 }, text: "" } },
      { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 4.05, w: 8.2, h: 1.6, fontSize: 18, color: C.background2, valign: "top", margin: 0 }, text: "" } },
    ],
  });
  pres.defineSlideMaster({
    title: "AG_CONTENT", background: { color: HEX.lt1 },
    margin: [0.5, 0.6, 0.6, 0.6],
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 0.85, fontSize: 32, bold: true, color: C.text2, fontFace: THEME.headFontFace, valign: "middle", margin: 0 }, text: "" } },
      { text: { text: "AirGuard AI  |  ESP32 + SX1278 Ra-02 LoRa", options: { x: 0.6, y: 7.0, w: 6, h: 0.3, fontSize: 10, color: C.accent6, margin: 0 } } },
    ],
    slideNumber: { x: 12.2, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: C.accent6, align: "right" },
  });
  pres.defineSlideMaster({
    title: "AG_DARK", background: { color: HEX.dk2 },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 0.85, fontSize: 32, bold: true, color: C.background1, fontFace: THEME.headFontFace, valign: "middle", margin: 0 }, text: "" } },
    ],
    slideNumber: { x: 12.2, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: C.background2, align: "right" },
  });

  const shadow = () => ({ type: "outer", color: "1B2A35", opacity: 0.12, blur: 6, offset: 2, angle: 90 });
  const card = (s, x, y, w, h, fill = C.background2, name = "card") =>
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: fill }, rectRadius: 0.12, shadow: shadow(), objectName: name });
  const circleIcon = async (s, Comp, x, y, d, fill, name) => {
    s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill }, objectName: name + " circle" });
    const pad = d * 0.24;
    s.addImage({ data: await icon(Comp), x: x + pad, y: y + pad, w: d - 2 * pad, h: d - 2 * pad, objectName: name + " icon" });
  };
  const img = (s, file, x, y, maxW, maxH, name) => {
    const [iw, ih] = DIMS[file];
    let w = maxW, h = ih * w / iw;
    if (h > maxH) { h = maxH; w = iw * h / ih; }
    s.addImage({ path: path.join(FIG, file), x: x + (maxW - w) / 2, y: y + (maxH - h) / 2, w, h, objectName: name, altText: name });
  };
  const text = (s, t, o) => s.addText(t, { isTextBox: true, margin: 0, color: C.text1, fontSize: 15, valign: "top", ...o });

  // ============================================================ 1. Title
  pres.addSection({ title: "Introduction" });
  let s = pres.addSlide({ masterName: "AG_TITLE", sectionTitle: "Introduction" });
  s.addText("AirGuard AI", { placeholder: "title" });
  s.addText([
    { text: "AI-enabled industrial air quality & machine health monitoring", options: { breakLine: true } },
    { text: "ESP32  |  SX1278 Ra-02 LoRa  |  MQ-135, MQ-2, MQ-3, SW-420, DHT11  |  OLED + AI web dashboard", options: { fontSize: 14, color: C.accent2 } },
  ], { placeholder: "body" });
  s.addShape(pres.shapes.OVAL, { x: 9.7, y: 1.6, w: 3.0, h: 3.0, fill: { color: HEX.accent1, transparency: 15 }, line: { color: HEX.accent1 }, objectName: "hero circle" });
  s.addImage({ data: await icon(fa.FaIndustry), x: 10.45, y: 2.35, w: 1.5, h: 1.5, objectName: "hero icon" });
  text(s, "[Student names]  |  [Guide]  |  [College]  |  2026", { x: 0.8, y: 6.5, w: 9, h: 0.4, fontSize: 13, color: C.background2 });
  s.addNotes("Introduce the project: an AI-enabled, LoRa-connected monitor for industrial air quality and machine health, built with two ESP32 boards.");

  // ============================================================ 2. Agenda
  s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "Introduction" });
  s.addText("Agenda", { placeholder: "title" });
  const agenda = ["Problem & objectives", "System architecture", "Hardware & wiring", "LoRa communication", "Edge AI algorithms", "OLED & AI dashboard", "Results", "Pros, cons & applications", "Cost, future scope, conclusion"];
  agenda.forEach((a, i) => {
    const col = i < 5 ? 0 : 1, row = i < 5 ? i : i - 5;
    const x = 0.8 + col * 6.2, y = 1.55 + row * 1.0;
    s.addShape(pres.shapes.OVAL, { x, y, w: 0.65, h: 0.65, fill: { color: i % 2 ? HEX.accent2 : HEX.accent1 }, line: { color: i % 2 ? HEX.accent2 : HEX.accent1 }, objectName: `agenda num ${i + 1}` });
    text(s, String(i + 1).padStart(2, "0"), { x, y, w: 0.65, h: 0.65, align: "center", valign: "middle", bold: true, color: C.background1, fontSize: 16 });
    text(s, a, { x: x + 0.9, y, w: 4.9, h: 0.65, valign: "middle", fontSize: 20 });
  });
  s.addNotes("Walk through the flow of the talk.");

  // ============================================================ 3. Problem
  s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "Introduction" });
  s.addText("Why industrial air monitoring needs AI", { placeholder: "title" });
  const stats = [["1984", "Bhopal gas tragedy - the world's worst industrial gas disaster", C.accent3], ["2020", "Styrene vapour leak at LG Polymers, Visakhapatnam", C.accent2], ["Late", "Fixed-threshold alarms sound only after much gas has escaped", C.accent5]];
  stats.forEach(([n, d, c], i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 1.5, 3.8, 2.4, C.background2, "stat card " + (i + 1));
    text(s, n, { x: x + 0.3, y: 1.7, w: 3.2, h: 1.0, fontSize: 54, bold: true, color: c, fontFace: THEME.headFontFace });
    text(s, d, { x: x + 0.3, y: 2.8, w: 3.2, h: 0.95, fontSize: 15, color: C.text1 });
  });
  text(s, [
    { text: "Gaps in existing systems", options: { bold: true, fontSize: 20, color: C.text2, breakLine: true } },
    { text: "Single gas, fixed threshold - no early warning or trend", options: { bullet: true, breakLine: true } },
    { text: "A failed sensor looks exactly like clean air", options: { bullet: true, breakLine: true } },
    { text: "Gas and machine condition monitored separately - dangerous combinations missed", options: { bullet: true, breakLine: true } },
    { text: "Local buzzer only; control room is not informed; Wi-Fi coverage poor on plant floors", options: { bullet: true } },
  ], { x: 0.6, y: 4.25, w: 12.1, h: 2.5, fontSize: 17, paraSpaceAfter: 6 });
  s.addNotes("Motivate the problem with real incidents and the weaknesses of fixed-threshold detectors.");

  // ============================================================ 4. Objectives
  s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "Introduction" });
  s.addText("Objectives", { placeholder: "title" });
  const objs = [
    [md.MdSensors, "Multi-sensor sensing", "MQ-135, MQ-2, MQ-3, SW-420 vibration and DHT11 on one ESP32", HEX.accent1],
    [fa.FaBrain, "Edge AI", "Baseline learning, z-score anomalies, trends, risk score, threat classes", HEX.accent4],
    [fa.FaTools, "Self-diagnosis", "Open, saturated, frozen sensors and DHT11 / vibration faults", HEX.accent2],
    [fa.FaBroadcastTower, "LoRa link", "SX1278 Ra-02, 66-byte checksum-protected packets", HEX.accent5],
    [fa.FaBell, "Alerts at RX", "0.96\" OLED, buzzer, LEDs, link-loss alarm, predictions", HEX.accent3],
    [fa.FaChartLine, "AI dashboard", "Self-hosted web page: charts, forecasts, insights, events", HEX.accent1],
  ];
  for (let i = 0; i < objs.length; i++) {
    const [Ic, t, d, col] = objs[i];
    const x = 0.6 + (i % 3) * 4.1, y = 1.5 + Math.floor(i / 3) * 2.65;
    card(s, x, y, 3.8, 2.35, C.background2, "objective " + (i + 1));
    await circleIcon(s, Ic, x + 0.3, y + 0.3, 0.8, col, "objective " + (i + 1));
    text(s, t, { x: x + 1.3, y: y + 0.35, w: 2.3, h: 0.7, fontSize: 18, bold: true, color: C.text2, valign: "middle" });
    text(s, d, { x: x + 0.3, y: y + 1.25, w: 3.2, h: 0.95, fontSize: 14 });
  }
  s.addNotes("Six objectives covering sensing, AI, diagnostics, communication, alerting and visualisation.");

  // ============================================================ 5. Existing vs proposed
  s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "Introduction" });
  s.addText("Existing system vs AirGuard AI", { placeholder: "title" });
  const rows = [["Sensing", "Usually one gas", "3 gases + vibration + temp/RH"], ["Decision", "Fixed threshold", "AI: baseline, z-score, trend, risk, rules"],
    ["Early warning", "No", "Yes - before the limit"], ["Sensor faults", "Not detected", "5 fault types detected"], ["Communication", "None / wired", "LoRa wireless, km range"],
    ["Display", "Local buzzer", "OLED + web dashboard + alarms"], ["Infrastructure", "-", "None - own Wi-Fi AP"]];
  const hdr = (t, f) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: f }, fontSize: 16 } });
  s.addTable([[hdr("Parameter", HEX.dk2), hdr("Existing", HEX.accent6), hdr("Proposed AirGuard AI", HEX.accent1)],
    ...rows.map((r, i) => r.map((c, j) => ({ text: c, options: { fontSize: 15, bold: j === 0, color: j === 2 ? HEX.dk2 : HEX.dk1, fill: { color: i % 2 ? "FFFFFF" : HEX.lt2 } } })))],
    { x: 0.6, y: 1.45, w: 12.1, colW: [2.8, 3.9, 5.4], rowH: 0.62, border: { type: "solid", color: "D5DEE6", pt: 1 }, valign: "middle", margin: 0.08, objectName: "comparison table" });
  s.addNotes("Contrast the existing practice with the proposed system.");

  // ============================================================ 6. Block diagram
  pres.addSection({ title: "Design" });
  s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "Design" });
  s.addText("System architecture", { placeholder: "title" });
  img(s, "fig_block_diagram.png", 0.6, 1.35, 12.1, 5.5, "block diagram");
  s.addNotes("TX on the plant floor runs sensing and edge AI; RX in the control room runs predictive AI, OLED, alarm and dashboard; linked by LoRa at 433 MHz.");

  // ============================================================ 7. Hardware
  s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "Design" });
  s.addText("Hardware components", { placeholder: "title" });
  const hw = [
    [fa.FaMicrochip, "ESP32 x2", "240 MHz dual core, Wi-Fi; runs AI and web server", HEX.dk2],
    [fa.FaSatelliteDish, "SX1278 Ra-02 x2", "LoRa 433 MHz, SPI, 3.3 V only", HEX.accent5],
    [fa.FaWind, "MQ-135", "Air quality: CO2 / NH3 / smoke / VOC", HEX.accent1],
    [fa.FaFire, "MQ-2", "Combustible gas: LPG / methane / H2", HEX.accent3],
    [fa.FaFlask, "MQ-3", "Alcohol / solvent vapour", HEX.accent4],
    [md.MdVibration, "SW-420", "Machine vibration, interrupt-counted", HEX.accent2],
    [fa.FaThermometerHalf, "DHT11", "Temperature + humidity, MQ compensation", HEX.accent3],
    [fa.FaMobileAlt, "0.96\" OLED", "SSD1306 128x64 I2C at the receiver", HEX.accent6],
  ];
  for (let i = 0; i < hw.length; i++) {
    const [Ic, t, d, col] = hw[i];
    const x = 0.6 + (i % 4) * 3.07, y = 1.5 + Math.floor(i / 4) * 2.65;
    card(s, x, y, 2.85, 2.4, C.background2, "hw " + t);
    await circleIcon(s, Ic, x + 0.25, y + 0.25, 0.75, col, "hw " + t);
    text(s, t, { x: x + 1.15, y: y + 0.25, w: 1.6, h: 0.75, fontSize: 17, bold: true, color: C.text2, valign: "middle" });
    text(s, d, { x: x + 0.25, y: y + 1.2, w: 2.4, h: 1.05, fontSize: 14 });
  }
  s.addNotes("Introduce each component and its role.");

  // ============================================================ 8/9. Wiring
  for (const [f, t] of [["fig_tx_wiring.png", "Transmitter wiring"], ["fig_rx_wiring.png", "Receiver wiring"]]) {
    s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "Design" });
    s.addText(t, { placeholder: "title" });
    img(s, f, 0.6, 1.3, 9.0, 5.55, t);
    card(s, 9.9, 1.6, 2.8, 4.9, C.background2, "wiring notes");
    text(s, t.startsWith("Trans") ? [
      { text: "Key rules", options: { bold: true, fontSize: 18, color: C.text2, breakLine: true } },
      { text: "MQ outputs through 10k/20k dividers (5 V to 3.3 V)", options: { bullet: true, breakLine: true } },
      { text: "Gas sensors on ADC1 pins only (32-39)", options: { bullet: true, breakLine: true } },
      { text: "Ra-02 on 3.3 V, antenna fitted before power-on", options: { bullet: true, breakLine: true } },
      { text: "5 V / 2 A supply for the MQ heaters", options: { bullet: true } },
    ] : [
      { text: "Key rules", options: { bold: true, fontSize: 18, color: C.text2, breakLine: true } },
      { text: "OLED on I2C: SDA 21, SCL 22, address 0x3C", options: { bullet: true, breakLine: true } },
      { text: "Same SPI pins for Ra-02 as on the TX", options: { bullet: true, breakLine: true } },
      { text: "BOOT button: short = page, long = mute", options: { bullet: true, breakLine: true } },
      { text: "Wi-Fi AP: AirGuard-RX -> 192.168.4.1", options: { bullet: true } },
    ], { x: 10.15, y: 1.85, w: 2.35, h: 4.5, fontSize: 14, paraSpaceAfter: 8 });
    s.addNotes("Explain the pin connections and the important wiring rules.");
  }

  // ============================================================ 10. LoRa
  s = pres.addSlide({ masterName: "AG_DARK", sectionTitle: "Design" });
  s.addText("LoRa communication (SX1278 Ra-02)", { placeholder: "title" });
  const lora = [["433", "MHz carrier"], ["SF7", "125 kHz, CR 4/5"], ["123 ms", "air-time / packet"], ["66 B", "packet + checksum"], ["10 dBm", "TX power (10 mW)"], ["20 s", "link-loss alarm"]];
  lora.forEach(([n, l], i) => {
    const x = 0.6 + (i % 3) * 4.1, y = 1.5 + Math.floor(i / 3) * 1.95;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 3.8, h: 1.7, fill: { color: "1E4560" }, line: { color: "1E4560" }, rectRadius: 0.12, objectName: "lora stat " + l });
    text(s, n, { x: x + 0.3, y: y + 0.18, w: 3.2, h: 0.85, fontSize: 40, bold: true, color: C.accent2, fontFace: THEME.headFontFace });
    text(s, l, { x: x + 0.3, y: y + 1.05, w: 3.2, h: 0.45, fontSize: 16, color: C.background2 });
  });
  text(s, "Private sync word 0x3A + CRC + magic/version/checksum reject foreign packets.  Adaptive reporting: 5 s normal, 3 s on alert, immediately on status change.  India: 433 MHz is licence-exempt only for very-low-power devices; use 865-868 MHz SX1276 modules (AG_LORA_FREQ = 866E6) for permanent installations.",
    { x: 0.6, y: 5.55, w: 12.1, h: 1.2, fontSize: 14, color: C.background2 });
  s.addNotes("Explain the radio parameters, the air-time calculation and the regulatory note for India.");

  // ============================================================ 11. AI pipeline
  pres.addSection({ title: "AI" });
  s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "AI" });
  s.addText("Distributed AI pipeline", { placeholder: "title" });
  img(s, "fig_ai_pipeline.png", 0.6, 1.3, 12.1, 3.9, "AI pipeline");
  const tiers = [["TX edge AI", "Decides locally in 1-3 s - alarm works even if the link fails", HEX.accent1], ["RX predictive AI", "Trend over 2 min -> time to threshold, link supervision", HEX.accent4], ["Dashboard AI", "Holt forecast, plain-language insights and actions", HEX.accent5]];
  tiers.forEach(([t, d, col], i) => {
    const x = 0.6 + i * 4.1;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 5.35, w: 3.8, h: 1.45, fill: { color: col }, line: { color: col }, rectRadius: 0.12, objectName: "tier " + t });
    text(s, [{ text: t, options: { bold: true, fontSize: 17, breakLine: true } }, { text: d, options: { fontSize: 13 } }], { x: x + 0.25, y: 5.47, w: 3.3, h: 1.25, color: C.background1 });
  });
  s.addNotes("The intelligence is split so that safety-critical decisions stay on the TX.");

  // ============================================================ 12. AI algorithms
  s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "AI" });
  s.addText("Edge AI algorithms on the transmitter", { placeholder: "title" });
  const algs = [
    ["1  Baseline learning", "mean += a(x - mean)\nvar = (1-a)(var + a d^2)", "Learns only from normal samples - a slow leak is never 'learned'"],
    ["2  Anomaly detection", "z = (x - mean) / sd", "|z| > 4 for 3 samples -> AI ANOMALY"],
    ["3  Trend analysis", "least-squares slope, 10 samples", "Fast rise -> RAPID RISE"],
    ["4  Risk model", "risk = 1 / (1 + e^-(w0 + w.x))", "Fuses 3 gases, vibration, heat, anomaly, trend"],
    ["5  Threat classifier", "rules on combined channels", "Gas + smoke/heat = FIRE RISK; gas + vibration = IGNITION RISK"],
    ["6  T/RH compensation", "CF(t, h) on Rs", "DHT11 corrects MQ sensitivity drift"],
  ];
  algs.forEach(([t, f, d], i) => {
    const x = 0.6 + (i % 3) * 4.1, y = 1.45 + Math.floor(i / 3) * 2.75;
    card(s, x, y, 3.8, 2.5, C.background2, "alg " + (i + 1));
    text(s, t, { x: x + 0.25, y: y + 0.2, w: 3.3, h: 0.45, fontSize: 18, bold: true, color: C.text2 });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.25, y: y + 0.75, w: 3.3, h: 0.8, fill: { color: "FFFFFF" }, line: { color: "D5DEE6" }, rectRadius: 0.06, objectName: "formula box " + (i + 1) });
    text(s, f, { x: x + 0.35, y: y + 0.78, w: 3.1, h: 0.74, fontSize: 13, fontFace: "Courier New", color: C.accent4, valign: "middle" });
    text(s, d, { x: x + 0.25, y: y + 1.65, w: 3.3, h: 0.75, fontSize: 13 });
  });
  s.addNotes("Explain each algorithm briefly; formulas are in Chapter 6 of the report.");

  // ============================================================ 13. Fault detection
  s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "AI" });
  s.addText("Malfunction detection - the sensor checks itself", { placeholder: "title" });
  const faults = [["Open circuit", "ADC < 30 mV for 5 s", "Broken wire / missing sensor"], ["Saturation", "ADC > 3150 mV for 10 s", "Short, missing divider or extreme gas"],
    ["Frozen sensor", "< 3 mV change in 120 s", "Dead heater / stuck reading"], ["Vibration stuck", "Active 30 s, no edges", "Loose or failed SW-420"], ["DHT11 failure", "3 bad readings", "Missing pull-up / dead sensor"],
    ["Link lost (RX)", "No packet for 20 s", "TX down, antenna, range"]];
  s.addTable([[hdr("Malfunction", HEX.dk2), hdr("Rule", HEX.dk2), hdr("Typical cause", HEX.dk2)],
    ...faults.map((r, i) => r.map((c, j) => ({ text: c, options: { fontSize: 15, bold: j === 0, fill: { color: i % 2 ? "FFFFFF" : HEX.lt2 } } })))],
    { x: 0.6, y: 1.45, w: 8.3, colW: [2.4, 2.8, 3.1], rowH: 0.62, border: { type: "solid", color: "D5DEE6", pt: 1 }, valign: "middle", margin: 0.08, objectName: "fault table" });
  card(s, 9.3, 1.45, 3.4, 4.35, C.accent3, "fault callout");
  await circleIcon(s, fa.FaExclamationTriangle, 10.45, 1.75, 1.1, "B23434", "fault");
  text(s, "A dead sensor normally reads like clean air. AirGuard reports it as SENSOR FAULT instead of 'all clear'.", { x: 9.6, y: 3.05, w: 2.8, h: 2.5, fontSize: 16, color: C.background1, bold: true });
  s.addNotes("Self-diagnosis prevents the most dangerous failure: a silent, dead sensor.");

  // ============================================================ 14. Flowcharts
  s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "AI" });
  s.addText("Firmware flow", { placeholder: "title" });
  img(s, "fig_tx_flowchart.png", 0.6, 1.25, 5.9, 5.65, "TX flowchart");
  img(s, "fig_rx_flowchart.png", 6.8, 1.25, 5.9, 5.65, "RX flowchart");
  s.addNotes("TX: 1 s AI cycle with adaptive reporting. RX: validate, forecast, supervise link, display and serve.");

  // ============================================================ 15. OLED
  pres.addSection({ title: "Interface" });
  s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "Interface" });
  s.addText("Receiver OLED (0.96\" SSD1306)", { placeholder: "title" });
  img(s, "fig_oled_grid.png", 0.6, 1.35, 7.6, 5.4, "OLED pages");
  text(s, [
    { text: "Main page", options: { bold: true, color: C.text2, breakLine: true } }, { text: "All six readings, risk bar, status line", options: { breakLine: true } },
    { text: "AI page", options: { bold: true, color: C.text2, breakLine: true } }, { text: "z-scores, predictions, active alerts", options: { breakLine: true } },
    { text: "Alarm screen", options: { bold: true, color: C.text2, breakLine: true } }, { text: "Full-screen DANGER / LINK LOST, alternating", options: { breakLine: true } },
    { text: "Network page", options: { bold: true, color: C.text2, breakLine: true } }, { text: "RSSI, SNR, packet loss, IP addresses" },
  ], { x: 8.6, y: 1.6, w: 4.1, h: 5.0, fontSize: 16, paraSpaceAfter: 4 });
  s.addNotes("Short press of BOOT changes page; long press mutes the alarm for 10 minutes.");

  // ============================================================ 16. Dashboard
  s = pres.addSlide({ masterName: "AG_DARK", sectionTitle: "Interface" });
  s.addText("AI web dashboard - served by the receiver", { placeholder: "title" });
  img(s, "fig_dash_danger.png", 0.6, 1.3, 7.9, 5.6, "dashboard danger");
  text(s, [
    { text: "Open http://192.168.4.1", options: { bold: true, color: C.accent2, breakLine: true } },
    { text: "Works offline - no internet or cloud", options: { bullet: true, breakLine: true } },
    { text: "Risk gauge and threat chips", options: { bullet: true, breakLine: true } },
    { text: "Trends with 5-min AI forecast", options: { bullet: true, breakLine: true } },
    { text: "Insights + recommended actions", options: { bullet: true, breakLine: true } },
    { text: "Sensor health and event log", options: { bullet: true, breakLine: true } },
    { text: "Browser alarm, mute button", options: { bullet: true, breakLine: true } },
    { text: "JSON API for SCADA / Node-RED", options: { bullet: true } },
  ], { x: 8.9, y: 1.5, w: 3.8, h: 5.2, fontSize: 16, color: C.background1, paraSpaceAfter: 8 });
  s.addNotes("Demo mode: open dashboard/index.html in a browser to show this without hardware.");

  // ============================================================ 17. Results
  pres.addSection({ title: "Results" });
  s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "Results" });
  s.addText("Result: AI warns before the threshold alarm", { placeholder: "title" });
  img(s, "fig_sim_leak.png", 0.6, 1.3, 8.0, 5.6, "simulation result");
  const res = [[String(SIM.first_warn - SIM.first_anom) + " s", "earlier warning than a 1000 ppm threshold", C.accent1], [String(SIM.first_anom) + " s", "AI anomaly (leak started at 450 s)", C.accent4], [String(SIM.first_danger) + " s", "DANGER by multi-sensor fusion", C.accent3]];
  res.forEach(([n, l, c], i) => {
    card(s, 8.95, 1.35 + i * 1.85, 3.75, 1.6, C.background2, "result " + (i + 1));
    text(s, n, { x: 9.2, y: 1.45 + i * 1.85, w: 3.3, h: 0.85, fontSize: 40, bold: true, color: c, fontFace: THEME.headFontFace });
    text(s, l, { x: 9.2, y: 2.3 + i * 1.85, w: 3.3, h: 0.55, fontSize: 13 });
  });
  s.addNotes("Algorithm simulation of an LPG leak beside a vibrating machine. Real hardware measurements should be added after assembly.");

  // ============================================================ 18. Performance + cost chart
  s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "Results" });
  s.addText("Performance and cost", { placeholder: "title" });
  const perf = [["1 s", "AI cycle"], ["22 %", "TX flash used"], ["64 %", "RX flash used"], ["0", "compiler warnings"]];
  perf.forEach(([n, l], i) => {
    const x = 0.6 + (i % 2) * 2.95, y = 1.45 + Math.floor(i / 2) * 2.6;
    card(s, x, y, 2.7, 2.35, C.background2, "perf " + l);
    text(s, n, { x: x + 0.25, y: y + 0.35, w: 2.2, h: 1.0, fontSize: 40, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
    text(s, l, { x: x + 0.25, y: y + 1.45, w: 2.2, h: 0.6, fontSize: 15 });
  });
  s.addChart(pres.charts.BAR, [{ name: "Cost (Rs.)", labels: ["Controllers", "LoRa + antennas", "Gas sensors", "Other sensors", "OLED + alarms", "Power + enclosure", "PCB + wiring"], values: [900, 860, 430, 150, 360, 800, 420] }], {
    x: 6.6, y: 1.35, w: 6.1, h: 5.4, barDir: "bar", chartColors: [HEX.accent1], showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 11, dataLabelColor: HEX.dk1,
    showTitle: true, title: "Indicative cost - about Rs. 3,900 per TX + RX pair", titleFontSize: 14, titleColor: HEX.dk2, titleFontFace: "+mn-lt",
    catAxisLabelColor: HEX.dk1, catAxisLabelFontSize: 12, catAxisLabelFontFace: "+mn-lt", valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" },
    showLegend: false, dataLabelFontFace: "+mn-lt", objectName: "cost chart",
  });
  s.addNotes("Build results from the compiler; cost from the indicative bill of materials in the Excel file.");

  // ============================================================ 19. Advantages / Disadvantages
  pres.addSection({ title: "Discussion" });
  s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "Discussion" });
  s.addText("Advantages and disadvantages", { placeholder: "title" });
  const colBox = async (x, title, items, col, Ic) => {
    card(s, x, 1.4, 5.9, 5.4, C.background2, title);
    await circleIcon(s, Ic, x + 0.3, 1.6, 0.7, col, title);
    text(s, title, { x: x + 1.2, y: 1.6, w: 4.4, h: 0.7, fontSize: 22, bold: true, color: C.text2, valign: "middle" });
    text(s, items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1 } })), { x: x + 0.35, y: 2.55, w: 5.25, h: 4.0, fontSize: 19, paraSpaceAfter: 14 });
  };
  await colBox(0.6, "Advantages", ["Early warning from anomalies and trends", "Detects dangerous sensor combinations", "Self-diagnosis of every sensor", "Km-range LoRa, no infrastructure", "Offline AI dashboard + OLED + alarms", "Low cost, expandable, explainable"], HEX.accent1, fa.FaCheckCircle);
  await colBox(6.8, "Disadvantages", ["MQ sensors are not gas-selective", "Need warm-up and periodic calibration", "MQ heaters draw about 2.5 W", "DHT11 / SW-420 have limited accuracy", "Not a certified safety device", "433 MHz power/bandwidth limits in India"], HEX.accent3, fa.FaTimesCircle);
  s.addNotes("Be honest about the limits: this is a decision-support demonstrator, not a certified detector.");

  // ============================================================ 20. Applications & benefits
  s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "Discussion" });
  s.addText("Applications and benefits", { placeholder: "title" });
  const apps = [[fa.FaGasPump, "LPG plants & gas godowns"], [fa.FaFlask, "Chemical & pharma units"], [fa.FaCogs, "Pump & compressor rooms"], [fa.FaWarehouse, "Warehouses & battery rooms"],
    [fa.FaHardHat, "Mines & tunnels"], [fa.FaSchool, "Labs & workshops"]];
  for (let i = 0; i < apps.length; i++) {
    const [Ic, t] = apps[i];
    const x = 0.6 + (i % 3) * 2.75, y = 1.5 + Math.floor(i / 3) * 2.6;
    card(s, x, y, 2.5, 2.3, C.background2, "app " + t);
    await circleIcon(s, Ic, x + 0.8, y + 0.3, 0.9, i % 2 ? HEX.accent2 : HEX.accent1, "app " + t);
    text(s, t, { x: x + 0.15, y: y + 1.35, w: 2.2, h: 0.8, fontSize: 15, bold: true, align: "center", color: C.text2 });
  }
  card(s, 9.0, 1.5, 3.7, 4.9, C.text2, "benefits");
  text(s, [{ text: "Benefits", options: { bold: true, fontSize: 20, color: C.accent2, breakLine: true } },
    ...["Safer workers", "Less downtime", "Fewer fires and losses", "Logged data for compliance", "Low installation cost"].map((t, i, a) => ({ text: t, options: { bullet: true, breakLine: i < a.length - 1 } }))],
    { x: 9.3, y: 1.75, w: 3.2, h: 4.4, fontSize: 16, color: C.background1, paraSpaceAfter: 8 });
  s.addNotes("Typical deployment sites and the business benefits.");

  // ============================================================ 21. Future scope
  s = pres.addSlide({ masterName: "AG_CONTENT", sectionTitle: "Discussion" });
  s.addText("Future scope", { placeholder: "title" });
  const fut = [[fa.FaBrain, "TinyML model", "Train on logged CSV data"], [fa.FaBroadcastTower, "Multi-node + LoRaWAN", "865 MHz, plant-wide map"], [fa.FaLock, "Security", "AES-encrypted packets"],
    [fa.FaCogs, "Auto action", "Exhaust fan, gas valve shut-off"], [fa.FaSolarPanel, "Solar TX", "Low-power sensors"]];
  s.addShape(pres.shapes.LINE, { x: 1.2, y: 3.35, w: 10.9, h: 0, line: { color: HEX.accent6, width: 2, dashType: "dash" }, objectName: "timeline" });
  for (let i = 0; i < fut.length; i++) {
    const [Ic, t, d] = fut[i];
    const x = 0.6 + i * 2.48;
    await circleIcon(s, Ic, x + 0.62, 2.8, 1.1, [HEX.accent1, HEX.accent5, HEX.accent4, HEX.accent2, HEX.accent3][i], "future " + t);
    text(s, t, { x, y: 4.15, w: 2.35, h: 0.5, fontSize: 17, bold: true, align: "center", color: C.text2 });
    text(s, d, { x, y: 4.7, w: 2.35, h: 0.8, fontSize: 14, align: "center" });
  }
  s.addNotes("Roadmap from the demonstrator to an industrial product.");

  // ============================================================ 22. Conclusion
  s = pres.addSlide({ masterName: "AG_DARK", sectionTitle: "Discussion" });
  s.addText("Conclusion", { placeholder: "title" });
  text(s, [
    { text: "Two ESP32s and two SX1278 Ra-02 modules deliver intelligent, wireless, offline-capable industrial air and machine monitoring.", options: { breakLine: true } },
    { text: " ", options: { breakLine: true } },
    { text: "Edge AI gives early warning, recognises dangerous combinations and reports its own sensor faults.", options: { breakLine: true } },
    { text: " ", options: { breakLine: true } },
    { text: "The receiver predicts threshold crossings and presents everything on an OLED and an AI dashboard.", options: {} },
  ], { x: 0.6, y: 1.6, w: 7.6, h: 4.5, fontSize: 20, color: C.background1 });
  s.addShape(pres.shapes.OVAL, { x: 8.9, y: 1.7, w: 3.6, h: 3.6, fill: { color: HEX.accent1 }, line: { color: HEX.accent1 }, objectName: "conclusion circle" });
  text(s, [{ text: String(SIM.first_warn - SIM.first_anom) + " s", options: { fontSize: 54, bold: true, breakLine: true, fontFace: THEME.headFontFace } }, { text: "earlier warning", options: { fontSize: 18 } }],
    { x: 8.9, y: 2.55, w: 3.6, h: 1.9, align: "center", color: C.background1 });
  s.addNotes("Summarise the contribution.");

  // ============================================================ 23. Thank you
  s = pres.addSlide({ masterName: "AG_TITLE", sectionTitle: "Discussion" });
  s.addText("Thank you", { placeholder: "title" });
  s.addText("Questions & live demo: http://192.168.4.1", { placeholder: "body" });
  s.addShape(pres.shapes.OVAL, { x: 9.7, y: 1.6, w: 3.0, h: 3.0, fill: { color: HEX.accent2 }, line: { color: HEX.accent2 }, objectName: "end circle" });
  s.addImage({ data: await icon(fa.FaShieldAlt), x: 10.45, y: 2.35, w: 1.5, h: 1.5, objectName: "end icon" });

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("deck written", OUT);
})();
