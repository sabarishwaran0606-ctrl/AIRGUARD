/*
 * =====================================================================
 *  AirGuard AI  -  RECEIVER NODE (RX)
 *  LoRa gateway + 0.96" OLED + AI web dashboard + local alarm
 * =====================================================================
 *  Board   : ESP32 DevKit V1 (ESP32-WROOM-32)
 *  Radio   : SX1278 LoRa module (Ra-02, 433 MHz) - same settings as the TX
 *  Display : 0.96" SSD1306 128x64 OLED, I2C (address 0x3C)
 *  Network : Wi-Fi access point "AirGuard-RX" (always on, no router needed)
 *            + optional connection to the plant Wi-Fi router
 *            Dashboard:  http://192.168.4.1   or   http://airguard.local
 *
 *  AI functions on the RX:
 *    - Packet validation (magic, version, checksum) and link supervision:
 *      "LINK LOST" alarm when the TX goes silent (unmonitored area)
 *    - Packet-loss estimation from sequence numbers, RSSI / SNR tracking
 *    - Predictive alerting: least-squares trend on the last 2 minutes of
 *      every gas channel -> "MQ-2 danger in ~3 min" before it happens
 *    - Event logging of every status / threat change
 *    - Web dashboard with Holt forecasting, anomaly (z-score) display,
 *      AI insights, recommended actions and sensor self-diagnosis
 *
 *  Libraries (Arduino Library Manager):
 *    - "LoRa" by Sandeep Mistry
 *    - "Adafruit SSD1306" + "Adafruit GFX Library" (+ Adafruit BusIO)
 *  WiFi, WebServer, ESPmDNS are part of the ESP32 board package.
 *
 *  ------------------------------ WIRING ---------------------------------
 *  SX1278 (Ra-02)  ESP32            OLED 0.96" I2C   ESP32
 *    VCC   -> 3V3 (NOT 5 V!)          VCC  -> 3V3
 *    GND   -> GND                     GND  -> GND
 *    SCK   -> GPIO 18                 SDA  -> GPIO 21
 *    MISO  -> GPIO 19                 SCL  -> GPIO 22
 *    MOSI  -> GPIO 23
 *    NSS   -> GPIO 5                Buzzer    -> GPIO 25 (NPN driver)
 *    RST   -> GPIO 14               Red LED   -> GPIO 26 -> 220R -> GND
 *    DIO0  -> GPIO 2                Green LED -> GPIO 13 -> 220R -> GND
 *    ANT   -> 433 MHz antenna       BOOT btn (GPIO 0): short press = next
 *                                   OLED page, long press = mute alarm
 * =====================================================================
 */

#include <SPI.h>
#include <LoRa.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <WiFi.h>
#include <WebServer.h>
#include <ESPmDNS.h>
#include "airguard_packet.h"
#include "dashboard.h"

// ============================ USER SETTINGS ============================
#define AP_SSID          "AirGuard-RX"
#define AP_PASS          "airguard123"      // min. 8 characters
#define WIFI_SSID        ""                 // optional plant Wi-Fi (leave "" to disable)
#define WIFI_PASS        ""
#define MDNS_NAME        "airguard"         // http://airguard.local

#define LINK_TIMEOUT_MS  20000              // no packet for this long = LINK LOST
#define MUTE_MINUTES     10                 // alarm mute duration
#define HISTORY_LEN      240                // samples kept for charts (~10-20 min)
#define EVENT_LEN        30

// keep these equal to the TX thresholds (used for forecasting + dashboard)
#define MQ135_WARN_PPM     1000.0f
#define MQ135_DANGER_PPM   2000.0f
#define MQ2_WARN_PPM       1000.0f
#define MQ2_DANGER_PPM     2100.0f
#define MQ3_WARN_MGL          0.5f
#define MQ3_DANGER_MGL        1.5f
#define VIB_WARN_PPS         15.0f
#define VIB_DANGER_PPS       40.0f
#define TEMP_WARN_C          40.0f
#define TEMP_DANGER_C        48.0f
#define HUM_LOW_WARN         20.0f
#define HUM_HIGH_WARN        85.0f
#define FORECAST_WINDOW_MS   120000         // trend window for predictive alerts
#define FORECAST_HORIZON_S   600            // only warn about crossings within 10 min

