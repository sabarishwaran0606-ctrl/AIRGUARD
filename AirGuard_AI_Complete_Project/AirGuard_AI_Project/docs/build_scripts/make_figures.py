"""Generates all figures for the AirGuard AI report and presentation."""
import math, random, pathlib
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch, Circle, Rectangle
from PIL import Image, ImageDraw, ImageFont

OUT = pathlib.Path("/home/claude/AirGuard_AI_Project/docs/figures"); OUT.mkdir(parents=True, exist_ok=True)
NAVY, TEAL, AMBER, RED, PURPLE, GREY, LIGHT = "#12324a", "#1f9e8f", "#e8a317", "#d64545", "#7b5cc4", "#5b6770", "#eef3f7"
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10})

def box(ax, x, y, w, h, text, fc=LIGHT, ec=NAVY, fs=9, bold=False, tc="#111"):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.02,rounding_size=0.08", fc=fc, ec=ec, lw=1.4))
    ax.text(x + w / 2, y + h / 2, text, ha="center", va="center", fontsize=fs, color=tc, weight="bold" if bold else "normal", wrap=True)

def arrow(ax, x1, y1, x2, y2, c=NAVY, style="-|>", lw=1.4, ls="-"):
    ax.add_patch(FancyArrowPatch((x1, y1), (x2, y2), arrowstyle=style, mutation_scale=12, color=c, lw=lw, linestyle=ls))

def save(fig, name):
    fig.savefig(OUT / name, dpi=200, bbox_inches="tight", facecolor="white"); plt.close(fig)

# ---------------------------------------------------------------- 1. block diagram
fig, ax = plt.subplots(figsize=(12, 6.2)); ax.set_xlim(0, 12); ax.set_ylim(0, 6.2); ax.axis("off")
ax.add_patch(FancyBboxPatch((0.15, 0.3), 5.0, 5.6, boxstyle="round,pad=0.02,rounding_size=0.15", fc="#f7fbfd", ec=TEAL, lw=2, ls="--"))
ax.text(2.65, 5.65, "TRANSMITTER NODE (TX) - field / plant floor", ha="center", weight="bold", color=TEAL)
sens = [("MQ-135\nAir quality", 4.6), ("MQ-2\nCombustible gas", 3.75), ("MQ-3\nSolvent vapour", 2.9), ("SW-420\nVibration", 2.05), ("DHT11\nTemp + Humidity", 1.2)]
for t, y in sens:
    box(ax, 0.35, y, 1.55, 0.7, t, fs=8)
    arrow(ax, 1.9, y + 0.35, 2.45, 3.2 if y > 2 else 2.9)
box(ax, 2.45, 2.2, 1.35, 1.9, "ESP32\n(TX)\n\nEdge AI\nengine", fc="#dff1ee", ec=TEAL, fs=9, bold=True)
box(ax, 2.45, 0.55, 1.35, 0.8, "Buzzer +\nLEDs", fs=8)
arrow(ax, 3.12, 2.2, 3.12, 1.35)
box(ax, 4.15, 2.6, 0.85, 1.1, "SX1278\nRa-02\nLoRa", fc="#fff4dc", ec=AMBER, fs=8, bold=True)
arrow(ax, 3.8, 3.15, 4.15, 3.15)
ax.text(2.65, 0.35, "5 V / 2 A supply  |  voltage dividers on MQ outputs", ha="center", fontsize=7.5, color=GREY)
# radio
for r in (0.35, 0.6, 0.85):
    ax.add_patch(matplotlib.patches.Arc((5.0, 3.15), r * 2, r * 2, theta1=-45, theta2=45, color=AMBER, lw=1.6))
    ax.add_patch(matplotlib.patches.Arc((7.0, 3.15), r * 2, r * 2, theta1=135, theta2=225, color=AMBER, lw=1.6))
