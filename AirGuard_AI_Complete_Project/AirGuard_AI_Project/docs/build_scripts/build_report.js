// Builds the AirGuard AI project report (.docx). Two-pass: node build_report.js [pages.json]
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType,
  HeadingLevel, PageBreak, Header, Footer, PageNumber, NumberFormat, BorderStyle, ShadingType,
  LevelFormat, PositionalTab, PositionalTabAlignment, PositionalTabRelativeTo, PositionalTabLeader,
  TabStopType, VerticalAlign, SectionType,
} = require("docx");

const ROOT = "/home/claude/AirGuard_AI_Project";
const FIG = path.join(ROOT, "docs/figures");
const DIMS = JSON.parse(fs.readFileSync(path.join(FIG, "dims.json")));
const PAGES = process.argv[2] && fs.existsSync(process.argv[2]) ? JSON.parse(fs.readFileSync(process.argv[2])) : {};
const SIM = JSON.parse(fs.readFileSync(path.join(FIG, "sim_results.json")));
const TITLE = "AirGuard AI: AI-Enabled Industrial Air Quality and Machine Health Monitoring System using ESP32 and LoRa (SX1278 Ra-02)";
const SHORT = "AirGuard AI - Industrial Air Quality Monitoring with ESP32 & LoRa";
const TW = 8306; // text width DXA (A4, 1.5" left + 1" right)
const FONT = "Times New Roman";

// ------------------------------------------------------------------ helpers
let body = [];
const toc = [];      // {level, text}
const lof = [];      // figure captions
const lot = [];      // table captions
let ch = 0, figN = 0, tabN = 0, eqN = 0, listInst = 0;

function runs(text, base = {}) {
  // **bold** and *italic* inline markup
  const out = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    const t = m[0];
    if (t.startsWith("**")) out.push(new TextRun({ text: t.slice(2, -2), bold: true, ...base }));
    else out.push(new TextRun({ text: t.slice(1, -1), italics: true, ...base }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...base }));
  return out;
}
const P = (t, o = {}) => body.push(new Paragraph({ children: runs(t), alignment: AlignmentType.JUSTIFIED, spacing: { after: 120, line: 360 }, ...o }));
function chapter(title) {
  ch++; figN = 0; tabN = 0; eqN = 0;
  toc.push({ level: 1, text: `${ch}  ${title}`, key: `CH${ch}` });
  body.push(new Paragraph({
    heading: HeadingLevel.HEADING_1, pageBreakBefore: true, alignment: AlignmentType.CENTER, spacing: { after: 360 },
    children: [new TextRun({ text: `CHAPTER ${ch}` }), new TextRun({ text: title.toUpperCase(), break: 1 })],
  }));
}
function unnumbered(title, key) {
  toc.push({ level: 1, text: title, key });
  body.push(new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, alignment: AlignmentType.CENTER, spacing: { after: 360 },
    children: [new TextRun({ text: title.toUpperCase() })] }));
}
let h2n = 0, h3n = 0;
function H2(t) { h2n = (toc.filter(x => x.level === 2 && x.ch === ch).length) + 1; h3n = 0; const s = `${ch}.${h2n} ${t}`; toc.push({ level: 2, text: s, ch, key: s }); body.push(new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 240, after: 120 }, keepNext: true, children: [new TextRun(s)] })); }
function H3(t) { h3n++; const s = `${ch}.${h2n}.${h3n} ${t}`; body.push(new Paragraph({ heading: HeadingLevel.HEADING_3, spacing: { before: 180, after: 80 }, keepNext: true, children: [new TextRun(s)] })); }
function bullets(items, ref = "bul") {
  const inst = ++listInst;
  items.forEach(t => body.push(new Paragraph({ children: runs(t), numbering: { reference: ref, level: 0, instance: inst }, alignment: AlignmentType.JUSTIFIED, spacing: { after: 60, line: 340 } })));
}
const numbered = items => bullets(items, "num");
function eq(t) { eqN++; t = t.replace(/ x /g, " \u00d7 ").replace(/ - /g, " \u2212 ").replace(/\(-/g, "(\u2212");
  body.push(new Paragraph({ alignment: AlignmentType.LEFT, indent: { left: 720 }, spacing: { before: 60, after: 120 },
  children: [new TextRun({ text: t, italics: true }), new TextRun({ text: `\t(${ch}.${eqN})` })],
  tabStops: [{ type: TabStopType.RIGHT, position: TW }] })); }
function fig(file, caption, widthPx = 560) {
  figN++;
  const [w, h] = DIMS[file];
  let W = widthPx, H = Math.round(h * W / w);
  if (H > 760) { H = 760; W = Math.round(w * H / h); }
  const cap = `Figure ${ch}.${figN}: ${caption}`;
  lof.push(cap);
  body.push(new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 60 },
    children: [new ImageRun({ type: "png", data: fs.readFileSync(path.join(FIG, file)), transformation: { width: W, height: H },
      altText: { title: caption, description: caption, name: file } })] }));
  body.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: cap, bold: true, size: 22 })] }));
}
const border = { style: BorderStyle.SINGLE, size: 4, color: "7F8C99" };
const borders = { top: border, bottom: border, left: border, right: border };
function table(caption, headers, rows, widths) {
  tabN++;
  const cap = `Table ${ch}.${tabN}: ${caption}`;
  lot.push(cap);
  const sum = widths.reduce((a, b) => a + b, 0);
  const W = widths.map(x => Math.round(x / sum * TW));
  W[W.length - 1] += TW - W.reduce((a, b) => a + b, 0);
  body.push(new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 160, after: 80 }, children: [new TextRun({ text: cap, bold: true, size: 22 })] }));
  const cell = (t, i, head) => new TableCell({
    borders, width: { size: W[i], type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER,
    shading: head ? { fill: "1F3B57", type: ShadingType.CLEAR, color: "auto" } : undefined,
    margins: { top: 50, bottom: 50, left: 90, right: 90 },
    children: String(t).split("\n").map(line => new Paragraph({ spacing: { after: 0, line: 260 }, children: runs(line, head ? { bold: true, color: "FFFFFF", size: 20 } : { size: 20 }) })),
  });
  body.push(new Table({
    width: { size: TW, type: WidthType.DXA }, columnWidths: W,
    rows: [new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, i, true)) }),
      ...rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((c, i) => {
        const tc = cell(c, i, false);
        return tc; }) }))],
  }));
  body.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
}
function code(file, title) {
  const lines = fs.readFileSync(file, "utf8").replace(/\t/g, "  ").split("\n");
  H2(title);
  lines.forEach(l => body.push(new Paragraph({ spacing: { after: 0, line: 220, lineRule: "exact" },
    children: [new TextRun({ text: l.length ? l : " ", font: "Consolas", size: 15 })] })));
}
const pb = () => body.push(new Paragraph({ children: [new PageBreak()] }));
const pageOf = key => (PAGES[key] !== undefined ? String(PAGES[key]) : "00");
function tocLine(text, key, level) {
  return new Paragraph({ spacing: { after: level === 1 ? 80 : 30, before: level === 1 ? 80 : 0 }, indent: { left: level === 1 ? 0 : 400 },
    tabStops: [{ type: TabStopType.RIGHT, position: TW - 10, leader: "dot" }],
    children: [new TextRun({ text, bold: level === 1, size: level === 1 ? 23 : 22 }), new TextRun({ text: "\t" + pageOf(key), bold: level === 1, size: 22 })] });
}

// ================================================================== CONTENT
// ---------------- Chapter 1
chapter("Introduction");
H2("Background");
P("Industrial plants such as chemical units, refineries, paint shops, foundries, pharmaceutical factories, LPG bottling plants and textile mills release a wide mix of gases and vapours into the working environment. Carbon dioxide, ammonia, smoke, liquefied petroleum gas (LPG), methane, hydrogen, alcohol and solvent vapours are routinely present, and any of them can accumulate quickly when ventilation fails, a valve leaks or a process goes out of control. At the same time, the rotating machinery in these plants - pumps, compressors, blowers and motors - is itself a source of risk: abnormal vibration is often the first sign of a failing bearing, a loose mounting or a cracked pipeline, and a mechanical failure next to a gas leak can provide the spark that turns a leak into a fire or explosion.");
P("India has a painful history of industrial gas disasters. The Bhopal gas tragedy of 1984, caused by the release of methyl isocyanate, remains the world's worst industrial accident, and the styrene vapour leak at the LG Polymers plant in Visakhapatnam in May 2020 showed that such events still happen in modern facilities. In both cases the time between the start of the release and the first effective warning was critical. Many small and medium enterprises still rely on manual inspection, the human nose, or a single fixed-threshold gas alarm that only sounds when the concentration is already dangerous.");
P("The Internet of Things (IoT) and low-cost embedded processors now make it possible to build a monitoring system that does far more than compare a reading with a limit. A modern microcontroller such as the ESP32 can read several sensors, learn what *normal* looks like for its location, detect unusual patterns, estimate a risk score, check whether its own sensors are still working, and send all of this information over a long-range radio link to a control room. This project, named **AirGuard AI**, applies these ideas to industrial air quality and machine health monitoring.");
H2("Need for an AI-Based Industrial Air Quality Monitor");
P("Conventional gas detectors work on fixed thresholds. They are simple and reliable, but they have three important weaknesses. First, they react late: an alarm set at 10 % of the lower explosive limit (LEL) of LPG only sounds after a significant amount of gas has escaped. Second, they cannot tell the difference between a slow natural drift and a sudden abnormal rise, so the threshold must be set high to avoid false alarms. Third, a failed sensor often looks exactly like clean air - a broken wire or a burnt-out heater gives a low reading, and the operator believes the area is safe.");
P("An AI-assisted monitor addresses these weaknesses. By learning the baseline of each sensor and measuring how far the current reading deviates from it (a statistical z-score), the system can raise an early warning long before an absolute limit is reached. By combining several sensors in a risk model, it can recognise dangerous *combinations* - for example combustible gas together with smoke, or a gas leak next to a strongly vibrating machine. By supervising the sensor signals for open circuits, saturation and frozen readings, it can report malfunctions instead of silently giving wrong data. And by projecting the current trend forward, the receiver can predict how many minutes remain before a threshold is crossed.");
P("Communication is the other key requirement. Industrial sites are large, full of steel structures and electrically noisy, and Wi-Fi coverage is often poor or deliberately restricted on the plant floor. LoRa (Long Range) radio, implemented here with the Semtech SX1278 based Ai-Thinker Ra-02 module, offers kilometre-range links at very low power without any network infrastructure, which makes it well suited to linking a sensor node on the plant floor with a receiver in the control room.");
H2("Problem Statement");
P("To design and implement a low-cost, wireless, AI-enabled monitoring system that continuously measures air quality (MQ-135), combustible gas (MQ-2), alcohol/solvent vapour (MQ-3), machine vibration (SW-420), temperature and humidity (DHT11) in an industrial area; detects malfunctions and threats using on-device artificial intelligence; transmits the data over a LoRa (SX1278 Ra-02) link; and alerts the operator at a receiver unit through a 0.96-inch OLED display, an audible/visual alarm and an AI-enabled web dashboard.");
H2("Objectives");
numbered([
  "To interface MQ-135, MQ-2, MQ-3, SW-420 vibration and DHT11 sensors with an ESP32 transmitter and convert their signals into engineering units (ppm, mg/L, pulses per second, degrees Celsius and % RH).",
  "To compensate the MQ gas sensors for temperature and humidity using the DHT11 readings.",
  "To implement edge AI on the transmitter: adaptive baseline learning, z-score anomaly detection, trend analysis, a logistic risk-scoring model and a rule-based threat classifier.",
  "To detect sensor malfunctions automatically - open circuit, saturation, frozen sensor, stuck vibration output and DHT11 failure.",
  "To transmit a compact, checksum-protected 66-byte data packet over a LoRa SX1278 Ra-02 link with adaptive reporting.",
  "To build a receiver that shows the live values on a 0.96-inch SSD1306 I2C OLED, raises local alarms, detects link loss and predicts the time remaining before a threshold is crossed.",
  "To host an AI web dashboard on the receiver with live charts, forecasting, AI insights, recommended actions, sensor health and an event log that works on any phone or PC without internet access.",
  "To document the complete design, cost, advantages, disadvantages and future scope of the system.",
]);
H2("Scope of the Project");
P("The project covers the complete design of one transmitter (sensor) node and one receiver (gateway) node, their firmware, the web dashboard and the documentation. The system is intended as an early-warning and condition-monitoring tool for industrial areas, workshops, laboratories, warehouses and similar environments. It is a demonstrator and decision-support tool: it is **not** a certified safety instrumented system and does not replace certified gas detectors required by law in hazardous areas. The architecture, however, is designed so that it can be extended to multiple transmitter nodes, certified sensors and cloud connectivity.");
H2("Organisation of the Report");
P("Chapter 2 reviews the literature and existing approaches. Chapter 3 compares the existing and proposed systems. Chapter 4 presents the overall system architecture and the data packet design. Chapter 5 describes every hardware component and the wiring. Chapter 6 explains the software, the LoRa configuration and the AI algorithms in detail. Chapter 7 covers the OLED user interface and the web dashboard. Chapter 8 gives the step-by-step implementation and calibration procedure. Chapter 9 presents the test plan and results. Chapter 10 discusses advantages, disadvantages, benefits and applications, Chapter 11 the cost estimate, Chapter 12 the future scope and Chapter 13 the conclusion. The complete source code is listed in the appendices.");