// --- pins ---
#define LORA_SCK   18
#define LORA_MISO  19
#define LORA_MOSI  23
#define LORA_NSS   5
#define LORA_RST   14
#define LORA_DIO0  2
#define OLED_SDA   21
#define OLED_SCL   22
#define OLED_ADDR  0x3C
#define PIN_BUZZER 25
#define PIN_LED_RED   26
#define PIN_LED_GREEN 13
#define PIN_BUTTON 0
// =======================================================================

Adafruit_SSD1306 oled(128, 64, &Wire, -1);
WebServer server(80);

// ------------------------- received data -------------------------
AgPacket pkt;                      // last valid packet
bool     havePkt = false;
uint32_t lastPktMs = 0;
int      lastRssi = 0;
float    lastSnr = 0;
uint32_t rxCount = 0, lostCount = 0, badCount = 0;
float    lossPct = 0;
uint32_t lastSeq = 0;

struct HistItem { uint32_t ms; float mq135, mq2, mq3, vib, t, h; };
HistItem hist[HISTORY_LEN];
uint16_t histHead = 0, histCount = 0;

struct Event { uint32_t ms; uint8_t s; char st[14]; char msg[64]; };
Event events[EVENT_LEN];
uint8_t evHead = 0, evCount = 0;

struct Forecast { const char *ch; const char *level; float eta; float slope; bool valid; };
Forecast fc[3];

// ------------------------- UI / alarm state -------------------------
uint8_t  page = 0;
bool     muted = false;
uint32_t muteUntil = 0;
bool     oledOk = false, loraOk = false, staOk = false;
uint8_t  lastStatus = 255;
uint16_t lastAlerts = 0;
bool     lastLinkOk = false;

const char *STATUS_NAMES[] = { "WARM-UP", "NORMAL", "WARNING", "DANGER", "SENSOR FAULT" };

// =====================================================================
//                              HELPERS
// =====================================================================
bool linkOk() { return havePkt && (millis() - lastPktMs) < LINK_TIMEOUT_MS; }

const char *linkText() { return !havePkt ? "WAIT" : linkOk() ? "OK" : "LOST"; }

// short (OLED) names of alert bits
const char *alertShort(int bit) {
  static const char *n[] = { "POOR AIR", "GAS LEAK", "SOLVENT", "VIBRATION", "RAPID RISE", "AI ANOMALY",
                             "FIRE RISK", "STRUCT RISK", "SENSOR FAULT", "HIGH TEMP", "HUMIDITY" };
  return (bit >= 0 && bit <= 10) ? n[bit] : "?";
}

// most important active alert (for the OLED alarm screen)
int topAlert(uint16_t a) {
  const int prio[] = { 6, 7, 1, 4, 2, 0, 9, 3, 5, 10, 8 };
  for (int p : prio) if (a & (1 << p)) return p;
  return -1;
}

void addEvent(uint8_t s, const char *st, const char *msg) {
  Event &e = events[evHead];
  e.ms = millis(); e.s = s;
  strncpy(e.st, st, sizeof(e.st) - 1); e.st[sizeof(e.st) - 1] = 0;
  strncpy(e.msg, msg, sizeof(e.msg) - 1); e.msg[sizeof(e.msg) - 1] = 0;
  evHead = (evHead + 1) % EVENT_LEN;
  if (evCount < EVENT_LEN) evCount++;
  Serial.printf("[EVENT] %s - %s\n", st, msg);
}

