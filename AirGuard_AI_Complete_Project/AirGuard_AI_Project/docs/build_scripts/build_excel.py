"""Builds AirGuard_AI_Analysis.xlsx - benefits, advantages, disadvantages, comparison, BOM, tests."""
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.chart import BarChart, Reference
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule

OUT = "/home/claude/AirGuard_AI_Project/docs/AirGuard_AI_Analysis.xlsx"
NAVY, TEAL, LIGHT, GREY = "12324A", "1F9E8F", "EEF3F7", "7F8C99"
F = "Arial"
thin = Side(style="thin", color="C9D3DC")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
HFILL = PatternFill("solid", fgColor=NAVY)
ALT = PatternFill("solid", fgColor=LIGHT)
INPUT = PatternFill("solid", fgColor="FFFF00")

wb = Workbook()

def title(ws, text, sub, width_cols):
    ws["A1"] = text
    ws["A1"].font = Font(name=F, size=16, bold=True, color=NAVY)
    ws["A2"] = sub
    ws["A2"].font = Font(name=F, size=10, italic=True, color="555555")
    ws.row_dimensions[1].height = 26

def table(ws, headers, rows, widths, start=4, wrap_cols=None, center_cols=()):
    for j, h in enumerate(headers, 1):
        c = ws.cell(row=start, column=j, value=h)
        c.font = Font(name=F, bold=True, color="FFFFFF"); c.fill = HFILL; c.border = BORDER
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.row_dimensions[start].height = 30
    for i, r in enumerate(rows):
        for j, v in enumerate(r, 1):
            c = ws.cell(row=start + 1 + i, column=j, value=v)
            c.font = Font(name=F, size=10); c.border = BORDER
            c.alignment = Alignment(vertical="top", wrap_text=True, horizontal="center" if j in center_cols else "left")
            if i % 2: c.fill = ALT
    for j, w in enumerate(widths, 1):
        ws.column_dimensions[chr(64 + j)].width = w
    ws.freeze_panes = ws.cell(row=start + 1, column=1)
    ws.auto_filter.ref = f"A{start}:{chr(64 + len(headers))}{start + len(rows)}"
    return start + len(rows)

def impact_format(ws, col, first, last):
    rng = f"{col}{first}:{col}{last}"
    ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=['"High"'], fill=PatternFill("solid", fgColor="F8D7DA"), font=Font(name=F, bold=True, color="9B1C1C")))
    ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=['"Medium"'], fill=PatternFill("solid", fgColor="FFF1CC"), font=Font(name=F, color="8A5A00")))
    ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=['"Low"'], fill=PatternFill("solid", fgColor="DFF1EE"), font=Font(name=F, color="0F5F55")))
    dv = DataValidation(type="list", formula1='"High,Medium,Low"', allow_blank=False)
    ws.add_data_validation(dv); dv.add(rng)

# ------------------------------------------------------------------ Benefits
bens = [
    ("Worker safety", "Safety", "Workers", "Early warning of gas leaks, poor air and heat stress gives people time to evacuate or ventilate before exposure becomes harmful.", "High"),
    ("Fire and explosion prevention", "Safety", "Plant / management", "Combustible gas is detected well below the LEL, and combinations with smoke, heat or vibration are flagged as FIRE / IGNITION RISK.", "High"),
    ("Faster response", "Operations", "Control room", "LoRa brings alarms from the plant floor to the control room within seconds; predictions show minutes remaining before a limit.", "High"),
    ("Reduced machine downtime", "Maintenance", "Maintenance team", "Abnormal vibration is detected early, allowing planned repair of bearings, mountings or pipelines instead of breakdowns.", "Medium"),
    ("Trustworthy monitoring", "Reliability", "Safety officer", "Self-diagnosis reports failed sensors instead of showing false 'clean air' readings.", "High"),
    ("Regulatory compliance support", "Compliance", "Management", "Logged values and events support safety audits and documentation under factory and environmental rules.", "Medium"),
    ("Lower installation cost", "Cost", "Management", "Wireless LoRa link avoids cable runs and needs no router, SIM card or cloud subscription.", "Medium"),
    ("Data for improvement", "Analytics", "Engineers", "CSV data stream and JSON API allow trend studies, incident analysis and future machine-learning training.", "Medium"),
    ("Works without internet", "Reliability", "Control room", "The AI dashboard is hosted on the receiver itself and works on any phone or PC connected to its Wi-Fi.", "Medium"),
    ("Better working environment", "Health", "Workers", "Continuous visibility of ventilation quality, temperature and humidity improves comfort and productivity.", "Low"),
    ("Scalable", "Operations", "Management", "Node ID in the packet and the API allow more sensor nodes to be added across the plant.", "Low"),
    ("Training and awareness", "Health", "Workers", "Plain-language AI insights and recommended actions educate staff about hazards and correct responses.", "Low"),
]
ws = wb.active; ws.title = "Benefits"
title(ws, "AirGuard AI - Benefits", "Benefits of the AI-enabled LoRa air quality and machine health monitor. Impact can be changed with the drop-down (High / Medium / Low).", 6)
last = table(ws, ["No.", "Benefit", "Category", "Who benefits", "Description", "Impact"], [(i + 1, *b) for i, b in enumerate(bens)], [6, 28, 14, 18, 70, 11], center_cols=(1, 6))
impact_format(ws, "F", 5, last)