// ---------------- Chapter 2
chapter("Literature Survey");
H2("Industrial Air Pollution and Exposure Limits");
P("Occupational exposure to gases is regulated in India mainly through the Factories Act, 1948 and the rules framed under it by the states, which require employers to keep the workplace free of harmful fumes and to provide adequate ventilation. Internationally, organisations such as the US Occupational Safety and Health Administration (OSHA) and the National Institute for Occupational Safety and Health (NIOSH) publish permissible exposure limits, and the World Health Organization (WHO) publishes air quality guidelines for the general population. For combustible gases the relevant reference is the lower explosive limit (LEL); for LPG this is roughly 1.8 to 2.1 % by volume, and industrial gas detectors commonly use alarm levels of 10 % and 20 % of LEL. These references guided the threshold values chosen in this project (Chapter 6).");
H2("Metal-Oxide Gas Sensors");
P("The MQ series of metal-oxide semiconductor (MOS) sensors manufactured by Hanwei Electronics are widely used in low-cost gas monitoring. Each sensor contains a tin-dioxide (SnO2) sensing layer heated to a few hundred degrees Celsius. In clean air the layer has a high resistance; reducing gases lower the resistance. The manufacturer datasheets give the sensitivity curves as the ratio Rs/R0 (sensor resistance in gas divided by resistance in clean air) against concentration on a log-log scale, which is accurately approximated by a power law. The datasheets also show that Rs depends on temperature and humidity, which is why many studies combine MQ sensors with a temperature/humidity sensor for compensation. Known limitations of MOS sensors are cross-sensitivity to several gases, the need for pre-heating (burn-in), slow drift with age and the need for individual calibration.");
H2("Wireless Technologies for Industrial Monitoring");
P("Many IoT air quality monitors in the literature use Wi-Fi to upload data to a cloud platform. Wi-Fi offers high data rates, but its range is limited to tens of metres indoors, it consumes considerable power, and it depends on an access point that may be absent or restricted on a plant floor. ZigBee (IEEE 802.15.4) offers mesh networking but with similar short range per hop. GSM/GPRS and NB-IoT offer wide coverage but need a SIM card, a subscription and operator coverage.");
P("LoRa is a chirp spread-spectrum modulation developed by Semtech for low-power wide-area networks. Augustin et al. (2016) studied LoRa and LoRaWAN in detail and showed how the spreading factor trades data rate for sensitivity and range; Centenaro et al. (2016) analysed long-range unlicensed-band technologies for IoT and smart-city scenarios. Both studies confirm that LoRa links of several kilometres are achievable with milliwatt-level power and that LoRa is robust against interference, which is valuable in electrically noisy industrial environments. Point-to-point LoRa (without the LoRaWAN network layer) is commonly used in projects where a private, infrastructure-free link between a sensor and a gateway is enough, as in this project.");
H2("Anomaly Detection and Forecasting");
P("Anomaly detection is the identification of observations that deviate significantly from expected behaviour. Chandola, Banerjee and Kumar (2009) classify the techniques into statistical, classification-based, nearest-neighbour, clustering and information-theoretic methods. Statistical methods are the most suitable for microcontrollers because they need very little memory. The exponentially weighted moving average (EWMA), introduced for control charts by Roberts (1959), gives a running estimate of the mean that adapts to slow changes; extending it to an exponentially weighted variance gives a running standard deviation, so every new sample can be converted into a z-score. Holt's linear exponential smoothing (Holt, 1957; republished 2004) models a level and a trend and is a light-weight method for short-term forecasting, used here in the dashboard.");
H2("TinyML and Edge AI on Microcontrollers");
P("Running machine-learning inference directly on microcontrollers (often called TinyML) reduces latency, network traffic and dependence on the cloud. Neural networks can be deployed on the ESP32, but they require a labelled training dataset recorded with the real sensors in the real environment. For a first deployment without such a dataset, light-weight statistical learning (baseline learning and z-scores), a logistic risk model with engineered features, and expert rules provide transparent, explainable decisions that operators can trust. The firmware in this project therefore uses these methods, and it also prints every sample as CSV so that a dataset can be collected for training a neural model in future (Chapter 12).");
H2("Summary of the Survey and Research Gap");
table("Summary of approaches found in the literature", ["Approach", "Strengths", "Limitations"], [
  ["Fixed-threshold gas detector", "Simple, certified, reliable", "Late warning, no trend, failed sensor looks like clean air"],
  ["Wi-Fi IoT monitor + cloud", "Easy dashboards, remote access", "Short range, needs router and internet, higher power"],
  ["GSM / SMS alert system", "Wide coverage", "Recurring cost, latency, needs operator network"],
  ["ZigBee sensor network", "Mesh, low power", "Short range per hop, more complex"],
  ["Cloud machine learning", "Powerful models", "Needs connectivity and data; latency"],
  ["**Proposed: LoRa + edge AI**", "Long range, no infrastructure, early warning, fault detection, local dashboard", "MQ sensor accuracy limits; not a certified safety device"],
], [2.2, 2.6, 3.2]);
P("The survey shows a gap for a low-cost system that combines (i) multi-gas and vibration sensing, (ii) on-device intelligence for early warning and sensor self-diagnosis, (iii) an infrastructure-free long-range link and (iv) a local AI dashboard that works without internet. AirGuard AI is designed to fill this gap.");

// ---------------- Chapter 3
chapter("Existing System and Proposed System");
H2("Existing System");
P("In many small and medium industries the existing practice consists of one or more stand-alone gas detectors mounted on walls, each with a local buzzer, and periodic manual inspection of machinery by maintenance staff. The detectors are not connected to each other or to the control room; the alarm is heard only by people nearby. Vibration problems are detected only when a worker notices unusual noise or during scheduled maintenance.");
H3("Drawbacks of the existing system");
bullets([
  "Alarms are local; supervisors in the control room are not informed.",
  "Fixed thresholds give late warning and cannot recognise unusual trends.",
  "No automatic self-test: a disconnected or dead sensor goes unnoticed.",
  "No data logging, so incidents cannot be analysed afterwards.",
  "Gas and machine condition are monitored separately, so dangerous combinations are not recognised.",
  "Wi-Fi based upgrades suffer from poor coverage on large plant floors.",
]);
H2("Proposed System");
P("The proposed AirGuard AI system consists of a battery- or mains-powered transmitter node placed in the area to be monitored and a receiver node placed in the control room. The transmitter measures five physical quantities (three gas channels, vibration and temperature/humidity), runs the AI engine, drives a local alarm and sends a compact packet to the receiver over LoRa. The receiver displays the data on an OLED, sounds an alarm, predicts threshold crossings, detects a lost link and serves a rich AI dashboard over its own Wi-Fi access point.");
H3("Features of the proposed system");
bullets([
  "Five sensing channels: MQ-135, MQ-2, MQ-3, SW-420 and DHT11.",
  "Temperature/humidity compensation of the gas sensors.",
  "Edge AI: baseline learning, z-score anomalies, rate-of-rise, logistic risk score and threat classification.",
  "Self-diagnosis of every sensor with explicit fault codes.",
  "LoRa SX1278 Ra-02 link with private sync word, CRC and application checksum.",
  "Receiver with 0.96-inch OLED, buzzer, LEDs, mute button, link-loss alarm and predictive alerts.",
  "Self-hosted web dashboard with charts, forecasts, insights, sensor health and event log - no internet required.",
]);
table("Comparison of existing and proposed systems", ["Parameter", "Existing system", "Proposed AirGuard AI"], [
  ["Sensing", "Usually one gas", "3 gases + vibration + temp/humidity"],
  ["Decision logic", "Fixed threshold", "AI: baseline, z-score, trend, risk model, rules"],
  ["Early warning", "No", "Yes - anomaly and forecast before limit"],
  ["Sensor fault detection", "No", "Open, saturated, frozen, stuck, DHT failure"],
  ["Communication", "None / wired", "LoRa wireless, 1-3 km class"],
  ["Remote display", "No", "OLED + web dashboard"],
  ["Data logging", "No", "History, event log, CSV over USB"],
  ["Infrastructure needed", "-", "None (own Wi-Fi access point)"],
  ["Approximate cost", "Rs. 2,000-8,000 per detector", "About Rs. 4,000 for a TX + RX pair"],
], [2.2, 2.6, 3.2]);