// =====================================================================
//                 PREDICTIVE AI: trend -> time to threshold
// =====================================================================
void computeForecasts() {
  const char *names[3] = { "MQ135", "MQ2", "MQ3" };
  const float warn[3]   = { MQ135_WARN_PPM, MQ2_WARN_PPM, MQ3_WARN_MGL };
  const float danger[3] = { MQ135_DANGER_PPM, MQ2_DANGER_PPM, MQ3_DANGER_MGL };
  uint32_t now = millis();
  for (int c = 0; c < 3; c++) {
    fc[c].valid = false;
    float sx = 0, sy = 0, sxx = 0, sxy = 0; int n = 0; float lastV = 0;
    for (int i = 0; i < histCount; i++) {
      const HistItem &h = hist[(histHead + HISTORY_LEN - histCount + i) % HISTORY_LEN];
      if (now - h.ms > FORECAST_WINDOW_MS) continue;
      float x = (float)(h.ms - (now - FORECAST_WINDOW_MS)) / 1000.0f;
      float y = c == 0 ? h.mq135 : c == 1 ? h.mq2 : h.mq3;
      sx += x; sy += y; sxx += x * x; sxy += x * y; n++; lastV = y;
    }
    if (n < 5) continue;
    float den = n * sxx - sx * sx;
    if (den <= 0) continue;
    float slope = (n * sxy - sx * sy) / den;                  // units per second
    if (slope * 60.0f < 0.02f * danger[c]) continue;          // ignore tiny drifts
    float target = lastV < warn[c] ? warn[c] : danger[c];
    if (lastV >= danger[c]) continue;                         // already in danger
    float eta = (target - lastV) / slope;
    if (eta <= 0 || eta > FORECAST_HORIZON_S) continue;
    fc[c] = { names[c], lastV < warn[c] ? "WARNING" : "DANGER", eta, slope, true };
  }
}

// =====================================================================
//                              LoRa
// =====================================================================
bool startLoRa() {
  SPI.begin(LORA_SCK, LORA_MISO, LORA_MOSI, LORA_NSS);
  LoRa.setPins(LORA_NSS, LORA_RST, LORA_DIO0);
  if (!LoRa.begin(AG_LORA_FREQ)) return false;
  LoRa.setSpreadingFactor(AG_LORA_SF);
  LoRa.setSignalBandwidth(AG_LORA_BW);
  LoRa.setCodingRate4(AG_LORA_CR);
  LoRa.setSyncWord(AG_LORA_SYNC);
  LoRa.enableCrc();
  LoRa.receive();
  return true;
}

void handlePacket(const AgPacket &p) {
  // sequence tracking -> packet loss estimate
  if (havePkt && p.seq > lastSeq) lostCount += p.seq - lastSeq - 1;
  else if (havePkt && p.seq <= lastSeq) addEvent(5, "TX RESTART", "TX node restarted (sequence reset)");
  lastSeq = p.seq;
  rxCount++;
  if (rxCount + lostCount > 400) { rxCount /= 2; lostCount /= 2; }   // keep the estimate recent
  lossPct = 100.0f * lostCount / (float)(rxCount + lostCount);

  if (!lastLinkOk && havePkt) addEvent(p.status, "LINK OK", "LoRa link restored");
  if (!havePkt) addEvent(p.status, "LINK OK", "First packet received from TX node");
  pkt = p;
  havePkt = true;
  lastPktMs = millis();
  lastLinkOk = true;

  // history for charts + forecasting
  hist[histHead] = { lastPktMs, p.mq135ppm, p.mq2ppm, p.mq3mgL, p.vibIndex, p.tempC, p.humidity };
  histHead = (histHead + 1) % HISTORY_LEN;
  if (histCount < HISTORY_LEN) histCount++;
  computeForecasts();

  // events on status change or new alert bits
  uint16_t newBits = p.alertFlags & ~lastAlerts;
  if (p.status != lastStatus || newBits) {
    char msg[64] = "";
    int b = topAlert(newBits ? newBits : p.alertFlags);
    if (b >= 0) snprintf(msg, sizeof(msg), "%s (risk %u%%)", alertShort(b), p.riskPct);
    else snprintf(msg, sizeof(msg), "All parameters normal (risk %u%%)", p.riskPct);
    addEvent(p.status, STATUS_NAMES[min((int)p.status, 4)], msg);
    // escalation to danger re-arms a muted alarm
    if (p.status == STATUS_DANGER && lastStatus != STATUS_DANGER) muted = false;
  }
  lastStatus = p.status;
  lastAlerts = p.alertFlags;
}

void pollLoRa() {
  int size = LoRa.parsePacket();
  if (size == 0) return;
  AgPacket p;
  if (size != sizeof(AgPacket)) {            // wrong size: foreign / corrupted packet
    while (LoRa.available()) LoRa.read();
    badCount++;
    return;
  }
  LoRa.readBytes((uint8_t *)&p, sizeof(p));
  if (p.magic != AG_MAGIC || p.version != AG_PROTO_VERSION || p.checksum != agChecksum(&p)) {
    badCount++;
    return;
  }
  lastRssi = LoRa.packetRssi();
  lastSnr  = LoRa.packetSnr();
  handlePacket(p);
}