# ------------------------------------------------------------------ Advantages
advs = [
    ("Early warning by AI anomaly detection", "AI", "Z-score on a learned baseline flags abnormal readings long before fixed limits (simulation: 85 s earlier).", "Fixed threshold only", "High"),
    ("Trend / rate-of-rise analysis", "AI", "Least-squares slope detects fast-rising gas typical of a fresh leak.", "Not available", "High"),
    ("Multi-sensor risk fusion", "AI", "Logistic risk model combines three gases, vibration, heat, anomaly and trend into one 0-100 % score.", "Each sensor alone", "High"),
    ("Threat classification", "AI", "Named threats: gas leak, solvent vapour, poor air, fire risk, structural/ignition risk, heat, humidity.", "Generic alarm", "Medium"),
    ("Sensor malfunction detection", "Reliability", "Open circuit, saturation, frozen sensor, stuck vibration output and DHT11 failure are reported.", "Silent failure", "High"),
    ("Temperature / humidity compensation", "Accuracy", "DHT11 corrects MQ sensitivity changes with weather and process conditions.", "Uncompensated", "Medium"),
    ("Long range wireless link", "Communication", "SX1278 Ra-02 LoRa covers about 1-3 km class distances with low power.", "Wired / none", "High"),
    ("No infrastructure needed", "Communication", "Point-to-point LoRa plus the receiver's own Wi-Fi access point: no router, SIM or cloud.", "Needs cabling", "Medium"),
    ("Predictive alerts at receiver", "AI", "Time-to-threshold forecast warns minutes in advance.", "Not available", "High"),
    ("Link-loss supervision", "Reliability", "Receiver raises LINK LOST if the transmitter goes silent for 20 s.", "Not available", "Medium"),
    ("Rich local display", "Usability", "0.96-inch OLED pages with readings, AI insights, network data and alarm screen.", "LED / buzzer only", "Medium"),
    ("Offline AI web dashboard", "Usability", "Charts, 5-minute forecasts, insights, actions, sensor health and event log on any phone.", "Not available", "High"),
    ("Low cost", "Cost", "About Rs. 3,900 for a complete transmitter + receiver pair.", "Higher per point", "Medium"),
    ("Open and expandable", "Cost", "Open firmware, JSON API and CSV logging allow integration with SCADA, Node-RED or cloud.", "Closed devices", "Low"),
    ("Low radio duty cycle", "Communication", "About 123 ms of air-time every 5 s (2.5 % duty) at SF7.", "-", "Low"),
]
ws = wb.create_sheet("Advantages")
title(ws, "AirGuard AI - Advantages", "Technical advantages of the proposed system compared with a conventional fixed-threshold detector.", 6)
last = table(ws, ["No.", "Advantage", "Category", "Description", "Existing system", "Impact"], [(i + 1, *a) for i, a in enumerate(advs)], [6, 34, 15, 66, 18, 11], center_cols=(1, 6))
impact_format(ws, "F", 5, last)