// ---------------- Chapter 4
chapter("System Design and Architecture");
H2("Overall Block Diagram");
P("Figure 4.1 shows the overall architecture. The system is divided into a transmitter (TX) node on the plant floor and a receiver (RX) node in the control room, connected by a point-to-point LoRa link at 433 MHz.");
fig("fig_block_diagram.png", "Overall block diagram of AirGuard AI");
H2("Working Principle");
P("When the transmitter is powered on, the heaters of the three MQ sensors begin to warm up. For the first 120 seconds the node reports a WARM-UP status. After warm-up it either loads the sensor calibration (the clean-air resistance R0 of each sensor) from the ESP32's non-volatile flash, or - on the first run or when the BOOT button is held during power-on - measures R0 in clean air and saves it.");
P("From then on, once per second the transmitter reads every sensor, converts the readings into concentrations using the datasheet curves and the DHT11 compensation, and passes the values through the AI engine. The AI engine updates the learned baseline of each channel, computes z-scores, estimates the rate of rise, calculates a risk score between 0 and 100 %, classifies threats and checks every sensor for malfunction. The overall status is NORMAL, WARNING, DANGER or SENSOR FAULT. The local buzzer and LEDs show this status immediately.");
P("The transmitter sends a LoRa packet every 5 seconds while the status is normal and every 3 seconds when something is wrong; a change of status is sent at once. The receiver validates each packet, stores it in a history buffer, recalculates the trend of each gas over the last two minutes and predicts if and when a threshold will be crossed. It updates the OLED four times per second, drives its own alarm, and answers requests from the web dashboard. If no packet arrives for 20 seconds the receiver declares LINK LOST, because an unmonitored area must itself be treated as a hazard.");
H2("AI Processing Pipeline");
fig("fig_ai_pipeline.png", "AI processing pipeline distributed across TX, RX and dashboard");
P("The intelligence is deliberately distributed. Time-critical decisions (anomaly detection, risk, threat classification and fault detection) run on the transmitter so that the local alarm works even if the radio link fails. Predictive analysis, which benefits from a longer history, runs on the receiver. Presentation-level intelligence - forecasting tiles, natural-language insights and recommended actions - runs in the browser.");
H2("Data Packet Design");
P("Both nodes share the header file airguard_packet.h, which defines the packet structure, the radio settings and the alert and fault codes. The structure is packed (no padding) so that it has exactly the same layout on both ESP32s. At 66 bytes it is small enough to keep the LoRa air-time short.");
table("Structure of the 66-byte AgPacket", ["Field", "Type", "Bytes", "Description"], [
  ["magic", "uint16", "2", "Signature 0xA16A - rejects foreign packets"],
  ["version", "uint8", "1", "Protocol version (3)"],
  ["nodeId", "uint8", "1", "Transmitter number (multi-node ready)"],
  ["seq", "uint32", "4", "Packet counter - used for loss estimation"],
  ["uptimeS", "uint32", "4", "TX uptime in seconds"],
  ["mq135ppm, mq2ppm, mq3mgL", "float x3", "12", "Gas concentrations"],
  ["vibIndex", "float", "4", "Vibration pulses per second"],
  ["tempC, humidity", "float x2", "8", "DHT11 readings"],
  ["z135, z2, z3, zVib", "float x4", "16", "AI z-scores per channel"],
  ["riskPct, status", "uint8 x2", "2", "AI risk 0-100 %, overall status"],
  ["alertFlags, faultFlags", "uint16 x2", "4", "Threat and malfunction bit-masks"],
  ["raw135, raw2, raw3", "uint16 x3", "6", "Raw ADC values for diagnostics"],
  ["checksum", "uint16", "2", "Position-weighted checksum"],
], [2.6, 1.2, 0.8, 3.6]);
table("Threat (alert) codes generated by the AI", ["Bit", "Alert", "Condition"], [
  ["0", "POOR AIR", "MQ-135 >= 1000 ppm"], ["1", "GAS LEAK", "MQ-2 >= 1000 ppm (about 5 % LEL of LPG)"],
  ["2", "SOLVENT VAPOUR", "MQ-3 >= 0.5 mg/L"], ["3", "HIGH VIBRATION", "SW-420 >= 15 pulses/s"],
  ["4", "RAPID RISE", "Least-squares slope above channel limit"], ["5", "AI ANOMALY", "|z| > 4 for 3 consecutive samples"],
  ["6", "FIRE RISK", "Gas leak with poor air (smoke) or high temperature"], ["7", "STRUCTURAL / IGNITION RISK", "Gas leak with high vibration"],
  ["8", "SENSOR FAULT", "Any fault flag set"], ["9", "HIGH TEMPERATURE", "DHT11 >= 40 C"], ["10", "HUMIDITY", "Outside 20-85 % RH"],
], [0.6, 2.4, 5.0]);
table("Sensor malfunction (fault) codes", ["Bit", "Fault", "Detection rule"], [
  ["0/3/6", "MQ open circuit", "ADC pin below 30 mV for 5 samples"],
  ["1/4/7", "MQ saturated", "ADC pin above 3150 mV for 10 samples"],
  ["2/5/8", "MQ frozen", "Variation below 3 mV for 120 s"],
  ["9", "Vibration stuck", "Output active for 30 s with no edges"],
  ["10", "Warm-up", "First 120 s after power-on"],
  ["11", "DHT11 failure", "3 failed or implausible readings"],
], [1.0, 2.2, 4.8]);
H2("Status Logic");
P("The overall status is decided with a fixed priority. DANGER has the highest priority and is set when any channel exceeds its danger limit, when the risk score reaches 75 % or when a fire or structural/ignition risk is recognised. SENSOR FAULT comes next, because a node with an unreliable sensor cannot guarantee safety. WARNING is set for any other active alert or a risk score of 40 % or more. Otherwise the status is NORMAL.");