// =====================================================================
//                           ALARM OUTPUTS
// =====================================================================
void updateAlarm() {
  if (muted && millis() > muteUntil) muted = false;
  bool lost   = havePkt && !linkOk();
  bool danger = lost || (linkOk() && pkt.status == STATUS_DANGER);
  bool predict = false;
  for (int c = 0; c < 3; c++) if (fc[c].valid) predict = true;
  bool warn = linkOk() && (pkt.status == STATUS_WARNING || pkt.status == STATUS_FAULT || predict);

  if (lost && lastLinkOk) { addEvent(5, "LINK LOST", "No LoRa packet from TX node"); lastLinkOk = false; }

  digitalWrite(PIN_LED_GREEN, (linkOk() && pkt.status == STATUS_NORMAL && !predict) ? HIGH : LOW);
  digitalWrite(PIN_LED_RED, danger ? HIGH : (warn ? (millis() / 500) % 2 : LOW));
  bool buzz = false;
  if (!muted) {
    if (danger)    buzz = (millis() / 250) % 2;
    else if (warn) buzz = ((millis() / 100) % 30) == 0;
  }
  digitalWrite(PIN_BUZZER, buzz);
}

// =====================================================================
//                                OLED
// =====================================================================
void drawHeader(const char *title) {
  oled.setTextSize(1);
  oled.setTextColor(SSD1306_WHITE);
  oled.setCursor(0, 0);
  oled.print(title);
  // signal bars from RSSI
  int bars = !linkOk() ? 0 : lastRssi > -70 ? 4 : lastRssi > -85 ? 3 : lastRssi > -100 ? 2 : 1;
  for (int i = 0; i < 4; i++) {
    int h = 2 + i * 2;
    if (i < bars) oled.fillRect(108 + i * 5, 7 - h, 3, h, SSD1306_WHITE);
    else          oled.drawRect(108 + i * 5, 7 - h, 3, h, SSD1306_WHITE);
  }
  if (muted) { oled.setCursor(96, 0); oled.print("M"); }
  oled.drawFastHLine(0, 9, 128, SSD1306_WHITE);
}

void drawMain() {
  drawHeader("AirGuard AI");
  if (!havePkt) {
    oled.setCursor(0, 16); oled.print("Waiting for TX ...");
    oled.setCursor(0, 28); oled.printf("LoRa %.0fMHz SF%d", AG_LORA_FREQ / 1e6, AG_LORA_SF);
    oled.setCursor(0, 40); oled.print(loraOk ? "Radio OK" : "RADIO NOT FOUND!");
    oled.setCursor(0, 52); oled.print(WiFi.softAPIP());
    return;
  }
  oled.setCursor(0, 12); oled.printf("AQ %5.0fppm", pkt.mq135ppm);
  oled.setCursor(72, 12); oled.printf("T %4.1fC", pkt.tempC);
  oled.setCursor(0, 21); oled.printf("GAS%5.0fppm", pkt.mq2ppm);
  oled.setCursor(72, 21); oled.printf("H %3.0f%%", pkt.humidity);
  oled.setCursor(0, 30); oled.printf("ALC %4.2fmg/L", pkt.mq3mgL);
  oled.setCursor(84, 30); oled.printf("V%3.0f", pkt.vibIndex);
  // risk bar
  oled.setCursor(0, 40); oled.printf("RISK %3u%%", pkt.riskPct);
  oled.drawRect(58, 40, 70, 7, SSD1306_WHITE);
  oled.fillRect(60, 42, (int)(66 * pkt.riskPct / 100), 3, SSD1306_WHITE);
  // status line (inverted)
  oled.fillRect(0, 50, 128, 14, SSD1306_WHITE);
  oled.setTextColor(SSD1306_BLACK);
  oled.setCursor(3, 53);
  if (!linkOk()) oled.print("LINK LOST");
  else {
    oled.print(STATUS_NAMES[min((int)pkt.status, 4)]);
    int b = topAlert(pkt.alertFlags & ~ALERT_SENSOR_FAULT & ~ALERT_AI_ANOMALY);
    if (b >= 0 && pkt.status >= STATUS_WARNING) { oled.print(":"); oled.print(alertShort(b)); }
  }
  oled.setTextColor(SSD1306_WHITE);
}