# ------------------------------------------------------------------ Disadvantages
dis = [
    ("MQ sensors are not selective", "Sensor", "Each MQ sensor responds to several gases, so ppm values are equivalents rather than exact concentrations.", "Use electrochemical / NDIR / catalytic sensors for specific gases; treat MQ values as indicators.", "High"),
    ("Warm-up and burn-in required", "Sensor", "MQ heaters need about 2 minutes after power-on and 24-48 h burn-in when new.", "WARM-UP status is reported; keep the node powered continuously.", "Medium"),
    ("Calibration drift", "Sensor", "MQ sensitivity drifts with age and contamination.", "Recalibrate every 3-6 months (BOOT button); replace sensors every 2-3 years.", "Medium"),
    ("High heater power", "Power", "Three MQ heaters draw about 2.5 W, making long battery operation impractical.", "Mains 5 V / 2 A supply; future low-power sensors or duty-cycled heaters.", "Medium"),
    ("Limited DHT11 accuracy", "Sensor", "+/-2 C and +/-5 % RH, 0-50 C range only.", "Upgrade to DHT22 / SHT31 / BME280.", "Low"),
    ("SW-420 gives only a vibration count", "Sensor", "No amplitude or frequency spectrum, so specific mechanical faults cannot be diagnosed.", "Upgrade to MPU-6050 / ADXL345 accelerometer with FFT features.", "Medium"),
    ("Hand-tuned AI model", "AI", "Risk weights are engineered, not learned from plant data.", "Collect CSV data and train / validate a TinyML model.", "Medium"),
    ("Not a certified safety device", "Compliance", "No ATEX / IECEx / PESO / SIL certification; must not replace legally required detectors.", "Use as decision support alongside certified detectors.", "High"),
    ("433 MHz regulatory limits in India", "Compliance", "433-434.79 MHz exemption allows only very low power (10 mW e.r.p.) and narrow bandwidth.", "Use 865-868 MHz SX1276 modules for permanent installations (AG_LORA_FREQ = 866E6).", "Medium"),
    ("No encryption on the LoRa link", "Security", "Packets could be read by another receiver with the same settings.", "Add AES encryption and message authentication.", "Medium"),
    ("Single point-to-point link", "Communication", "One receiver; if it fails, remote alarms stop (local TX alarm still works).", "Second receiver or LoRaWAN gateway; TX keeps its own buzzer.", "Low"),
    ("Metal structures reduce range", "Communication", "Steel buildings and enclosures attenuate the 433 MHz signal.", "External antenna, site survey with RSSI/SNR, higher spreading factor.", "Low"),
]
ws = wb.create_sheet("Disadvantages")
title(ws, "AirGuard AI - Disadvantages and Limitations", "Known limitations of the system with practical mitigations.", 6)
last = table(ws, ["No.", "Disadvantage", "Category", "Description", "Mitigation", "Impact"], [(i + 1, *d) for i, d in enumerate(dis)], [6, 32, 14, 56, 56, 11], center_cols=(1, 6))
impact_format(ws, "F", 5, last)

# ------------------------------------------------------------------ Comparison
comp = [("Sensing", "Usually one gas", "3 gases + vibration + temperature/humidity"), ("Decision logic", "Fixed threshold", "AI: baseline, z-score, trend, logistic risk, rules"),
        ("Early warning", "No", "Yes - anomaly and forecast before the limit"), ("Sensor fault detection", "No", "Open, saturated, frozen, stuck, DHT11 failure"),
        ("Combined hazards", "No", "Fire risk, structural / ignition risk"), ("Communication", "None or wired", "LoRa wireless (SX1278 Ra-02)"),
        ("Remote display", "No", "0.96-inch OLED + AI web dashboard"), ("Prediction", "No", "Time-to-threshold and 5-minute forecast"),
        ("Data logging", "No", "History, event log, CSV, JSON API"), ("Infrastructure", "-", "None (own Wi-Fi access point)"),
        ("Cost", "Rs. 2,000-8,000 per detector", "About Rs. 3,900 for TX + RX")]
ws = wb.create_sheet("Comparison")
title(ws, "Existing System vs AirGuard AI", "Feature comparison.", 3)
table(ws, ["Parameter", "Existing system", "Proposed AirGuard AI"], comp, [26, 32, 52])