// ---------------- Chapter 5
chapter("Hardware Description");
P("This chapter describes each hardware component, its specifications and its role in the system. Specifications are taken from the respective manufacturer datasheets.");
H2("ESP32 Development Board");
P("The ESP32-WROOM-32 module from Espressif Systems is used in both nodes on a DevKit V1 board. It contains a dual-core Xtensa LX6 processor running at up to 240 MHz, 520 KB of SRAM, 4 MB of flash, integrated Wi-Fi and Bluetooth, two 12-bit SAR ADCs, hardware SPI and I2C controllers and many general-purpose I/O pins. Its processing power and floating-point support make it suitable for running the AI calculations in real time, and its integrated Wi-Fi allows the receiver to host the dashboard.");
table("ESP32 DevKit V1 specifications", ["Parameter", "Value"], [
  ["Processor", "Dual-core Xtensa LX6, up to 240 MHz"], ["Memory", "520 KB SRAM, 4 MB flash"],
  ["Wireless", "Wi-Fi 802.11 b/g/n, Bluetooth 4.2 / BLE"], ["ADC", "2 x 12-bit SAR ADC, up to 18 channels"],
  ["Interfaces", "SPI, I2C, UART, PWM, touch"], ["Operating voltage", "3.3 V (5 V via USB / VIN)"],
  ["Used in project", "TX: sensing + edge AI; RX: gateway + OLED + web server"],
], [3, 5]);
P("An important design rule is that only ADC1 pins (GPIO 32 to 39) are used for the gas sensors, because ADC2 cannot be read while the Wi-Fi radio is active and several ADC2 pins are boot-strapping pins.");
H2("SX1278 LoRa Module (Ai-Thinker Ra-02)");
P("The Ra-02 module from Ai-Thinker is built around the Semtech SX1278 transceiver and operates in the 410-525 MHz range, typically at 433 MHz. It communicates with the ESP32 over SPI and uses the DIO0 pin to signal transmit-done and receive-done events. The module is powered from 3.3 V only - connecting it to 5 V destroys it - and it must never transmit without an antenna connected.");
table("SX1278 Ra-02 specifications", ["Parameter", "Value"], [
  ["Chip", "Semtech SX1278"], ["Frequency", "410-525 MHz (433 MHz used)"], ["Modulation", "LoRa spread spectrum / FSK"],
  ["Max. output power", "+20 dBm (set to 10 dBm in this project)"], ["Sensitivity", "about -123 dBm at SF7/125 kHz, down to -148 dBm"],
  ["Interface", "SPI + DIO0 interrupt"], ["Supply", "1.8-3.7 V (3.3 V used)"], ["Antenna", "IPEX connector / spring antenna"],
], [3, 5]);
H2("MQ-135 Air Quality Sensor");
P("The MQ-135 is sensitive to ammonia, nitrogen oxides, benzene, alcohol, smoke and carbon dioxide, which makes it a good general indicator of air quality. In this project its output is expressed as a CO2-equivalent concentration in ppm, using the curve a = 110.47, b = -2.862 with a 400 ppm atmospheric baseline. A reading above 1000 ppm indicates poor ventilation or contamination.");
H2("MQ-2 Combustible Gas Sensor");
P("The MQ-2 responds to LPG, propane, methane, hydrogen, alcohol and smoke over roughly 200-10,000 ppm. It is the primary gas-leak sensor of the system. Readings are expressed as LPG-equivalent ppm using the curve a = 574.25, b = -2.222. The warning and danger limits are set at 1000 ppm and 2100 ppm (about 5 % and 10 % of the LEL of LPG).");
H2("MQ-3 Alcohol / Solvent Vapour Sensor");
P("The MQ-3 has high sensitivity to alcohol and lower sensitivity to benzine, and is used here to detect alcohol and solvent vapours from cleaning, painting and printing processes. Its output is expressed in mg/L using the curve a = 0.3934, b = -1.504, with limits of 0.5 mg/L (warning) and 1.5 mg/L (danger).");
table("MQ sensor characteristics", ["Parameter", "MQ-135", "MQ-2", "MQ-3"], [
  ["Main target", "CO2/NH3/smoke/VOC", "LPG/methane/H2/smoke", "Alcohol / solvent"],
  ["Heater voltage", "5 V", "5 V", "5 V"], ["Heater power", "< 800 mW", "< 800 mW", "< 750 mW"],
  ["Rs/R0 in clean air", "3.6", "9.83", "60"], ["Curve (a, b)", "110.47, -2.862", "574.25, -2.222", "0.3934, -1.504"],
  ["Warning / danger", "1000 / 2000 ppm", "1000 / 2100 ppm", "0.5 / 1.5 mg/L"], ["ESP32 pin", "GPIO 34", "GPIO 35", "GPIO 32"],
], [2.2, 2, 2, 2]);
fig("fig_mq_curves.png", "Power-law sensitivity curves of the MQ sensors used in the firmware", 480);
H2("SW-420 Vibration Sensor");
P("The SW-420 module combines a normally-closed spring vibration switch with an LM393 comparator and an adjustable potentiometer. When the module is shaken the switch opens and closes rapidly and the digital output toggles. The ESP32 counts these edges with a hardware interrupt (with a 2 ms software debounce) and reports the number of pulses per second as the vibration index. A healthy machine produces a low, steady index; a failing bearing or loose mounting produces a high or irregular index. Warning and danger levels are 15 and 40 pulses per second and can be tuned with the potentiometer and in the firmware.");
H2("DHT11 Temperature and Humidity Sensor");
P("The DHT11 provides calibrated digital temperature (0-50 C, +/-2 C) and relative humidity (20-90 % RH, +/-5 %) readings over a single-wire protocol. It serves two purposes: it detects heat stress and abnormal humidity in the work area, and it supplies the inputs for the temperature/humidity compensation of the MQ sensors. A 10 kOhm pull-up resistor is connected between the data pin and 3.3 V.");
H2("0.96-inch SSD1306 OLED Display");
P("The receiver uses a 0.96-inch monochrome OLED with 128 x 64 pixels driven by the SSD1306 controller over I2C (address 0x3C). OLEDs need no backlight, have high contrast and wide viewing angles, and are readable in a control room. The display is connected to GPIO 21 (SDA) and GPIO 22 (SCL).");
H2("Alarm Devices, Button and Power Supply");
P("Each node has a buzzer driven through an NPN transistor (for example BC547 with a 1 kOhm base resistor), a red LED and a green LED with 220 Ohm resistors. The BOOT button (GPIO 0) is reused: on the transmitter, holding it during power-on forces recalibration; on the receiver, a short press changes the OLED page and a long press mutes the alarm for 10 minutes.");
P("The three MQ heaters together draw up to about 450-500 mA at 5 V, so the transmitter needs a 5 V / 2 A adapter rather than a laptop USB port. The receiver needs about 250 mA and can be powered from any 5 V / 1 A USB adapter.");
H2("Voltage Divider Design for the MQ Outputs");
P("The analog output of an MQ module can rise to 5 V, while the ESP32 ADC accepts at most 3.3 V. A resistive divider with R1 = 10 kOhm and R2 = 20 kOhm scales the output by 2/3:");
eq("V_ADC = V_AO x R2 / (R1 + R2) = V_AO x 20k / 30k = 0.667 x V_AO");
P("A 5 V output therefore becomes 3.33 V at the ADC pin. The firmware multiplies the measured voltage by 1.5 (DIVIDER_RATIO) to recover the module output voltage.");
H2("Wiring of the Transmitter and Receiver");
fig("fig_tx_wiring.png", "Wiring diagram of the transmitter node");
table("Transmitter pin connections", ["Device", "Device pin", "ESP32 pin", "Note"], [
  ["MQ-135", "AO", "GPIO 34", "via 10k/20k divider"], ["MQ-2", "AO", "GPIO 35", "via 10k/20k divider"], ["MQ-3", "AO", "GPIO 32", "via 10k/20k divider"],
  ["MQ-135/2/3", "VCC / GND", "VIN (5 V) / GND", "2 A supply"], ["SW-420", "DO / VCC", "GPIO 27 / 3V3", "interrupt input"],
  ["DHT11", "DATA / VCC", "GPIO 4 / 3V3", "10k pull-up"], ["SX1278 Ra-02", "SCK / MISO / MOSI", "GPIO 18 / 19 / 23", "SPI"],
  ["SX1278 Ra-02", "NSS / RST / DIO0", "GPIO 5 / 14 / 2", "3.3 V supply only"], ["Buzzer", "+", "GPIO 25", "NPN driver"],
  ["Red / Green LED", "Anode", "GPIO 26 / GPIO 13", "220 Ohm"],
], [2, 2, 2.2, 2]);
fig("fig_rx_wiring.png", "Wiring diagram of the receiver node");
table("Receiver pin connections", ["Device", "Device pin", "ESP32 pin", "Note"], [
  ["OLED SSD1306", "SDA / SCL", "GPIO 21 / 22", "I2C, address 0x3C"], ["OLED SSD1306", "VCC / GND", "3V3 / GND", ""],
  ["SX1278 Ra-02", "SCK / MISO / MOSI", "GPIO 18 / 19 / 23", "SPI"], ["SX1278 Ra-02", "NSS / RST / DIO0", "GPIO 5 / 14 / 2", "3.3 V only"],
  ["Buzzer", "+", "GPIO 25", "NPN driver"], ["Red / Green LED", "Anode", "GPIO 26 / GPIO 13", "220 Ohm"],
  ["Button", "BOOT", "GPIO 0", "page / mute"],
], [2, 2, 2.2, 2]);