void drawAiPage() {
  drawHeader("AI Insights");
  if (!havePkt) { oled.setCursor(0, 20); oled.print("No data yet"); return; }
  oled.setCursor(0, 12);
  oled.printf("z %4.1f %4.1f %4.1f %4.1f", pkt.z135, pkt.z2, pkt.z3, pkt.zVib);
  int y = 22, shown = 0;
  for (int c = 0; c < 3 && shown < 2; c++) if (fc[c].valid) {
    oled.setCursor(0, y);
    oled.printf("%s %s %ds", fc[c].ch, fc[c].level[0] == 'D' ? "DNGR in" : "WARN in", (int)fc[c].eta);
    y += 9; shown++;
  }
  if (!shown) { oled.setCursor(0, y); oled.print("Trend: stable"); y += 9; }
  // active alerts (up to 2 lines)
  int lines = 0;
  for (int b = 0; b <= 10 && lines < 3; b++) if (pkt.alertFlags & (1 << b)) {
    oled.setCursor(0, y); oled.print("! "); oled.print(alertShort(b)); y += 9; lines++;
    if (y > 56) break;
  }
  if (!lines && y <= 56) { oled.setCursor(0, y); oled.print("No active alerts"); }
}

void drawNetPage() {
  drawHeader("Network");
  oled.setCursor(0, 12); oled.printf("RSSI %d dBm SNR %.1f", lastRssi, lastSnr);
  oled.setCursor(0, 21); oled.printf("Loss %.1f%% Bad %lu", lossPct, (unsigned long)badCount);
  oled.setCursor(0, 30); oled.print("AP "); oled.print(WiFi.softAPIP());
  oled.setCursor(0, 39);
  if (staOk) { oled.print("LAN "); oled.print(WiFi.localIP()); }
  else oled.print("LAN not connected");
  oled.setCursor(0, 48); oled.printf("Node %u pkt #%lu", havePkt ? pkt.nodeId : 0, havePkt ? (unsigned long)pkt.seq : 0UL);
  oled.setCursor(0, 57); oled.printf("Up %lum", (unsigned long)(millis() / 60000));
}

void drawAlarmScreen() {
  oled.fillRect(0, 0, 128, 64, SSD1306_WHITE);
  oled.setTextColor(SSD1306_BLACK);
  oled.setTextSize(2);
  bool lost = !linkOk();
  oled.setCursor(lost ? 4 : 16, 6);
  oled.print(lost ? "LINK LOST" : "!DANGER!");
  oled.setTextSize(1);
  oled.setCursor(4, 30);
  if (lost) oled.printf("No data for %lus", (unsigned long)((millis() - lastPktMs) / 1000));
  else {
    int b = topAlert(pkt.alertFlags);
    oled.print(b >= 0 ? alertShort(b) : "HIGH RISK");
    oled.setCursor(4, 42); oled.printf("RISK %u%%  GAS %.0f", pkt.riskPct, pkt.mq2ppm);
  }
  oled.setCursor(4, 54); oled.print(muted ? "Alarm muted" : "Hold BOOT = mute");
  oled.setTextColor(SSD1306_WHITE);
}

void updateOled() {
  if (!oledOk) return;
  static uint32_t lastDraw = 0;
  if (millis() - lastDraw < 250) return;
  lastDraw = millis();
  oled.clearDisplay();
  bool alarm = (havePkt && !linkOk()) || (linkOk() && pkt.status == STATUS_DANGER);
  if (alarm && (millis() / 1500) % 2 == 0) drawAlarmScreen();      // alternate alarm / data
  else if (page == 0) drawMain();
  else if (page == 1) drawAiPage();
  else drawNetPage();
  oled.display();
}