# ------------------------------------------------------------------ BOM
bom = [("ESP32 DevKit V1", "TX + RX", 2, 450), ("SX1278 LoRa Ra-02 (433 MHz)", "TX + RX", 2, 350), ("433 MHz antenna (spring / IPEX)", "TX + RX", 2, 80),
       ("MQ-135 module", "TX", 1, 180), ("MQ-2 module", "TX", 1, 120), ("MQ-3 module", "TX", 1, 130), ("SW-420 vibration module", "TX", 1, 60),
       ("DHT11 module", "TX", 1, 90), ('0.96" SSD1306 I2C OLED', "RX", 1, 250), ("Buzzer (5 V) + BC547 transistor", "TX + RX", 2, 25),
       ("LEDs and resistors (10k, 20k, 220R, 1k)", "TX + RX", 1, 60), ("Perfboard / PCB", "TX + RX", 2, 150), ("5 V / 2 A adapter", "TX", 1, 250),
       ("5 V / 1 A adapter", "RX", 1, 150), ("ABS enclosure", "TX + RX", 2, 200), ("Jumper wires, headers, connectors", "TX + RX", 1, 120)]
ws = wb.create_sheet("BOM")
title(ws, "Bill of Materials (indicative)", "Edit the yellow Qty / Unit price cells with your supplier's prices; amounts and totals recalculate. Prices are approximate Indian online retail prices, not quotations.", 6)
hdr = ["No.", "Component", "Used in", "Qty", "Unit price (Rs.)", "Amount (Rs.)"]
table(ws, hdr, [(i + 1, n, u, q, p, None) for i, (n, u, q, p) in enumerate(bom)], [6, 40, 12, 8, 16, 16], center_cols=(1, 3, 4))
first, lastr = 5, 4 + len(bom)
for r in range(first, lastr + 1):
    ws[f"F{r}"] = f"=D{r}*E{r}"
    for col in "DE":
        ws[f"{col}{r}"].fill = INPUT; ws[f"{col}{r}"].font = Font(name=F, size=10, color="0000FF")
    for col in "EF": ws[f"{col}{r}"].number_format = '#,##0'
t = lastr + 1
ws[f"B{t}"] = "Total (TX + RX)"; ws[f"F{t}"] = f"=SUM(F{first}:F{lastr})"
ws[f"B{t+1}"] = "Transmitter share"; ws[f"F{t+1}"] = f'=SUMIF(C{first}:C{lastr},"TX",F{first}:F{lastr})+SUMIF(C{first}:C{lastr},"TX + RX",F{first}:F{lastr})/2'
ws[f"B{t+2}"] = "Receiver share"; ws[f"F{t+2}"] = f'=SUMIF(C{first}:C{lastr},"RX",F{first}:F{lastr})+SUMIF(C{first}:C{lastr},"TX + RX",F{first}:F{lastr})/2'
ws[f"G{t+1}"] = "Shared items (TX + RX) split equally"; ws[f"G{t+1}"].font = Font(name=F, size=9, italic=True, color="555555")
for r in range(t, t + 3):
    for col in "BF":
        ws[f"{col}{r}"].font = Font(name=F, bold=True, size=11 if r == t else 10)
    ws[f"F{r}"].number_format = '#,##0'; ws[f"F{r}"].border = BORDER
ws[f"F{t}"].fill = PatternFill("solid", fgColor="DFF1EE")
ws.column_dimensions["G"].width = 34