// ---------------- Chapter 6
chapter("Software Design and AI Algorithms");
H2("Development Environment");
P("The firmware is written in C++ using the Arduino framework for the ESP32 (board package \"esp32\" by Espressif, version 2.0.x or 3.x). Both sketches were compiled successfully for the ESP32 Dev Module with Arduino-ESP32 2.0.9 and no compiler warnings. The required libraries are listed in Table 6.1; WiFi, WebServer, ESPmDNS, SPI, Wire and Preferences are part of the board package.");
table("Software tools and libraries", ["Item", "Purpose", "Used in"], [
  ["Arduino IDE 2.x / arduino-cli", "Editing, compiling, uploading", "TX, RX"], ["esp32 board package (Espressif)", "ESP32 core, WiFi, WebServer, Preferences", "TX, RX"],
  ["LoRa (Sandeep Mistry)", "SX1278 driver", "TX, RX"], ["DHT sensor library (Adafruit)", "DHT11 driver", "TX"],
  ["Adafruit Unified Sensor", "Dependency of DHT library", "TX"], ["Adafruit SSD1306 + GFX + BusIO", "OLED driver and graphics", "RX"],
  ["HTML5 / CSS / JavaScript", "Self-hosted AI dashboard (no external CDN)", "RX"], ["Python (optional)", "Re-embedding dashboard, data analysis", "PC"],
], [3, 3.6, 1.4]);
H2("LoRa Radio Configuration");
P("Both nodes must use identical radio parameters, which are defined once in airguard_packet.h: carrier frequency 433 MHz, spreading factor 7, bandwidth 125 kHz, coding rate 4/5, private sync word 0x3A, hardware CRC enabled and transmit power 10 dBm. The private sync word makes the receiver ignore LoRa traffic from other networks, and the application checksum, magic number and version field reject any remaining foreign or corrupted frames.");
H3("Air-time calculation");
P("The time on air of a LoRa packet follows from the Semtech formula. With SF = 7 and BW = 125 kHz the symbol time is:");
eq("T_sym = 2^SF / BW = 128 / 125000 = 1.024 ms");
P("The preamble of 8 symbols takes (8 + 4.25) x 1.024 = 12.5 ms. For a 66-byte payload with explicit header, CRC on and coding rate 4/5, the number of payload symbols is:");
eq("N = 8 + ceil((8 x 66 - 4 x 7 + 28 + 16) / (4 x 7)) x 5 = 8 + 20 x 5 = 108");
P("giving a payload time of 108 x 1.024 = 110.6 ms and a total air-time of about **123 ms** per packet. At one packet every 5 seconds the duty cycle is about 2.5 %, and at one packet every 3 seconds during alerts it is about 4.1 %.");
H3("Regulatory note for India");
P("In India the 433-434.79 MHz band is licence-exempt only for very-low-power devices, with a limit of 10 mW e.r.p., a 10 % duty cycle and a narrow channel bandwidth. For this reason the firmware uses a transmit power of 10 dBm (10 mW) and a short air-time, which keeps the demonstrator low-power. A LoRa signal at 125 kHz bandwidth is, however, wider than the narrow channel defined for that band. For a permanent industrial installation the 865-868 MHz band should be used: the Short Range Devices exemption rules of 2021 permit data-acquisition devices in that band with up to 500 mW e.r.p., up to 200 kHz bandwidth and a duty cycle up to 2.5 % (10 % for network access points). The same firmware works with an SX1276-based 865-868 MHz module by changing AG_LORA_FREQ to 866E6; users must check the current WPC rules before deployment.");
H2("Gas Concentration Calculation");
P("For every MQ sensor the firmware averages 16 ADC readings, converts them to the module output voltage V_out and computes the sensor resistance Rs from the load resistor RL and the circuit voltage Vc = 5 V:");
eq("Rs = RL x (Vc - V_out) / V_out");
P("During calibration in clean air the clean-air resistance is obtained from the datasheet ratio:");
eq("R0 = Rs(clean air) / (Rs/R0)_clean");
P("The concentration is then obtained from the power-law fit of the datasheet curve, where a, b and the offset are given in Table 5.3:");
eq("C = a x (Rs / R0)^b + offset");
H2("Temperature and Humidity Compensation");
P("The sensitivity of MQ sensors changes with temperature and humidity. The datasheet curves of Rs/R0 against temperature for several humidity levels are approximated by a quadratic correction factor normalised to 20 C and 33 % RH:");
eq("CF(t, h) = 0.00035 t^2 - 0.02718 t + 1.39538 - 0.0018 (h - 33)");
P("The measured resistance is divided by CF before the ratio Rs/R0 is calculated, both during calibration and during normal operation. The factor is limited to the range 0.6-1.4 to protect against invalid DHT11 values. Figure 6.1 shows the correction for three humidity levels.");
fig("fig_temp_comp.png", "Temperature and humidity correction factor for the MQ sensors", 470);
H2("AI Algorithm 1 - Adaptive Baseline Learning");
P("Each channel keeps an exponentially weighted estimate of its mean and variance. For every new sample x with learning rate alpha:");
eq("d = x - mean,   mean = mean + alpha d,   var = (1 - alpha)(var + alpha d^2)");
P("During the first five minutes after warm-up a fast learning rate (alpha = 0.10) lets the model learn the local environment quickly; afterwards a slow rate (alpha = 0.01) tracks only gradual changes such as seasonal temperature drift. A key safety feature is that the model **learns only from normal-looking samples**: if a sample is anomalous or above the warning limit it is not used for learning, so a slow leak can never be absorbed into the baseline.");
H2("AI Algorithm 2 - Z-Score Anomaly Detection");
P("The deviation of each reading from the learned baseline is expressed in standard deviations:");
eq("z = (x - mean) / max(sqrt(var), sigma_min)");
P("The noise floor sigma_min (15 ppm for MQ-135, 5 ppm for MQ-2, 0.01 mg/L for MQ-3 and 1 pulse/s for vibration) prevents tiny noise from producing large z-scores in a very stable environment. A channel is declared anomalous when |z| exceeds 4 for three consecutive samples; the three-sample confirmation suppresses single-sample spikes caused by electrical noise.");
H2("AI Algorithm 3 - Trend and Rate-of-Rise Analysis");
P("A ring buffer stores the last ten values of each gas channel and the slope is obtained by least-squares linear regression:");
eq("slope = (n Sum(x y) - Sum(x) Sum(y)) / (n Sum(x^2) - (Sum(x))^2)");
P("If the slope exceeds a channel-specific limit (60 ppm/s for MQ-135, 80 ppm/s for MQ-2, 0.05 mg/L/s for MQ-3) a RAPID RISE alert is raised. A fast rise is typical of a fresh leak or a burst line and deserves attention even while the absolute level is still low.");
H2("AI Algorithm 4 - Logistic Risk Model");
P("The information from all channels is fused into a single risk score using a logistic (sigmoid) model, the same functional form used in logistic regression classifiers. Each channel is first normalised by its danger limit (n = value / danger limit), and an excess-heat feature is computed from the temperature. The model is:");
eq("x = -4.5 + 6 n135 + 6 n2 + 6 n3 + 4 nVib + 3 nHeat + 0.25 min(z_max, 8) [if anomaly] + 0.8 [if rapid rise]");
eq("risk = 100 / (1 + e^(-x))  %");
P("The weights were chosen so that clean air gives a risk of about 5 %, a single gas at its warning level gives roughly 50 %, and a single gas at its danger level gives more than 90 %. The anomaly and rapid-rise terms raise the risk early without reaching DANGER on their own, while several channels rising together (multi-sensor fusion) can push the risk into the danger band before any single limit is crossed. The weights are stored as constants and can later be replaced by weights learned from a recorded dataset. Figure 6.2 shows the response of the model.");
fig("fig_risk_curve.png", "Response of the logistic risk model to the MQ-2 level", 470);
H2("AI Algorithm 5 - Threat Classification");
P("A rule-based expert classifier turns the measurements into named threats (Table 4.2). The most important rules are those that combine sensors: combustible gas together with poor air quality or high temperature is classified as FIRE RISK, and combustible gas together with high vibration is classified as STRUCTURAL / IGNITION RISK, because a vibrating machine near a leak can produce sparks or indicate a cracked line. Both combinations immediately set the status to DANGER.");
H2("AI Algorithm 6 - Sensor Malfunction Detection");
P("The self-diagnosis runs on every cycle and uses the physics of the sensors. A working MQ sensor always produces some output voltage because its resistance is finite; a pin voltage near 0 V for five seconds therefore indicates an open circuit or missing sensor. A pin voltage at full scale for ten seconds indicates a short, a missing divider or extreme gas, and is reported as saturation while the high reading is still treated as dangerous. A real MOS sensor always shows small fluctuations; a variation smaller than 3 mV for two minutes indicates a frozen reading or dead heater. The vibration output being active for 30 seconds without any edges indicates a stuck module, and three failed DHT11 readings indicate a DHT11 failure. Each malfunction sets its own fault bit and the SENSOR FAULT status.");
H2("Predictive AI on the Receiver");
P("For each gas the receiver fits a least-squares line to the samples received in the last 120 seconds. If the slope is significant (more than 2 % of the danger limit per minute), it calculates the estimated time of arrival (ETA) at the next threshold:");
eq("ETA = (threshold - current value) / slope");
P("If the ETA is less than ten minutes, the receiver shows a predictive message such as \"MQ2 DNGR in 84 s\" on the OLED, includes it in the dashboard data and gives a short warning chirp. This gives the operator time to act before the alarm level is reached.");
H2("Dashboard AI");
P("The dashboard applies Holt's double exponential smoothing (level alpha = 0.5, trend beta = 0.3) to the last 60 samples of each gas to forecast the value five minutes ahead, and draws a dashed forecast line on the trend chart. It converts the alert bits into plain-language insights with recommended actions, shows the z-score of every channel, and summarises sensor health.");
H2("Firmware Flowcharts");
fig("fig_tx_flowchart.png", "Flowchart of the transmitter firmware", 420);
fig("fig_rx_flowchart.png", "Flowchart of the receiver firmware", 420);
H2("Firmware Structure");
table("Main functions of the transmitter firmware", ["Function", "Purpose"], [
  ["setup()", "Initialise pins, ADC, interrupt, DHT11, calibration, LoRa"], ["readMilliVolts()", "Averaged, calibrated ADC reading"],
  ["computeRs(), envCorrection(), concentration()", "Sensor resistance, T/RH correction, ppm"], ["calibrate(), loadCalibration()", "R0 measurement and NVS storage"],
  ["checkGasFaults(), readDht()", "Sensor self-diagnosis"], ["runCycle()", "Complete AI cycle: acquire, learn, detect, score, classify"],
  ["sendPacket()", "Build and transmit the LoRa packet"], ["setAlarmOutputs()", "Local buzzer and LED patterns"], ["loop()", "1 s scheduler, adaptive reporting, radio retry"],
], [3.5, 4.5]);
table("Main functions of the receiver firmware", ["Function", "Purpose"], [
  ["startLoRa(), pollLoRa()", "Radio set-up and packet validation"], ["handlePacket()", "Loss estimation, history, events, forecasting"],
  ["computeForecasts()", "Least-squares trend and time-to-threshold"], ["updateAlarm()", "Link supervision, buzzer and LEDs, mute timer"],
  ["drawMain(), drawAiPage(), drawNetPage(), drawAlarmScreen()", "OLED pages"], ["handleButton()", "Short press = page, long press = mute"],
  ["handleData(), handleHistory(), handleMute()", "JSON API for the dashboard"], ["startNetwork()", "Access point, optional LAN, mDNS, web server"],
], [3.5, 4.5]);

// ---------------- Chapter 7
chapter("User Interface: OLED and AI Web Dashboard");
H2("OLED Display Pages");
P("The 0.96-inch OLED on the receiver is organised into pages that the operator selects with a short press of the BOOT button. The main page shows all six measurements, a risk bar and an inverted status line. The AI page shows the z-scores, predictions and active alerts. The network page shows the LoRa signal strength (RSSI), signal-to-noise ratio (SNR), packet loss, IP addresses, node number and uptime. During DANGER or LINK LOST the display alternates every 1.5 seconds between a full-screen inverted alarm screen and the data page, so the alarm is visible from across the room. A signal-strength icon and a mute indicator are always shown in the top line.");
fig("fig_oled_grid.png", "OLED pages: main (top-left), AI insights (top-right), alarm (bottom-left) and network (bottom-right)", 500);
H2("Web Dashboard");
P("The receiver creates its own Wi-Fi access point named AirGuard-RX (password airguard123). Any phone, tablet or PC connected to it can open the dashboard at http://192.168.4.1 or http://airguard.local. Optionally the receiver can also join the plant Wi-Fi network so that the dashboard is reachable from the office LAN. The page is stored inside the firmware and uses no external libraries or fonts, so it works without any internet connection. It polls the receiver every 1.5 seconds.");
H3("Dashboard sections");
bullets([
  "**Header** - link state, node number, RSSI, SNR, packet loss, last update time and a mute button.",
  "**Status banner** - overall status, AI risk gauge and chips for every active threat.",
  "**Sensor cards** - value, unit, z-score badge and a bar with the warning marker for each of the six measurements.",
  "**Gas trends and AI forecast** - 15-minute history of the three gases as a percentage of their danger limit, with dashed five-minute forecasts and forecast tiles.",
  "**AI insights and actions** - plain-language explanation of each threat, prediction or link problem with recommended actions.",
  "**Machine and environment** - vibration, temperature and humidity history.",
  "**Sensor health** - result of the self-diagnosis for each sensor and the LoRa link.",
  "**Event log** - time-stamped status changes, threats, link events and mute actions.",
  "**Browser alarm** - an audible beep in the browser during DANGER or LINK LOST (after the first click on the page).",
]);
fig("fig_dash_normal.png", "AI web dashboard during normal operation");
fig("fig_dash_danger.png", "AI web dashboard during a simulated gas leak with vibration (DANGER)");
fig("fig_dash_mobile_top.png", "Dashboard on a mobile phone during an early-warning phase", 260);
H2("Dashboard API");
table("HTTP endpoints served by the receiver", ["Endpoint", "Method", "Returns"], [
  ["/", "GET", "Dashboard page (HTML, CSS, JavaScript)"], ["/api/data", "GET", "Latest values, z-scores, risk, status, alerts, faults, forecasts, events, thresholds, link data (JSON)"],
  ["/api/history", "GET", "Up to 240 recent samples of every channel for the charts (JSON)"], ["/api/mute?on=1|0", "POST", "Mute or unmute the alarm"],
], [2, 1, 5]);
P("Because the API is plain JSON, the same data can be consumed by a SCADA system, a Node-RED flow, a Python script or a cloud uploader without changing the firmware. The dashboard also has a demonstration mode (open dashboard/index.html directly or add ?demo=1) that simulates a plant scenario for presentations without hardware.");