ax.text(6.0, 3.85, "LoRa 433 MHz\nSF7 / 125 kHz\n10 dBm, 1-3 km", ha="center", fontsize=8.5, color="#8a5a00", weight="bold")
ax.text(6.0, 1.9, "66-byte packet\nevery 5 s (3 s on alert)", ha="center", fontsize=7.5, color=GREY)
ax.add_patch(FancyBboxPatch((6.85, 0.3), 5.0, 5.6, boxstyle="round,pad=0.02,rounding_size=0.15", fc="#fbf8ff", ec=PURPLE, lw=2, ls="--"))
ax.text(9.35, 5.65, "RECEIVER NODE (RX) - control room", ha="center", weight="bold", color=PURPLE)
box(ax, 7.0, 2.6, 0.85, 1.1, "SX1278\nRa-02\nLoRa", fc="#fff4dc", ec=AMBER, fs=8, bold=True)
box(ax, 8.2, 2.2, 1.35, 1.9, "ESP32\n(RX)\n\nPredictive\nAI + server", fc="#ece5fb", ec=PURPLE, fs=9, bold=True)
arrow(ax, 7.85, 3.15, 8.2, 3.15)
outs = [("0.96\" OLED\nSSD1306 I2C", 4.5), ("Buzzer + LEDs\n(local alarm)", 3.15), ("Wi-Fi web\ndashboard (AI)", 1.8)]
for t, y in outs:
    box(ax, 10.05, y - 0.35, 1.6, 0.8, t, fs=8)
    arrow(ax, 9.55, 3.15, 10.05, y + 0.05)
box(ax, 8.2, 0.55, 1.35, 0.8, "BOOT button\npage / mute", fs=8)
arrow(ax, 8.87, 1.35, 8.87, 2.2)
ax.text(10.85, 0.75, "Phone / PC browser\n192.168.4.1", ha="center", fontsize=7.5, color=GREY)
save(fig, "fig_block_diagram.png")

# ---------------------------------------------------------------- 2/3 wiring diagrams
def wiring(title, left, right, name, esp_label):
    fig, ax = plt.subplots(figsize=(12, 7)); ax.set_xlim(0, 12); ax.set_ylim(0, 7.4); ax.axis("off")
    ax.text(6, 7.15, title, ha="center", weight="bold", fontsize=13, color=NAVY)
    ax.add_patch(FancyBboxPatch((4.6, 0.6), 2.8, 6.1, boxstyle="round,pad=0.02,rounding_size=0.1", fc="#1d2b36", ec="#0b141b", lw=2))
    ax.text(6.0, 6.4, esp_label, ha="center", color="white", weight="bold", fontsize=11)
    ax.add_patch(Rectangle((5.55, 5.3), 0.9, 0.7, fc="#8a95a0", ec="#c9d1d8"))
    ax.text(6.0, 5.65, "WROOM-32", ha="center", va="center", fontsize=6.5, color="white")
    def pins(items, side):
        n = len(items); top = 5.0
        for i, (pin, dev, sig, col) in enumerate(items):
            y = top - i * (4.2 / max(n - 1, 1))
            px = 4.6 if side == "L" else 7.4
            ax.add_patch(Circle((px, y), 0.07, color="#f0c040", zorder=5))
            ax.text(px + (0.15 if side == "L" else -0.15), y, pin, ha="left" if side == "L" else "right", va="center", color="white", fontsize=7.5)
            dx = 0.6 if side == "L" else 11.4
            ax.plot([px, 3.3 if side == "L" else 8.7], [y, y], color=col, lw=2)
            bx = 0.25 if side == "L" else 8.7
            box(ax, bx, y - 0.22, 3.05, 0.44, f"{dev}: {sig}", fs=7.6, ec=col)
    pins(left, "L"); pins(right, "R")
    save(fig, name)