# ------------------------------------------------------------------ Test plan
tests = [("Firmware build", "Compile TX and RX for ESP32 Dev Module", "Build succeeds without warnings", "Pass", "Verified with arduino-cli, esp32 core 2.0.9"),
         ("Packet layout", "sizeof(AgPacket) on host and ESP32", "66 bytes", "Pass", "Verified"),
         ("Clean-air baseline", "Power on in clean air after warm-up", "NORMAL, risk about 5 %", "", ""),
         ("Gas leak (MQ-2)", "Lighter gas (no flame) near MQ-2", "AI ANOMALY -> GAS LEAK -> DANGER", "", ""),
         ("Solvent vapour (MQ-3)", "Isopropyl alcohol near MQ-3", "SOLVENT VAPOUR warning", "", ""),
         ("Smoke (MQ-135)", "Extinguished incense stick near MQ-135", "POOR AIR warning", "", ""),
         ("Vibration", "Node on running motor / tap enclosure", "HIGH VIBRATION; with gas: STRUCTURAL RISK", "", ""),
         ("Heat (DHT11)", "Warm air near DHT11", "HIGH TEMP warning", "", ""),
         ("MQ open circuit", "Disconnect MQ-2 AO wire", "MQ-2 OPEN fault, SENSOR FAULT", "", ""),
         ("DHT11 failure", "Disconnect DHT11 data", "DHT11 fault after 3 readings", "", ""),
         ("Link loss", "Switch off TX", "RX LINK LOST after 20 s", "", ""),
         ("Prediction", "Slowly increasing gas", "RX time-to-threshold message", "", ""),
         ("Dashboard", "Open 192.168.4.1 on phone", "Live values, charts, insights, events", "", ""),
         ("Alarm mute", "Long press BOOT / dashboard button", "Muted 10 min, re-armed on new DANGER", "", ""),
         ("Range test", "Walk TX away, note RSSI/SNR on OLED", "Record distance at which loss > 20 %", "", "")]
ws = wb.create_sheet("Test Plan")
title(ws, "Test Plan and Results", "Fill the yellow Status (Pass / Fail / Pending) and Measured result cells while testing the hardware. Rows 1-2 show the format.", 6)
table(ws, ["No.", "Test", "Method", "Expected result", "Status", "Measured result / notes"], [(i + 1, *t) for i, t in enumerate(tests)], [6, 22, 38, 38, 11, 40], center_cols=(1, 5))
tl = 4 + len(tests)
for r in range(5, tl + 1):
    for col in "EF": ws[f"{col}{r}"].fill = INPUT
dv = DataValidation(type="list", formula1='"Pass,Fail,Pending"', allow_blank=True); ws.add_data_validation(dv); dv.add(f"E5:E{tl}")
ws.conditional_formatting.add(f"E5:E{tl}", CellIsRule(operator="equal", formula=['"Pass"'], font=Font(name=F, bold=True, color="0F7B3A")))
ws.conditional_formatting.add(f"E5:E{tl}", CellIsRule(operator="equal", formula=['"Fail"'], font=Font(name=F, bold=True, color="B42318")))
ws[f"B{tl+2}"] = "Passed"; ws[f"C{tl+2}"] = f'=COUNTIF(E5:E{tl},"Pass")'
ws[f"B{tl+3}"] = "Failed"; ws[f"C{tl+3}"] = f'=COUNTIF(E5:E{tl},"Fail")'
ws[f"B{tl+4}"] = "Not yet tested"; ws[f"C{tl+4}"] = f'=COUNTA(B5:B{tl})-C{tl+2}-C{tl+3}'
for r in range(tl + 2, tl + 5): ws[f"B{r}"].font = Font(name=F, bold=True); ws[f"C{r}"].font = Font(name=F, bold=True)

# ------------------------------------------------------------------ Thresholds
thr = [("MQ-135", "Air quality (CO2-equivalent)", "ppm", 1000, 2000, "GPIO 34"), ("MQ-2", "Combustible gas (LPG-equivalent)", "ppm", 1000, 2100, "GPIO 35"),
       ("MQ-3", "Alcohol / solvent vapour", "mg/L", 0.5, 1.5, "GPIO 32"), ("SW-420", "Vibration", "pulses/s", 15, 40, "GPIO 27"),
       ("DHT11", "Temperature", "deg C", 40, 48, "GPIO 4"), ("DHT11", "Humidity (high)", "% RH", 85, None, "GPIO 4"), ("AI", "Risk score", "%", 40, 75, "-")]
ws = wb.create_sheet("Thresholds")
title(ws, "Alarm Thresholds and Pins", "Defaults used in the firmware (edit the #define values in AirGuard_TX.ino and AirGuard_RX.ino to change them).", 6)
table(ws, ["Sensor", "Measurement", "Unit", "Warning", "Danger", "TX pin"], thr, [12, 34, 12, 12, 12, 12], center_cols=(3, 4, 5, 6))