// ---------------- Chapter 8
chapter("Implementation and Installation");
H2("Software Installation");
numbered([
  "Install Arduino IDE 2.x and add the Espressif board URL https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json in File > Preferences.",
  "Install the board package \"esp32 by Espressif Systems\" from the Boards Manager.",
  "Install the libraries LoRa (Sandeep Mistry), DHT sensor library and Adafruit Unified Sensor (Adafruit), Adafruit SSD1306, Adafruit GFX Library and Adafruit BusIO from the Library Manager.",
  "Open firmware/AirGuard_TX/AirGuard_TX.ino, select the board \"ESP32 Dev Module\" and the correct COM port, and upload.",
  "Open firmware/AirGuard_RX/AirGuard_RX.ino and upload it to the second ESP32. Keep airguard_packet.h identical in both folders.",
  "Open the Serial Monitor at 115200 baud to view status messages and the CSV data stream of the transmitter.",
]);
H2("Hardware Assembly");
numbered([
  "Mount both ESP32 boards on perfboards or PCBs and connect the SX1278 Ra-02 modules exactly as in Tables 5.4 and 5.5. Solder the antennas before powering on.",
  "On the transmitter, build the three 10k/20k voltage dividers and connect the MQ sensors, the SW-420, the DHT11 with its pull-up, the buzzer driver and the LEDs.",
  "On the receiver, connect the OLED to GPIO 21/22 and the buzzer driver and LEDs.",
  "Power the transmitter from a 5 V / 2 A supply and the receiver from a 5 V / 1 A supply. Connect all grounds together.",
  "Place the transmitter in a well-ventilated enclosure with openings in front of the gas sensors, away from direct drafts, about 30-50 cm above the floor for heavier-than-air gases such as LPG.",
]);
H2("Calibration Procedure");
numbered([
  "Burn in new MQ sensors by powering them for 24-48 hours before the first calibration.",
  "Place the transmitter in clean outdoor air or a well-ventilated room away from vehicles, solvents and gas cylinders.",
  "Hold the BOOT button while powering on (or power on for the first time). After the 120-second warm-up the node measures R0 for 15 seconds while the green LED blinks, and stores it in flash.",
  "Check the Serial Monitor: MQ-135 should read about 400-450 ppm, MQ-2 a few ppm and MQ-3 close to 0 mg/L.",
  "Verify with a reference: briefly release gas from a lighter (without flame) near the MQ-2 and alcohol near the MQ-3, and confirm the readings and alerts.",
  "Recalibrate every three to six months or after moving the node.",
]);
H2("Configuration Parameters");
table("Important user settings", ["Setting", "Default", "Meaning"], [
  ["NODE_ID", "1", "Number of the transmitter"], ["WARMUP_SECONDS", "120", "Sensor pre-heat time"], ["TX_PERIOD_NORMAL_MS / ALERT_MS", "5000 / 3000", "Reporting interval"],
  ["*_WARN / *_DANGER", "see Table 4.2", "Alarm thresholds"], ["Z_ANOMALY, ANOMALY_CONFIRM", "4.0, 3", "Anomaly sensitivity"],
  ["AG_LORA_FREQ, SF, TXPOWER", "433E6, 7, 10 dBm", "Radio settings (both nodes)"], ["AP_SSID / AP_PASS", "AirGuard-RX / airguard123", "Receiver access point"],
  ["WIFI_SSID / WIFI_PASS", "empty", "Optional plant Wi-Fi"], ["LINK_TIMEOUT_MS", "20000", "Time before LINK LOST"], ["MUTE_MINUTES", "10", "Alarm mute duration"],
], [3.2, 2.2, 2.6]);
H2("Troubleshooting");
table("Common problems and solutions", ["Symptom", "Likely cause", "Solution"], [
  ["\"LoRa module NOT found\"", "Wrong SPI wiring, 5 V supply, bad solder", "Check NSS/RST/DIO0, use 3.3 V, reflow joints"],
  ["RX shows \"Waiting for TX\"", "Different frequency/SF/sync word", "Use identical airguard_packet.h on both nodes"],
  ["Low RSSI / high loss", "No or wrong antenna, metal enclosure", "Fit a 433 MHz antenna outside the metal box"],
  ["OLED blank", "Address 0x3D or SDA/SCL swapped", "Change OLED_ADDR, check wiring"],
  ["MQ reads 0 / OPEN fault", "Broken wire, missing divider", "Check AO wiring and divider"],
  ["MQ SATURATED fault", "Divider missing or extreme gas", "Check divider; ventilate"],
  ["Gas values unrealistic", "Calibrated in polluted air", "Recalibrate in clean air"],
  ["ESP32 resets when MQs heat", "Weak power supply", "Use 5 V / 2 A adapter"],
  ["DHT11 fault", "Missing pull-up or wrong pin", "Add 10k pull-up, check GPIO 4"],
], [2.6, 2.6, 2.8]);

// ---------------- Chapter 9
chapter("Testing and Results");
H2("Test Plan");
table("Functional test cases", ["No.", "Test", "Method", "Expected result"], [
  ["1", "Firmware build", "Compile TX and RX for ESP32 Dev Module", "Build succeeds without warnings (verified)"],
  ["2", "Packet layout", "sizeof(AgPacket) on host and ESP32", "66 bytes on both (verified)"],
  ["3", "Clean-air baseline", "Power on in clean air", "NORMAL, risk about 5 %"],
  ["4", "Gas leak (MQ-2)", "Lighter gas near sensor", "AI ANOMALY, GAS LEAK, then DANGER"],
  ["5", "Solvent vapour", "Isopropyl alcohol near MQ-3", "SOLVENT VAPOUR warning"],
  ["6", "Smoke", "Extinguished incense stick near MQ-135", "POOR AIR warning"],
  ["7", "Vibration", "Place node on running motor / tap enclosure", "HIGH VIBRATION; with gas: STRUCTURAL RISK"],
  ["8", "Heat", "Warm air near DHT11", "HIGH TEMP warning"],
  ["9", "Sensor fault", "Disconnect MQ-2 AO wire", "MQ-2 OPEN fault, SENSOR FAULT status"],
  ["10", "DHT11 fault", "Disconnect DHT11 data", "DHT11 fault after 3 readings"],
  ["11", "Link loss", "Switch off TX", "RX LINK LOST alarm after 20 s"],
  ["12", "Prediction", "Slowly increasing gas", "RX shows time-to-threshold message"],
  ["13", "Dashboard", "Open 192.168.4.1 on phone", "Live values, charts, insights, events"],
  ["14", "Mute", "Long press BOOT / dashboard button", "Alarm muted 10 min; re-armed on new DANGER"],
], [0.5, 1.8, 2.8, 2.9]);
H2("Simulation of the AI Response to a Gas Leak");
P("Before hardware testing, the AI algorithms were reproduced exactly in Python and applied to a synthetic scenario: 450 seconds of normal operation followed by an accelerating LPG leak beside a machine whose vibration increases, and then recovery when the leak is stopped. The noise levels were chosen to resemble typical MQ sensor noise. Figure 9.1 shows the result.");
fig("fig_sim_leak.png", "Simulated LPG leak - concentrations, MQ-2 z-score and AI risk/status");
P(`The leak starts at t = 450 s. The z-score detector raised an AI ANOMALY warning at t = ${SIM.first_anom} s, when the MQ-2 reading was still only a few tens of ppm. Multi-sensor fusion in the risk model (gas, smoke and vibration rising together) raised the status to DANGER at t = ${SIM.first_danger} s. A conventional detector with a 1000 ppm warning threshold would have reacted only at t = ${SIM.first_warn} s. In this scenario the AI therefore gave **${SIM.first_warn - SIM.first_anom} seconds of extra warning time** compared with a fixed-threshold alarm. When the leak was stopped the risk fell back to normal and the baseline was unaffected, because the anomalous samples had been excluded from learning.`);
table("Summary of the simulated leak test", ["Event", "Time (s)", "MQ-2 level at that time"], [
  ["Leak begins", "450", "about 4 ppm"], ["AI anomaly warning", String(SIM.first_anom), "a few tens of ppm"], ["AI DANGER (multi-sensor fusion)", String(SIM.first_danger), "a few hundred ppm"],
  ["Fixed 1000 ppm threshold reached", String(SIM.first_warn), "1000 ppm"], ["Early-warning advantage", String(SIM.first_warn - SIM.first_anom), "-"],
], [3.5, 1.5, 3]);
H2("LoRa Link Budget");
P("Figure 9.2 shows the theoretical received power against distance for a 10 dBm transmitter with 2 dBi antennas at 433 MHz, using the log-distance path-loss model with exponents of 2.0 (line of sight), 2.7 (industrial/urban) and 3.3 (dense indoor plant). With the SX1278 sensitivity of about -123 dBm at SF7, the link closes at roughly 1.5-2 km in a dense plant and several kilometres with line of sight. Real range depends strongly on antenna placement, metal structures and interference, and should be confirmed with a site survey using the RSSI and SNR shown on the OLED network page.");
fig("fig_link_budget.png", "Theoretical LoRa link budget", 480);
H2("Expected Performance");
table("Expected performance of the system", ["Parameter", "Value"], [
  ["Sampling rate", "1 sample per second per channel"], ["AI decision latency", "1-3 s (3-sample confirmation)"],
  ["LoRa air-time / packet", "about 123 ms (SF7, 125 kHz, 66 bytes)"], ["Reporting interval", "5 s normal, 3 s alert, immediate on change"],
  ["Link-loss detection", "20 s"], ["OLED refresh", "4 times per second"], ["Dashboard refresh", "1.5 s"],
  ["TX program size", "about 295 KB (22 % of flash)"], ["RX program size", "about 840 KB (64 % of flash)"],
  ["TX power consumption", "about 2.5 W (mainly MQ heaters)"], ["RX power consumption", "about 1 W"],
], [3.5, 4.5]);
P("**Note on results:** the build results and packet size were verified during development. The leak response was obtained by simulation of the firmware algorithms, and the link budget is theoretical. When the hardware is assembled, the readings, alarm times and RSSI values from the test cases in Table 9.1 should be recorded and added to this chapter.");