// =====================================================================
//                         BUTTON (BOOT, GPIO 0)
// =====================================================================
void handleButton() {
  static bool wasDown = false;
  static uint32_t downAt = 0;
  static bool longDone = false;
  bool down = digitalRead(PIN_BUTTON) == LOW;
  if (down && !wasDown) { downAt = millis(); longDone = false; }
  if (down && !longDone && millis() - downAt > 1000) {             // long press -> mute toggle
    muted = !muted;
    muteUntil = millis() + MUTE_MINUTES * 60000UL;
    longDone = true;
    addEvent(havePkt ? pkt.status : 0, muted ? "MUTED" : "UNMUTED", "Alarm changed with RX button");
  }
  if (!down && wasDown && !longDone && millis() - downAt > 40) page = (page + 1) % 3;   // short press
  wasDown = down;
}

// =====================================================================
//                              WEB SERVER
// =====================================================================
void handleRoot() { server.send(200, "text/html", DASHBOARD_HTML); }   // flash is memory-mapped on ESP32

void handleData() {
  String j;
  j.reserve(2600);
  char b[200];
  uint32_t now = millis();
  snprintf(b, sizeof(b), "{\"ok\":%s,\"link\":\"%s\",\"age\":%lu,\"rxUp\":%lu,\"rssi\":%d,\"snr\":%.1f,\"loss\":%.1f,\"muted\":%s,",
           havePkt ? "true" : "false", linkText(), havePkt ? (unsigned long)(now - lastPktMs) : 0UL,
           (unsigned long)(now / 1000), lastRssi, lastSnr, lossPct, muted ? "true" : "false");
  j += b;
  snprintf(b, sizeof(b), "\"th\":{\"mq135\":[%.0f,%.0f],\"mq2\":[%.0f,%.0f],\"mq3\":[%.2f,%.2f],\"vib\":[%.0f,%.0f],\"t\":[%.0f,%.0f],\"h\":[%.0f,%.0f]},",
           MQ135_WARN_PPM, MQ135_DANGER_PPM, MQ2_WARN_PPM, MQ2_DANGER_PPM, MQ3_WARN_MGL, MQ3_DANGER_MGL,
           VIB_WARN_PPS, VIB_DANGER_PPS, TEMP_WARN_C, TEMP_DANGER_C, HUM_LOW_WARN, HUM_HIGH_WARN);
  j += b;
  if (havePkt) {
    snprintf(b, sizeof(b), "\"node\":%u,\"seq\":%lu,\"txUp\":%lu,\"mq135\":%.1f,\"mq2\":%.1f,\"mq3\":%.3f,\"vib\":%.1f,\"t\":%.1f,\"h\":%.1f,",
             pkt.nodeId, (unsigned long)pkt.seq, (unsigned long)pkt.uptimeS, pkt.mq135ppm, pkt.mq2ppm, pkt.mq3mgL,
             pkt.vibIndex, pkt.tempC, pkt.humidity);
    j += b;
    snprintf(b, sizeof(b), "\"z\":[%.2f,%.2f,%.2f,%.2f],\"risk\":%u,\"status\":%u,\"statusText\":\"%s\",\"alerts\":%u,\"faults\":%u,",
             pkt.z135, pkt.z2, pkt.z3, pkt.zVib, pkt.riskPct, pkt.status, STATUS_NAMES[min((int)pkt.status, 4)],
             pkt.alertFlags, pkt.faultFlags);
    j += b;
  }
  j += "\"forecast\":[";
  bool first = true;
  for (int c = 0; c < 3; c++) if (fc[c].valid) {
    snprintf(b, sizeof(b), "%s{\"ch\":\"%s\",\"level\":\"%s\",\"eta\":%.0f,\"slope\":%.4f}",
             first ? "" : ",", fc[c].ch, fc[c].level, fc[c].eta, fc[c].slope);
    j += b; first = false;
  }
  j += "],\"events\":[";
  for (int i = 0; i < evCount; i++) {
    const Event &e = events[(evHead + EVENT_LEN - 1 - i) % EVENT_LEN];     // newest first
    snprintf(b, sizeof(b), "%s{\"ago\":%lu,\"s\":%u,\"st\":\"%s\",\"msg\":\"%s\"}",
             i ? "," : "", (unsigned long)(now - e.ms), e.s, e.st, e.msg);
    j += b;
  }
  j += "]}";
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Cache-Control", "no-store");
  server.send(200, "application/json", j);
}