C_P, C_G, C_S, C_A, C_D = "#d64545", "#333333", AMBER, TEAL, PURPLE
wiring("TX node wiring - ESP32 + MQ-135 + MQ-2 + MQ-3 + SW-420 + DHT11 + SX1278 Ra-02",
    [("GPIO34", "MQ-135", "AO via 10k/20k divider", C_A), ("GPIO35", "MQ-2", "AO via 10k/20k divider", C_A),
     ("GPIO32", "MQ-3", "AO via 10k/20k divider", C_A), ("GPIO27", "SW-420", "DO (vibration)", C_D),
     ("GPIO4", "DHT11", "DATA (+10k pull-up)", C_D), ("GPIO25", "Buzzer", "via NPN transistor", "#555"),
     ("GPIO26", "Red LED", "220R to GND", C_P), ("GPIO13", "Green LED", "220R to GND", TEAL),
     ("VIN 5V", "MQ x3 VCC", "5 V heater supply", C_P), ("GND", "All modules", "common ground", C_G)],
    [("GPIO18", "SX1278", "SCK", C_S), ("GPIO19", "SX1278", "MISO", C_S), ("GPIO23", "SX1278", "MOSI", C_S),
     ("GPIO5", "SX1278", "NSS (CS)", C_S), ("GPIO14", "SX1278", "RST", C_S), ("GPIO2", "SX1278", "DIO0 (IRQ)", C_S),
     ("3V3", "SX1278 / DHT11 / SW-420", "3.3 V supply", C_P), ("GPIO0", "BOOT button", "hold = recalibrate", "#555")],
    "fig_tx_wiring.png", "ESP32 DevKit V1 (TX)")
wiring("RX node wiring - ESP32 + SX1278 Ra-02 + 0.96\" SSD1306 OLED",
    [("GPIO21", "OLED", "SDA", C_D), ("GPIO22", "OLED", "SCL", C_D), ("3V3", "OLED", "VCC", C_P), ("GND", "OLED", "GND", C_G),
     ("GPIO25", "Buzzer", "via NPN transistor", "#555"), ("GPIO26", "Red LED", "220R to GND", C_P),
     ("GPIO13", "Green LED", "220R to GND", TEAL), ("GPIO0", "BOOT button", "short=page, long=mute", "#555")],
    [("GPIO18", "SX1278", "SCK", C_S), ("GPIO19", "SX1278", "MISO", C_S), ("GPIO23", "SX1278", "MOSI", C_S),
     ("GPIO5", "SX1278", "NSS (CS)", C_S), ("GPIO14", "SX1278", "RST", C_S), ("GPIO2", "SX1278", "DIO0 (IRQ)", C_S),
     ("3V3", "SX1278", "3.3 V only!", C_P), ("GND", "SX1278", "GND", C_G)],
    "fig_rx_wiring.png", "ESP32 DevKit V1 (RX)")

# ---------------------------------------------------------------- 4/5 flowcharts
def flow(steps, name, title, w=6.5):
    n = len(steps); H = n * 0.95 + 0.6
    fig, ax = plt.subplots(figsize=(w, H * 0.78)); ax.set_xlim(0, 6); ax.set_ylim(0, H); ax.axis("off")
    ax.text(3, H - 0.2, title, ha="center", weight="bold", color=NAVY, fontsize=11)
    y = H - 0.95
    for i, (t, kind) in enumerate(steps):
        fc = {"term": "#d7ecf8", "dec": "#fff4dc", "proc": LIGHT, "alarm": "#fde2e2", "ai": "#dff1ee"}[kind]
        ec = {"term": NAVY, "dec": AMBER, "proc": NAVY, "alarm": RED, "ai": TEAL}[kind]
        if kind == "dec":
            ax.add_patch(matplotlib.patches.Polygon([[3, y + 0.38], [4.9, y], [3, y - 0.38], [1.1, y]], fc=fc, ec=ec, lw=1.4))
            ax.text(3, y, t, ha="center", va="center", fontsize=8)
            ax.text(3.12, y - 0.55, "Yes", fontsize=7, color="#2b8a3e", weight="bold")
            ax.text(4.95, y + 0.12, "No:", fontsize=7, color=RED, weight="bold")
            ax.text(4.95, y - 0.12, "next cycle", fontsize=6.5, color=GREY)
        else:
            box(ax, 1.0, y - 0.3, 4.0, 0.6, t, fc=fc, ec=ec, fs=8)
        if i < n - 1: arrow(ax, 3, y - (0.38 if kind == "dec" else 0.3), 3, y - 0.95 + 0.38)
        y -= 0.95
    save(fig, name)