// ---------------- Chapter 10
chapter("Advantages, Disadvantages and Applications");
H2("Advantages");
bullets([
  "**Early warning:** z-score anomaly detection and trend analysis warn before fixed limits are reached.",
  "**Multi-sensor fusion:** dangerous combinations such as gas + smoke + heat or gas + vibration are recognised.",
  "**Self-diagnosis:** open, saturated and frozen sensors, a stuck vibration module and DHT11 failures are reported.",
  "**Long range without infrastructure:** LoRa reaches the control room without routers, cables or SIM cards.",
  "**Low power radio:** about 123 ms of air-time every 5 s.",
  "**Works offline:** the dashboard is served by the receiver itself; no internet or cloud subscription is needed.",
  "**Explainable AI:** every alert has a clear cause and recommended action.",
  "**Local and remote alarms:** buzzer and LEDs on both nodes, OLED, browser alarm.",
  "**Low cost:** about Rs. 4,000 for a complete pair.",
  "**Expandable:** node ID, JSON API and CSV logging prepare the system for multiple nodes, SCADA and machine learning.",
]);
H2("Disadvantages and Limitations");
bullets([
  "MQ sensors are not selective - each responds to several gases, so the ppm values are equivalents, not exact concentrations.",
  "MQ sensors need pre-heating, periodic recalibration and replacement after a few years; they drift with age.",
  "The MQ heaters consume about 2.5 W, which makes long battery operation impractical.",
  "The DHT11 has limited accuracy (+/-2 C, +/-5 % RH) and range (0-50 C).",
  "The SW-420 gives a vibration count, not a calibrated acceleration spectrum.",
  "The AI uses statistical learning and a hand-tuned risk model; a trained model would need a recorded dataset.",
  "The system is not certified (ATEX/IECEx/PESO, SIL) and must not replace legally required gas detectors in hazardous zones.",
  "Point-to-point LoRa without encryption; packets could be read by another receiver on the same settings.",
  "Regulatory limits on 433 MHz in India restrict power and bandwidth; 865-868 MHz modules are preferable for permanent use.",
]);
H2("Benefits to Industry");
bullets([
  "Improved worker safety through faster detection of leaks, poor air and heat stress.",
  "Reduced downtime through early detection of abnormal machine vibration.",
  "Lower losses from fires, explosions and product contamination.",
  "Better compliance with factory safety and environmental regulations through logged data.",
  "Lower installation cost compared with wired monitoring systems.",
  "Data for maintenance planning and incident investigation.",
]);
H2("Applications");
bullets([
  "LPG bottling plants, gas godowns and industrial kitchens.",
  "Chemical, pharmaceutical and fertiliser plants.",
  "Paint shops, printing units and solvent stores.",
  "Pump houses, compressor rooms and boiler houses.",
  "Mines, tunnels and underground utility vaults.",
  "Warehouses, cold storage and battery rooms.",
  "Laboratories and educational workshops.",
  "Sewage treatment plants and biogas plants.",
]);

// ---------------- Chapter 11
chapter("Cost Estimation");
P("Table 11.1 gives an indicative bill of materials for one transmitter and one receiver. Prices are approximate Indian online retail prices and vary between suppliers and over time.");
const bom = [
  ["ESP32 DevKit V1", 2, 450], ["SX1278 LoRa Ra-02 (433 MHz)", 2, 350], ["433 MHz antenna (spring/IPEX)", 2, 80], ["MQ-135 module", 1, 180],
  ["MQ-2 module", 1, 120], ["MQ-3 module", 1, 130], ["SW-420 vibration module", 1, 60], ["DHT11 module", 1, 90],
  ["0.96\" SSD1306 I2C OLED", 1, 250], ["Buzzer (5 V) + BC547 transistor", 2, 25], ["LEDs, resistors (10k, 20k, 220R, 1k)", 1, 60],
  ["Perfboard / PCB", 2, 150], ["5 V / 2 A adapter (TX)", 1, 250], ["5 V / 1 A adapter (RX)", 1, 150], ["ABS enclosure", 2, 200],
  ["Jumper wires, headers, connectors", 1, 120],
];
let total = 0;
const bomRows = bom.map(([n, q, p], i) => { total += q * p; return [String(i + 1), n, String(q), p.toLocaleString("en-IN"), (q * p).toLocaleString("en-IN")]; });
bomRows.push(["", "**Total (approximate)**", "", "", "**" + total.toLocaleString("en-IN") + "**"]);
table("Bill of materials (indicative)", ["No.", "Component", "Qty", "Unit price (Rs.)", "Amount (Rs.)"], bomRows, [0.5, 4, 0.6, 1.4, 1.4]);
P(`The total cost of about Rs. ${total.toLocaleString("en-IN")} compares favourably with a single certified fixed gas detector, while also providing vibration monitoring, AI analysis, wireless communication and a dashboard. Each additional transmitter node costs roughly Rs. 2,200.`);

// ---------------- Chapter 12
chapter("Future Scope");
bullets([
  "**Trained machine-learning model:** use the CSV stream to build a labelled dataset and train an anomaly-detection autoencoder or a classifier, then deploy it on the ESP32 with TensorFlow Lite for Microcontrollers.",
  "**Multiple transmitter nodes:** the node ID is already in the packet; the receiver can be extended to show a plant map with one card per node.",
  "**LoRaWAN and cloud:** connect to a LoRaWAN gateway at 865-867 MHz and forward data to a cloud platform for long-term analytics and SMS/WhatsApp alerts.",
  "**Better sensors:** electrochemical sensors for CO, H2S and NH3, NDIR sensors for CO2, catalytic or infrared LEL sensors and PM2.5 particle sensors.",
  "**Vibration analysis:** replace the SW-420 with an MPU-6050 or ADXL345 accelerometer and use FFT features for bearing-fault detection.",
  "**Security:** AES encryption and message authentication of the LoRa packets.",
  "**Actuation:** automatic exhaust-fan control and solenoid gas-valve shut-off on DANGER.",
  "**Power:** solar-powered transmitter with low-power gas sensors.",
  "**Certification:** develop an industrial version in an explosion-proof enclosure suitable for hazardous-area certification.",
]);

// ---------------- Chapter 13
chapter("Conclusion");
P("AirGuard AI demonstrates that a low-cost pair of ESP32 microcontrollers with SX1278 Ra-02 LoRa modules can provide intelligent, wireless monitoring of industrial air quality and machine health. The transmitter measures air quality, combustible gas, solvent vapour, vibration, temperature and humidity, compensates the gas sensors for environmental conditions and runs a complete edge-AI pipeline: adaptive baseline learning, z-score anomaly detection, trend analysis, a logistic risk model, threat classification and sensor self-diagnosis. The receiver validates the LoRa packets, predicts threshold crossings, detects loss of communication, shows the information on a 0.96-inch OLED and serves an AI web dashboard that works without internet.");
P(`Simulation of the algorithms showed that the AI raised an early warning ${SIM.first_warn - SIM.first_anom} seconds before a conventional fixed-threshold alarm in a gas-leak scenario, and that multi-sensor fusion recognised the dangerous combination of a leak and a vibrating machine. Both firmware programs compile without warnings and use a modest fraction of the ESP32 resources, leaving room for future extensions such as trained neural models, multiple nodes and cloud connectivity.`);
P("The project meets its objectives of early warning, malfunction detection, long-range communication and clear presentation of information to the operator. With certified sensors and enclosures, and operation in the 865-868 MHz band, the same architecture can form the basis of a practical industrial safety product.");

// ---------------- References
unnumbered("References", "REF");
[
  "Espressif Systems, \"ESP32 Series Datasheet\", version 4.x, Espressif Systems, Shanghai.",
  "Semtech Corporation, \"SX1276/77/78/79 - 137 MHz to 1020 MHz Low Power Long Range Transceiver\", Datasheet, Rev. 7.",
  "Ai-Thinker Technology, \"Ra-02 LoRa Module Specification\".",
  "Semtech Corporation, \"LoRa Modem Designer's Guide\" (AN1200.13) - time-on-air calculation.",
  "Hanwei Electronics, \"Technical Data MQ-135 Gas Sensor\".",
  "Hanwei Electronics, \"Technical Data MQ-2 Gas Sensor\".",
  "Hanwei Electronics, \"Technical Data MQ-3 Gas Sensor\".",
  "Aosong Electronics, \"DHT11 Humidity & Temperature Sensor\" datasheet.",
  "Solomon Systech, \"SSD1306 128 x 64 Dot Matrix OLED/PLED Segment/Common Driver with Controller\" datasheet.",
  "A. Augustin, J. Yi, T. Clausen and W. M. Townsley, \"A Study of LoRa: Long Range & Low Power Networks for the Internet of Things\", Sensors, vol. 16, no. 9, 1466, 2016.",
  "M. Centenaro, L. Vangelista, A. Zanella and M. Zorzi, \"Long-Range Communications in Unlicensed Bands: the Rising Stars in the IoT and Smart City Scenarios\", IEEE Wireless Communications, vol. 23, no. 5, 2016.",
  "V. Chandola, A. Banerjee and V. Kumar, \"Anomaly Detection: A Survey\", ACM Computing Surveys, vol. 41, no. 3, 2009.",
  "S. W. Roberts, \"Control Chart Tests Based on Geometric Moving Averages\", Technometrics, vol. 1, no. 3, 1959.",
  "C. C. Holt, \"Forecasting Seasonals and Trends by Exponentially Weighted Moving Averages\", International Journal of Forecasting, vol. 20, no. 1, 2004 (reprint of 1957 report).",
  "Government of India, The Factories Act, 1948.",
  "Department of Telecommunications (WPC), Use of Low Power Equipment in the Frequency Band 865 to 868 MHz for Short Range Devices (Exemption from Licensing Requirement) Rules, 2021.",
  "Department of Telecommunications (WPC), notification on de-licensing of the 433-434.79 MHz band for very low power devices.",
  "World Health Organization, \"WHO Global Air Quality Guidelines\", 2021.",
  "S. Mistry, \"arduino-LoRa\" library, GitHub repository.",
  "Adafruit Industries, \"Adafruit_SSD1306\", \"Adafruit-GFX-Library\" and \"DHT-sensor-library\", GitHub repositories.",
].forEach((r, i) => body.push(new Paragraph({ spacing: { after: 100, line: 300 }, indent: { left: 560, hanging: 560 }, alignment: AlignmentType.JUSTIFIED,
  children: [new TextRun({ text: `[${i + 1}]\t` }), new TextRun(r)], tabStops: [{ type: TabStopType.LEFT, position: 560 }] })));

// ---------------- Appendices
function codeLines(lines) { lines.forEach(l => body.push(new Paragraph({ spacing: { after: 0, line: 220, lineRule: "exact" },
  children: [new TextRun({ text: l.length ? l : " ", font: "Consolas", size: 15 })] }))); }