void handleHistory() {
  uint32_t now = millis();
  String j;
  j.reserve(histCount * 60 + 100);
  const char *keys[7] = { "ago", "mq135", "mq2", "mq3", "vib", "t", "h" };
  j += "{";
  for (int k = 0; k < 7; k++) {
    j += k ? ",\"" : "\""; j += keys[k]; j += "\":[";
    for (int i = 0; i < histCount; i++) {
      const HistItem &h = hist[(histHead + HISTORY_LEN - histCount + i) % HISTORY_LEN];
      float v = k == 0 ? (float)(now - h.ms) : k == 1 ? h.mq135 : k == 2 ? h.mq2 : k == 3 ? h.mq3 : k == 4 ? h.vib : k == 5 ? h.t : h.h;
      if (i) j += ",";
      j += String(v, k == 3 ? 3 : (k == 0 ? 0 : 1));
    }
    j += "]";
  }
  j += "}";
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "application/json", j);
}

void handleMute() {
  muted = server.hasArg("on") ? server.arg("on") == "1" : !muted;
  muteUntil = millis() + MUTE_MINUTES * 60000UL;
  addEvent(havePkt ? pkt.status : 0, muted ? "MUTED" : "UNMUTED", "Alarm changed from dashboard");
  server.send(200, "application/json", muted ? "{\"muted\":true}" : "{\"muted\":false}");
}

void startNetwork() {
  bool useSta = strlen(WIFI_SSID) > 0;
  WiFi.mode(useSta ? WIFI_AP_STA : WIFI_AP);
  WiFi.softAP(AP_SSID, AP_PASS);
  Serial.printf("[WIFI] AP %s  ->  http://%s\n", AP_SSID, WiFi.softAPIP().toString().c_str());
  if (useSta) {
    WiFi.begin(WIFI_SSID, WIFI_PASS);
    uint32_t t0 = millis();
    while (WiFi.status() != WL_CONNECTED && millis() - t0 < 10000) delay(250);
    staOk = WiFi.status() == WL_CONNECTED;
    if (staOk) Serial.printf("[WIFI] plant LAN -> http://%s\n", WiFi.localIP().toString().c_str());
    else       Serial.println("[WIFI] plant Wi-Fi not reachable - AP only");
  }
  if (MDNS.begin(MDNS_NAME)) MDNS.addService("http", "tcp", 80);
  server.on("/", handleRoot);
  server.on("/api/data", handleData);
  server.on("/api/history", handleHistory);
  server.on("/api/mute", HTTP_POST, handleMute);
  server.onNotFound([]() { server.send(404, "text/plain", "Not found"); });
  server.begin();
}

// =====================================================================
//                           SETUP / LOOP
// =====================================================================
void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.println("\n=== AirGuard AI - RX node (LoRa gateway) ===");
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_LED_RED, OUTPUT);
  pinMode(PIN_LED_GREEN, OUTPUT);
  pinMode(PIN_BUTTON, INPUT_PULLUP);

  Wire.begin(OLED_SDA, OLED_SCL);
  oledOk = oled.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR);
  if (!oledOk) Serial.println("[OLED] not found at 0x3C - check SDA/SCL (try 0x3D)");
  else {
    oled.clearDisplay();
    oled.setTextColor(SSD1306_WHITE);
    oled.setTextSize(2); oled.setCursor(10, 8); oled.print("AirGuard");
    oled.setTextSize(1); oled.setCursor(22, 32); oled.print("AI Air Monitor");
    oled.setCursor(10, 48); oled.print("LoRa SX1278 Ra-02");
    oled.display();
  }

  loraOk = startLoRa();
  if (loraOk) Serial.printf("[LORA] listening on %.1f MHz SF%d\n", AG_LORA_FREQ / 1e6, AG_LORA_SF);
  else        Serial.println("[LORA] module NOT found - check wiring (3V3, NSS, RST, DIO0)");

  startNetwork();
  addEvent(0, "RX START", "Receiver started, waiting for TX");
  delay(1200);
}

void loop() {
  if (loraOk) pollLoRa();
  else {
    static uint32_t retry = 0;
    if (millis() - retry > 10000) { retry = millis(); loraOk = startLoRa(); }
  }
  server.handleClient();
  handleButton();
  updateAlarm();
  updateOled();
  delay(2);
}