flow([("START: power on", "term"), ("Init GPIO, ADC, interrupt, DHT11, SX1278 LoRa", "proc"),
      ("Load R0 calibration from flash (NVS)", "proc"), ("Every 1 s: read MQ-135/2/3, vibration, DHT11", "proc"),
      ("Warm-up done (120 s)?", "dec"), ("Calibrate R0 in clean air (first run)", "proc"),
      ("Temp/humidity compensation -> ppm", "ai"), ("Sensor self-test: open / saturated / frozen / DHT", "ai"),
      ("EWMA baseline + z-score anomaly detection", "ai"), ("Trend slope + logistic risk score", "ai"),
      ("Threat classifier -> status (NORMAL/WARN/DANGER/FAULT)", "ai"),
      ("Status changed or period elapsed?", "dec"), ("Send 66-byte packet over LoRa", "proc"),
      ("Drive local buzzer and LEDs", "alarm")], "fig_tx_flowchart.png", "TX node algorithm")
flow([("START: power on", "term"), ("Init OLED, SX1278 LoRa, Wi-Fi AP (+LAN), web server", "proc"),
      ("LoRa packet received?", "dec"), ("Validate size, magic, version, checksum", "proc"),
      ("Update loss %, RSSI/SNR, history, event log", "proc"), ("Trend regression -> time-to-threshold forecast", "ai"),
      ("No packet for 20 s?  -> LINK LOST", "dec"), ("Danger / link lost -> buzzer + red LED", "alarm"),
      ("Update OLED pages (main / AI / network / alarm)", "proc"), ("Serve dashboard + /api/data + /api/history", "proc"),
      ("Handle button: page / mute", "proc")], "fig_rx_flowchart.png", "RX node algorithm")

# ---------------------------------------------------------------- 6 AI pipeline
fig, ax = plt.subplots(figsize=(12, 3.6)); ax.set_xlim(0, 12); ax.set_ylim(0, 3.6); ax.axis("off")
stages = [("Raw sensors\nADC + pulses\n+ DHT11", LIGHT, NAVY), ("Pre-process\naveraging, Rs,\nT/RH correction", LIGHT, NAVY),
          ("Baseline\nlearning\n(EWMA mean/var)", "#dff1ee", TEAL), ("Anomaly\ndetection\n|z| > 4 x3", "#dff1ee", TEAL),
          ("Trend +\nrisk model\nsigmoid(w.x)", "#dff1ee", TEAL), ("Threat\nclassifier\n+ fault check", "#dff1ee", TEAL),
          ("RX predictive\nAI: time to\nthreshold", "#ece5fb", PURPLE), ("Dashboard AI\nHolt forecast\n+ actions", "#ece5fb", PURPLE)]
for i, (t, fc, ec) in enumerate(stages):
    x = 0.1 + i * 1.48
    box(ax, x, 1.0, 1.28, 1.6, t, fc=fc, ec=ec, fs=8)
    if i < len(stages) - 1: arrow(ax, x + 1.28, 1.8, x + 1.48, 1.8)
ax.text(4.5, 3.2, "Edge AI on the TX ESP32", ha="center", color=TEAL, weight="bold")
ax.plot([3.0, 9.0 - 0.2], [3.0, 3.0], color=TEAL, lw=2)
ax.text(10.7, 3.2, "AI on the RX + browser", ha="center", color=PURPLE, weight="bold")
ax.plot([9.0, 11.9], [3.0, 3.0], color=PURPLE, lw=2)
ax.text(6, 0.45, "Learning uses only normal-looking samples, so a slow leak is never absorbed into the baseline.", ha="center", fontsize=8.5, color=GREY)
save(fig, "fig_ai_pipeline.png")