unnumbered("Appendix A: Project Files", "APPA");
ch = "A";
P("The complete, ready-to-upload source code is supplied in the project ZIP file. Table A.1 lists the files.");
tabN = 0;
table("Contents of the project package", ["File / folder", "Description"], [
  ["firmware/AirGuard_TX/AirGuard_TX.ino", "Transmitter firmware: sensors, DHT11 compensation, edge AI, fault detection, LoRa TX"],
  ["firmware/AirGuard_RX/AirGuard_RX.ino", "Receiver firmware: LoRa RX, OLED pages, alarm, forecasting, web server"],
  ["firmware/*/airguard_packet.h", "Shared packet structure, LoRa settings, alert and fault codes (identical in both)"],
  ["firmware/AirGuard_RX/dashboard.h", "Dashboard page embedded in the firmware (generated)"],
  ["dashboard/index.html", "Dashboard source; opens in demo mode when double-clicked"],
  ["tools_embed_dashboard.py", "Regenerates dashboard.h after editing the dashboard"],
  ["docs/AirGuard_AI_Project_Report.docx", "This report"], ["docs/AirGuard_AI_Presentation.pptx", "Presentation slides"],
  ["docs/AirGuard_AI_Analysis.xlsx", "Benefits, advantages, disadvantages, BOM and test sheets"], ["docs/figures/", "All diagrams and screenshots"],
], [3.6, 4.4]);
unnumbered("Appendix B: Core AI Function (Transmitter)", "APPB");
ch = "B";
P("The listing below is the runCycle() function of the transmitter, which performs one complete AI cycle every second. The remaining code is in the project package.");
{
  const src = fs.readFileSync(path.join(ROOT, "firmware/AirGuard_TX/AirGuard_TX.ino"), "utf8").split("\n");
  const a = src.findIndex(l => l.startsWith("void runCycle()")), b = src.findIndex((l, i) => i > a && l.startsWith("}"));
  codeLines(src.slice(a, b + 1));
}
// ================================================================== FRONT MATTER
const C = (t, o = {}) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: o.after ?? 120 }, children: [new TextRun({ text: t, ...o })] });
const front = [];
front.push(C("A PROJECT REPORT ON", { bold: true, size: 26, after: 300 }),
  C("AIRGUARD AI", { bold: true, size: 44, color: "12324A", after: 120 }),
  C("AI-Enabled Industrial Air Quality and Machine Health Monitoring System using ESP32 and LoRa (SX1278 Ra-02)", { bold: true, size: 30, after: 500 }),
  C("Submitted in partial fulfilment of the requirements for the award of the degree of", { italics: true, size: 24 }),
  C("BACHELOR OF ENGINEERING / TECHNOLOGY", { bold: true, size: 26 }),
  C("in", { size: 24 }),
  C("[Department Name, e.g. Electronics and Communication Engineering]", { bold: true, size: 24, after: 500 }),
  C("Submitted by", { italics: true, size: 24 }),
  C("[Student Name 1]  ([Register No.])", { size: 24 }), C("[Student Name 2]  ([Register No.])", { size: 24 }), C("[Student Name 3]  ([Register No.])", { size: 24, after: 400 }),
  C("Under the guidance of", { italics: true, size: 24 }), C("[Guide Name], [Designation]", { bold: true, size: 24, after: 600 }),
  C("[COLLEGE NAME]", { bold: true, size: 28 }), C("[Affiliated University], [City]", { size: 24 }), C("2026", { bold: true, size: 26 }));
front.push(new Paragraph({ children: [new PageBreak()] }));
const fm = (title, paras) => { front.push(C(title, { bold: true, size: 32, after: 400 })); paras.forEach(t => front.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 200, line: 360 }, children: runs(t) }))); front.push(new Paragraph({ children: [new PageBreak()] })); };
fm("BONAFIDE CERTIFICATE", [
  `Certified that this project report titled **"${TITLE}"** is the bonafide work of **[Student Name 1], [Student Name 2] and [Student Name 3]**, who carried out the project work under my supervision during the academic year 2025-2026.`,
  " ", " ",
  "Signature of the Guide\t\t\t\t\tSignature of the Head of Department",
  "[Guide Name]\t\t\t\t\t\t[HoD Name]",
  "[Designation], [Department]\t\t\t\t[Department]", " ",
  "Submitted for the project viva-voce examination held on ____________", " ",
  "Internal Examiner\t\t\t\t\t\tExternal Examiner"]);
fm("DECLARATION", [`We hereby declare that the project report titled **"${TITLE}"** submitted to [College Name] is a record of original work done by us under the guidance of [Guide Name], and that it has not been submitted previously for the award of any degree, diploma or similar title.`, " ", "Place: [City]\t\t\t\t\t\t\tSignature of the students", "Date: ____________"]);
fm("ACKNOWLEDGEMENT", [
  "We express our sincere gratitude to the Principal and the management of [College Name] for providing the facilities required to complete this project.",
  "We thank [HoD Name], Head of the Department of [Department], for constant encouragement and support.",
  "We are deeply grateful to our project guide, [Guide Name], for valuable guidance, technical suggestions and patience throughout the project.",
  "We also thank the project coordinators, the faculty members and the laboratory staff of the department, and our families and friends for their support and motivation."]);
fm("ABSTRACT", [
  "Toxic and combustible gas leaks, poor ventilation and failing machinery are major causes of accidents and health problems in industrial areas. Conventional gas detectors use fixed thresholds, give late warnings, cannot recognise dangerous combinations of conditions and cannot tell when their own sensors have failed. This project presents **AirGuard AI**, a low-cost, AI-enabled wireless monitoring system built with two ESP32 microcontrollers and SX1278 Ra-02 LoRa modules.",
  "The transmitter node measures air quality (MQ-135), combustible gas (MQ-2), alcohol and solvent vapour (MQ-3), machine vibration (SW-420), and temperature and humidity (DHT11). An edge-AI engine on the ESP32 compensates the gas sensors for temperature and humidity, learns the normal baseline of every channel, detects anomalies using z-scores, analyses the rate of rise, computes a logistic risk score, classifies threats such as gas leak, fire risk and structural/ignition risk, and detects sensor malfunctions such as open circuits, saturation and frozen readings. A compact 66-byte packet is sent over LoRa at 433 MHz.",
  "The receiver node validates the packets, predicts the time remaining before a threshold is crossed, detects loss of communication, shows the data on a 0.96-inch SSD1306 I2C OLED, sounds a local alarm and hosts an AI web dashboard with live charts, forecasts, insights, recommended actions, sensor health and an event log, accessible from any phone or PC without internet. Simulation of the algorithms on a gas-leak scenario showed an early warning " + (SIM.first_warn - SIM.first_anom) + " seconds before a conventional fixed-threshold alarm. The complete system costs about Rs. " + total.toLocaleString("en-IN") + ".",
  "**Keywords:** industrial safety, air quality monitoring, ESP32, LoRa, SX1278, edge AI, anomaly detection, gas leak detection, vibration monitoring, IoT dashboard."]);
front.push(C("TABLE OF CONTENTS", { bold: true, size: 32, after: 300 }));
[["Abstract", "ABS"], ["List of Figures", "LOF"], ["List of Tables", "LOT"], ["List of Abbreviations", "ABBR"]].forEach(([t, k]) => front.push(tocLine(t, k, 1)));
toc.forEach(e => front.push(tocLine(e.text, e.key, e.level)));
front.push(new Paragraph({ children: [new PageBreak()] }));
front.push(C("LIST OF FIGURES", { bold: true, size: 32, after: 300 }));
lof.forEach(c => front.push(tocLine(c, c.split(":")[0], 2)));
front.push(new Paragraph({ children: [new PageBreak()] }));
front.push(C("LIST OF TABLES", { bold: true, size: 32, after: 300 }));
lot.forEach(c => front.push(tocLine(c, c.split(":")[0], 2)));
front.push(new Paragraph({ children: [new PageBreak()] }));
front.push(C("LIST OF ABBREVIATIONS", { bold: true, size: 32, after: 300 }));
const abbr = [["ADC", "Analog-to-Digital Converter"], ["AI", "Artificial Intelligence"], ["API", "Application Programming Interface"], ["BW", "Bandwidth"],
  ["CR", "Coding Rate"], ["CRC", "Cyclic Redundancy Check"], ["CSV", "Comma-Separated Values"], ["DHT", "Digital Humidity and Temperature (sensor)"],
  ["ERP", "Effective Radiated Power"], ["ETA", "Estimated Time of Arrival"], ["EWMA", "Exponentially Weighted Moving Average"], ["GPIO", "General-Purpose Input/Output"],
  ["I2C", "Inter-Integrated Circuit"], ["IoT", "Internet of Things"], ["JSON", "JavaScript Object Notation"], ["LEL", "Lower Explosive Limit"],
  ["LoRa", "Long Range (radio modulation)"], ["LPG", "Liquefied Petroleum Gas"], ["MOS", "Metal-Oxide Semiconductor"], ["NVS", "Non-Volatile Storage"],
  ["OLED", "Organic Light-Emitting Diode"], ["ppm", "Parts per million"], ["RH", "Relative Humidity"], ["RSSI", "Received Signal Strength Indicator"],
  ["RX", "Receiver"], ["SF", "Spreading Factor"], ["SNR", "Signal-to-Noise Ratio"], ["SPI", "Serial Peripheral Interface"], ["TX", "Transmitter"],
  ["VOC", "Volatile Organic Compounds"], ["WPC", "Wireless Planning and Coordination wing (DoT, India)"]];
abbr.forEach(([a, b]) => front.push(new Paragraph({ spacing: { after: 40 }, tabStops: [{ type: TabStopType.LEFT, position: 1800 }], children: [new TextRun({ text: a, bold: true }), new TextRun({ text: "\t" + b })] })));

// ================================================================== DOCUMENT
const headerP = new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "7F8C99", space: 2 } },
  children: [new TextRun({ text: SHORT, italics: true, size: 18, color: "555555" })] })] });
const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 20 })] })] });
const pageProps = (fmt) => ({ size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1300, left: 2160, right: 1440, header: 700, footer: 600 },
  pageNumbers: { start: 1, formatType: fmt } });
const doc = new Document({
  creator: "AirGuard AI project", title: TITLE, description: "Project report",
  styles: {
    default: { document: { run: { font: FONT, size: 24 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 32, bold: true, font: FONT, color: "12324A" }, paragraph: { spacing: { after: 360 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 28, bold: true, font: FONT, color: "12324A" }, paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 24, bold: true, font: FONT }, paragraph: { spacing: { before: 180, after: 80 }, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [
    { reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 640, hanging: 320 } } } }] },
    { reference: "num", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 640, hanging: 360 } } } }] },
  ] },
  sections: [
    { properties: { page: pageProps(NumberFormat.LOWER_ROMAN) }, footers: { default: footer }, children: front },
    { properties: { type: SectionType.NEXT_PAGE, page: pageProps(NumberFormat.DECIMAL) }, headers: { default: headerP }, footers: { default: footer }, children: body },
  ],
});
// key lists for the page-number pass
fs.writeFileSync(path.join(ROOT, "docs/report_keys.json"), JSON.stringify({ toc, lof, lot }));
Packer.toBuffer(doc).then(b => { fs.writeFileSync(path.join(ROOT, "docs/AirGuard_AI_Project_Report.docx"), b); console.log("report written, figures", lof.length, "tables", lot.length); });