# ------------------------------------------------------------------ Summary (first sheet)
ws = wb.create_sheet("Summary", 0)
title(ws, "AirGuard AI - Project Analysis Workbook", "AI-enabled industrial air quality & machine health monitor | ESP32 + SX1278 Ra-02 LoRa | MQ-135, MQ-2, MQ-3, SW-420, DHT11 | OLED + AI dashboard", 6)
heads = ["Sheet", "Items", "High impact", "Medium impact", "Low impact", "Weighted score"]
for j, h in enumerate(heads, 1):
    c = ws.cell(row=4, column=j, value=h); c.font = Font(name=F, bold=True, color="FFFFFF"); c.fill = HFILL; c.border = BORDER
    c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
for i, sh in enumerate(["Benefits", "Advantages", "Disadvantages"]):
    r = 5 + i
    ws[f"A{r}"] = sh
    ws[f"B{r}"] = f"=COUNTA({sh}!B5:B100)"
    ws[f"C{r}"] = f'=COUNTIF({sh}!F5:F100,"High")'
    ws[f"D{r}"] = f'=COUNTIF({sh}!F5:F100,"Medium")'
    ws[f"E{r}"] = f'=COUNTIF({sh}!F5:F100,"Low")'
    ws[f"F{r}"] = f"=3*C{r}+2*D{r}+1*E{r}"
    for col in "ABCDEF":
        ws[f"{col}{r}"].border = BORDER; ws[f"{col}{r}"].font = Font(name=F, color="008000" if col in "BCDE" else "000000", bold=col == "A")
        ws[f"{col}{r}"].alignment = Alignment(horizontal="left" if col == "A" else "center")
ws["A9"] = "Positive score (benefits + advantages)"; ws["F9"] = "=F5+F6"
ws["A10"] = "Negative score (disadvantages)"; ws["F10"] = "=F7"
ws["A11"] = "Positive : negative ratio"; ws["F11"] = '=IF(F10=0,"-",F9/F10)'; ws["F11"].number_format = '0.0"x"'
for r in (9, 10, 11):
    ws[f"A{r}"].font = Font(name=F, bold=True); ws[f"F{r}"].font = Font(name=F, bold=True); ws[f"F{r}"].alignment = Alignment(horizontal="center")
ws["A13"] = "Total cost (TX + RX), Rs."; ws["F13"] = f"=BOM!F{t}"; ws["F13"].number_format = '#,##0'
ws["A14"] = "Tests passed"; ws["F14"] = f"='Test Plan'!C{tl+2}"
ws["A15"] = "Tests remaining"; ws["F15"] = f"='Test Plan'!C{tl+4}"
for r in (13, 14, 15):
    ws[f"A{r}"].font = Font(name=F, bold=True); ws[f"F{r}"].font = Font(name=F, bold=True, color="008000"); ws[f"F{r}"].alignment = Alignment(horizontal="center")
ws["A17"] = "Weighted score = 3 x High + 2 x Medium + 1 x Low impact items. Green numbers are linked from other sheets; change an item's Impact on its sheet and this summary updates."
ws["A17"].font = Font(name=F, size=9, italic=True, color="555555")
ws["A18"] = "Sheets: Benefits | Advantages | Disadvantages | Comparison | BOM | Test Plan | Thresholds"
ws["A18"].font = Font(name=F, size=9, italic=True, color="555555")
for col, w in zip("ABCDEF", [40, 10, 12, 14, 12, 16]): ws.column_dimensions[col].width = w
ch = BarChart(); ch.type = "col"; ch.grouping = "stacked"; ch.overlap = 100
ch.title = "Items by impact"; ch.y_axis.title = "Number of items"
data = Reference(ws, min_col=3, min_row=4, max_col=5, max_row=7)
cats = Reference(ws, min_col=1, min_row=5, max_row=7)
ch.add_data(data, titles_from_data=True); ch.set_categories(cats)
for s_, col in zip(ch.series, ["D64545", "E8A317", "1F9E8F"]):
    s_.graphicalProperties.solidFill = col; s_.graphicalProperties.line.solidFill = col
ch.height, ch.width = 8, 15
ws.add_chart(ch, "H4")

for sh in wb.worksheets:
    sh.sheet_view.showGridLines = False
    sh.page_setup.orientation = "landscape"; sh.page_setup.fitToWidth = 1; sh.sheet_properties.pageSetUpPr.fitToPage = True; sh.page_setup.fitToHeight = 0
wb.save(OUT)
print("saved", OUT)