# ---------------------------------------------------------------- 7 simulation of the AI on a leak scenario
random.seed(4); np.random.seed(4)
T = 900; t = np.arange(T)
mq2 = 4 + np.random.randn(T) * 1.2; mq135 = 430 + np.random.randn(T) * 8; vib = np.clip(3 + np.random.randn(T) * 1.2, 0, None)
k = np.clip((t - 450) / 160, 0, 1); leak = (t >= 450) & (t < 700)
mq2 += np.where(leak, 2600 * k ** 2, 0); mq135 += np.where(leak, 900 * k, 0); vib += np.where(leak, 22 * k, 0)
rec = t >= 700; kk = np.clip(1 - (t - 700) / 60, 0, 1)
mq2[rec] = 4 + 2600 * (min(1, 250 / 160) ** 2) * kk[rec] ** 2 + np.random.randn(rec.sum())
mq135[rec] = 430 + 900 * kk[rec] + np.random.randn(rec.sum()) * 8
mq2[400:420] += 0  # stable
mean, var, z, risk, status = 4.0, 25.0, [], [], []
cnt = 0
for i in range(T):
    sd = max(math.sqrt(var), 5.0); zi = (mq2[i] - mean) / sd; z.append(zi)
    cnt = cnt + 1 if abs(zi) > 4 else 0; anom = cnt >= 3
    alpha = 0.1 if i < 300 else 0.01
    if not anom and mq2[i] < 1000:
        d = mq2[i] - mean; mean += alpha * d; var = (1 - alpha) * (var + alpha * d * d)
    sl = np.polyfit(np.arange(10), mq2[max(0, i - 9):i + 1], 1)[0] if i >= 9 else 0
    x = -4.5 + 6 * min(mq135[i] / 2000, 2) + 6 * min(mq2[i] / 2100, 2) + 4 * min(vib[i] / 40, 2) + (0.25 * min(abs(zi), 8) if anom else 0) + (0.8 if sl > 80 else 0)
    r = 100 / (1 + math.exp(-x)); risk.append(r)
    dng = mq2[i] >= 2100 or r >= 75 or (mq2[i] >= 1000 and (mq135[i] >= 1000 or vib[i] >= 15))
    wrn = mq2[i] >= 1000 or anom or r >= 40 or mq135[i] >= 1000 or vib[i] >= 15
    status.append(3 if dng else 2 if wrn else 1)
z, risk, status = np.array(z), np.array(risk), np.array(status)
first_anom = int(np.argmax(np.abs(z) > 4)); first_warn = int(np.argmax(mq2 >= 1000)); first_dng = int(np.argmax(status == 3))
fig, axs = plt.subplots(3, 1, figsize=(11, 7.5), sharex=True)
axs[0].plot(t, mq2, color="#e8590c", label="MQ-2 (ppm)"); axs[0].plot(t, mq135, color="#1c7ed6", label="MQ-135 (ppm)")
axs[0].axhline(1000, ls="--", color=AMBER, lw=1, label="Warning 1000 ppm"); axs[0].axhline(2100, ls="--", color=RED, lw=1, label="Danger 2100 ppm")
axs[0].set_ylabel("Concentration"); axs[0].legend(loc="upper left", fontsize=8, ncol=2); axs[0].set_title("Simulated LPG leak near a running machine - AI response", weight="bold")
axs[1].plot(t, np.clip(z, -5, 60), color=TEAL); axs[1].axhline(4, ls="--", color=AMBER, lw=1); axs[1].set_ylabel("MQ-2 z-score")
axs[1].axvline(first_anom, color=PURPLE, lw=1); axs[1].text(first_anom + 5, 40, f"AI anomaly at t={first_anom}s\n({first_warn - first_anom} s before\nthreshold alarm)", fontsize=8, color=PURPLE)
axs[2].plot(t, risk, color=RED, label="AI risk %"); axs[2].fill_between(t, 0, 100, where=status == 3, color=RED, alpha=0.12, label="DANGER")
axs[2].fill_between(t, 0, 100, where=status == 2, color=AMBER, alpha=0.15, label="WARNING")
axs[2].set_ylabel("Risk %"); axs[2].set_xlabel("Time (s)"); axs[2].legend(loc="upper left", fontsize=8); axs[2].set_ylim(0, 100)
for a in axs: a.grid(alpha=.25)
save(fig, "fig_sim_leak.png")
SIM = dict(first_anom=first_anom, first_warn=first_warn, first_danger=first_dng)

# ---------------------------------------------------------------- 8 risk curve
fig, ax = plt.subplots(figsize=(8, 4))
n = np.linspace(0, 1.5, 200)
for base, lab, c in ((0.215, "MQ-135 at clean-air 430 ppm", TEAL), (0.5, "MQ-135 at 1000 ppm", AMBER)):
    ax.plot(n * 100, 100 / (1 + np.exp(-(-4.5 + 6 * base + 6 * n))), color=c, lw=2, label=lab)
ax.axhline(40, ls=":", color=AMBER); ax.axhline(75, ls=":", color=RED)
ax.text(2, 42, "WARNING >= 40 %", fontsize=8, color=AMBER); ax.text(2, 77, "DANGER >= 75 %", fontsize=8, color=RED)
ax.set_xlabel("MQ-2 level (% of danger limit)"); ax.set_ylabel("AI risk score (%)"); ax.set_title("Logistic risk model response", weight="bold")
ax.legend(fontsize=8); ax.grid(alpha=.25); save(fig, "fig_risk_curve.png")

# ---------------------------------------------------------------- 9 MQ sensitivity curves
fig, ax = plt.subplots(figsize=(8, 4.2))
r = np.logspace(-1, 1, 200)
for a, b, lab, c in ((110.47, -2.862, "MQ-135 CO2 (ppm, +400 base)", "#1c7ed6"), (574.25, -2.222, "MQ-2 LPG (ppm)", "#e8590c")):
    ax.loglog(r, a * r ** b + (400 if "135" in lab else 0), lw=2, color=c, label=lab)
ax.loglog(r, 1000 * 0.3934 * r ** -1.504, lw=2, color=PURPLE, label="MQ-3 alcohol (ug/L = mg/L x1000)")
ax.set_xlabel("Rs / R0"); ax.set_ylabel("Concentration"); ax.set_title("Power-law sensitivity curves used in firmware", weight="bold")
ax.grid(alpha=.3, which="both"); ax.legend(fontsize=8); save(fig, "fig_mq_curves.png")

# ---------------------------------------------------------------- 10 temperature compensation
fig, ax = plt.subplots(figsize=(8, 4))
tt = np.linspace(0, 50, 100)
for h, c in ((33, TEAL), (60, AMBER), (85, RED)):
    ax.plot(tt, 0.00035 * tt ** 2 - 0.02718 * tt + 1.39538 - (h - 33) * 0.0018, color=c, lw=2, label=f"{h} % RH")
ax.set_xlabel("Temperature (C)"); ax.set_ylabel("Correction factor (Rs / Rs@20C,33%)"); ax.set_title("DHT11-based MQ compensation", weight="bold")
ax.grid(alpha=.25); ax.legend(fontsize=8); save(fig, "fig_temp_comp.png")

# ---------------------------------------------------------------- 11 LoRa link budget (theoretical)
fig, ax = plt.subplots(figsize=(8, 4))
d = np.linspace(0.05, 6, 200)  # km
for nexp, lab, c in ((2.0, "Line of sight (n=2.0)", TEAL), (2.7, "Industrial / urban (n=2.7)", AMBER), (3.3, "Dense indoor plant (n=3.3)", RED)):
    pl = 20 * math.log10(433) - 27.55 + 20 * math.log10(1000) + 10 * nexp * np.log10(d * 1000 / 1)  # log-distance from 1 m FSPL
    pl = (20 * math.log10(433e6) + 20 * math.log10(1) - 147.55) + 10 * nexp * np.log10(d * 1000)
    ax.plot(d, 10 + 2 + 2 - pl, color=c, lw=2, label=lab)
ax.axhline(-123, ls="--", color=NAVY); ax.text(2.6, -120, "SX1278 sensitivity SF7/125 kHz ~ -123 dBm", fontsize=8, color=NAVY)
ax.set_xlabel("Distance (km)"); ax.set_ylabel("Received power (dBm)"); ax.set_ylim(-160, -20)
ax.set_title("Theoretical LoRa link budget (10 dBm, 2 dBi antennas)", weight="bold"); ax.grid(alpha=.25); ax.legend(fontsize=8)
save(fig, "fig_link_budget.png")

# ---------------------------------------------------------------- 12 OLED mockups
def oled(lines, name, inverted_rows=(), big=None, bar=None):
    W, H, S = 128, 64, 4
    img = Image.new("RGB", (W, H), (5, 8, 15)); d = ImageDraw.Draw(img); f = ImageFont.load_default()
    fg = (120, 220, 255)
    if big:
        d.rectangle([0, 0, W, H], fill=fg)
        fb = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf", 15)
        d.text((8, 4), big, font=fb, fill=(5, 8, 15))
        for i, l in enumerate(lines): d.text((4, 28 + i * 11), l, font=f, fill=(5, 8, 15))
    else:
        for i, (x, y, txt) in enumerate(lines):
            if y in inverted_rows:
                d.rectangle([0, y - 2, W, y + 11], fill=fg); d.text((x, y), txt, font=f, fill=(5, 8, 15))
            else: d.text((x, y), txt, font=f, fill=fg)
        d.line([0, 9, W, 9], fill=fg)
        if bar is not None: d.rectangle([58, 40, 127, 46], outline=fg); d.rectangle([60, 42, 60 + int(66 * bar), 44], fill=fg)
    img = img.resize((W * S, H * S), Image.NEAREST)
    frame = Image.new("RGB", (W * S + 60, H * S + 80), (30, 30, 34)); frame.paste(img, (30, 40))
    dd = ImageDraw.Draw(frame); dd.rectangle([22, 32, W * S + 38, H * S + 48], outline=(90, 90, 96), width=3)
    frame.save(OUT / name)
oled([(0, 0, "AirGuard AI"), (0, 12, "AQ   432ppm"), (72, 12, "T 31.2C"), (0, 21, "GAS    4ppm"), (72, 21, "H  58%"),
      (0, 30, "ALC 0.03mg/L"), (84, 30, "V  3"), (0, 40, "RISK   5%"), (3, 53, "NORMAL")], "fig_oled_main.png", inverted_rows=(53,), bar=0.05)
oled([(0, 0, "AI Insights"), (0, 12, "z  2.1 61.3 -0.2  9.8"), (0, 22, "MQ135 DNGR in 84s"), (0, 31, "! POOR AIR"),
      (0, 40, "! GAS LEAK"), (0, 49, "! RAPID RISE")], "fig_oled_ai.png")
oled(["FIRE RISK", "RISK 98%  GAS 2140", "Hold BOOT = mute"], "fig_oled_alarm.png", big="!DANGER!")
oled([(0, 0, "Network"), (0, 12, "RSSI -82 dBm SNR 8.5"), (0, 21, "Loss 0.8% Bad 0"), (0, 30, "AP 192.168.4.1"),
      (0, 39, "LAN not connected"), (0, 48, "Node 1 #1532 Up 128m")], "fig_oled_net.png")

import json; (OUT / "sim_results.json").write_text(json.dumps(SIM))
print("figures:", sorted(p.name for p in OUT.glob("*.png")), SIM)
