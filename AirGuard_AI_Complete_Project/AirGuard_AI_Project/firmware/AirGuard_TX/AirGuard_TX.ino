/*
 * =====================================================================
 *  AirGuard AI  -  TRANSMITTER NODE (TX)
 *  AI-based Industrial Air Quality & Machine Health Monitor over LoRa
 * =====================================================================
 *  Board   : ESP32 DevKit V1 (ESP32-WROOM-32)
 *  Radio   : SX1278 LoRa module (Ra-02, 433 MHz)  [SX1276 865-868 MHz modules also OK]
 *  Sensors : MQ-135  air quality (CO2 / NH3 / smoke / VOC)
 *            MQ-2    combustible gas (LPG / methane / H2 / smoke) -> gas leak
 *            MQ-3    alcohol / solvent vapour
 *            SW-420  machine vibration
 *            DHT11   temperature + humidity (also used to compensate MQ readings)
 *
 *  Edge AI running on the ESP32:
 *    1. Temperature / humidity compensation of the MQ gas sensors
 *    2. Adaptive baseline learning (exponentially weighted mean / variance)
 *    3. Z-score anomaly detection on every channel (3-sample confirmation)
 *    4. Trend analysis - least-squares slope -> "rapid rise" detection
 *    5. Logistic risk-scoring model  -> risk 0..100 %
 *    6. Rule-based threat classifier (gas leak, fire risk, solvent vapour,
 *       poor air, machine vibration, structural risk, heat stress)
 *    7. Sensor malfunction detection (open wire, saturation, frozen sensor,
 *       stuck vibration output, DHT11 failure)
 *
 *  Libraries (Arduino Library Manager):
 *    - "LoRa" by Sandeep Mistry
 *    - "DHT sensor library" by Adafruit (+ "Adafruit Unified Sensor")
 *  Board package: esp32 by Espressif (2.0.x or 3.x)
 *
 *  ------------------------------ WIRING ---------------------------------
 *  SX1278 (Ra-02)  ESP32          | MQ modules (5 V) -> ALWAYS use a divider:
 *    VCC   -> 3V3  (NOT 5 V!)     |   MQ AO --[10k]--+--> ESP32 ADC pin
 *    GND   -> GND                 |                  |
 *    SCK   -> GPIO 18             |                [20k]
 *    MISO  -> GPIO 19             |                  |
 *    MOSI  -> GPIO 23             |                 GND   (5 V -> 3.33 V)
 *    NSS   -> GPIO 5              |
 *    RST   -> GPIO 14             | MQ-135 AO -> divider -> GPIO 34
 *    DIO0  -> GPIO 2              | MQ-2   AO -> divider -> GPIO 35
 *    ANT   -> 433 MHz antenna     | MQ-3   AO -> divider -> GPIO 32
 *  (never power the LoRa module   | MQ VCC -> 5V (VIN), GND -> GND
 *   without the antenna)          |
 *  SW-420 DO -> GPIO 27  (VCC 3V3)| DHT11 DATA -> GPIO 4 (10k pull-up to 3V3)
 *  Buzzer    -> GPIO 25 (NPN driver for 5 V buzzer)
 *  Red LED   -> GPIO 26 -> 220R -> GND
 *  Green LED -> GPIO 13 -> 220R -> GND
 *  BOOT button (GPIO 0) held while powering on = force R0 re-calibration
 *
 *  Only ADC1 pins (32-39) are used for the gas sensors (ADC2 conflicts
 *  with the Wi-Fi radio and with some boot-strap pins).
 * =====================================================================
 */

#include <SPI.h>
#include <LoRa.h>
#include <DHT.h>
#include <Preferences.h>
#include <math.h>
#include "airguard_packet.h"

// ============================ USER SETTINGS ============================
#define NODE_ID              1        // give every TX node its own number (1..254)
#define SAMPLE_PERIOD_MS     1000     // one AI cycle per second
#define TX_PERIOD_NORMAL_MS  5000     // LoRa packet interval while normal (~2.5 % duty at SF7)
#define TX_PERIOD_ALERT_MS   3000     // faster updates during warning / danger / fault (~4 % duty at SF7)
#define WARMUP_SECONDS       120      // MQ heater pre-heat time after power-on
#define CALIB_SAMPLES        60       // samples averaged for R0 calibration
#define SERIAL_CSV           true     // print CSV lines (useful to build AI datasets)

// --- pins ---
#define PIN_MQ135            34
#define PIN_MQ2              35
#define PIN_MQ3              32
#define PIN_VIB              27
#define PIN_DHT              4
#define DHT_TYPE             DHT11
#define PIN_BUZZER           25
#define PIN_LED_RED          26
#define PIN_LED_GREEN        13
#define PIN_CAL_BUTTON       0        // BOOT button

#define LORA_SCK             18
#define LORA_MISO            19
#define LORA_MOSI            23
#define LORA_NSS             5
#define LORA_RST             14
#define LORA_DIO0            2

#define VIB_ACTIVE_HIGH      true     // SW-420: DO goes HIGH while vibrating (set false if inverted)

// --- analog front end ---
#define VC_SENSOR            5.0f     // MQ circuit supply voltage
#define DIVIDER_RATIO        1.5f     // (10k + 20k) / 20k
#define RL_KOHM              10.0f    // load resistor on the MQ module (check your board: 1k or 10k)
#define ADC_AVG_SAMPLES      16

// --- alarm thresholds (edit for your plant / local regulations) ---
//                        WARNING    DANGER
#define MQ135_WARN_PPM     1000.0f
#define MQ135_DANGER_PPM   2000.0f
#define MQ2_WARN_PPM       1000.0f    // ~5 % of LPG lower explosive limit
#define MQ2_DANGER_PPM     2100.0f    // ~10 % of LPG lower explosive limit
#define MQ3_WARN_MGL          0.5f
#define MQ3_DANGER_MGL        1.5f
#define VIB_WARN_PPS         15.0f    // vibration pulses per second
#define VIB_DANGER_PPS       40.0f
#define TEMP_WARN_C          40.0f
#define TEMP_DANGER_C        48.0f    // DHT11 range ends at 50 C
#define HUM_HIGH_WARN        85.0f
#define HUM_LOW_WARN         20.0f

// --- AI tuning ---
#define Z_ANOMALY            4.0f     // |z| above this = anomaly
#define ANOMALY_CONFIRM      3        // consecutive anomalous samples needed
#define LEARN_FAST_SECONDS   300      // fast baseline learning after warm-up
#define ALPHA_FAST           0.10f
#define ALPHA_SLOW           0.01f
#define TREND_WINDOW         10       // samples used for slope estimation
#define STUCK_WINDOW_S       120      // no change for this long = frozen sensor
#define STUCK_RANGE_MV       3        // "no change" means range below this (mV)
#define VIB_STUCK_S          30       // vibration output active this long with no edges = fault
// =======================================================================

// ------------------------- Online statistics (AI baseline) -------------------------
struct OnlineStat {
  float mean = 0, var = 0;
  bool  init = false;
  float minStd;                               // noise floor so tiny noise does not create huge z
  explicit OnlineStat(float floorStd = 1.0f) : minStd(floorStd) {}
  void update(float x, float alpha) {
    if (!init) { mean = x; var = minStd * minStd; init = true; return; }
    float d = x - mean;
    mean += alpha * d;
    var   = (1.0f - alpha) * (var + alpha * d * d);   // exponentially weighted variance
  }
  float z(float x) const {
    if (!init) return 0;
    float sd = sqrtf(var);
    if (sd < minStd) sd = minStd;
    return (x - mean) / sd;
  }
};

// ------------------------- Trend estimator (least squares slope) -------------------------
struct Trend {
  float buf[TREND_WINDOW];
  uint8_t n = 0, head = 0;
  void push(float v) { buf[head] = v; head = (head + 1) % TREND_WINDOW; if (n < TREND_WINDOW) n++; }
  float slope() const {                       // units per second
    if (n < 4) return 0;
    float sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (uint8_t i = 0; i < n; i++) {
      uint8_t idx = (head + TREND_WINDOW - n + i) % TREND_WINDOW;
      float x = i, y = buf[idx];
      sx += x; sy += y; sxx += x * x; sxy += x * y;
    }
    float den = n * sxx - sx * sx;
    if (den == 0) return 0;
    return ((n * sxy - sx * sy) / den) * (1000.0f / SAMPLE_PERIOD_MS);
  }
};

// ------------------------- Gas channel -------------------------
struct GasChannel {
  const char *name;
  uint8_t pin;
  float a, b, offset;        // concentration = a * (Rs/R0)^b + offset  (datasheet curve fit)
  float cleanRatio;          // Rs/R0 in clean air
  float warn, danger;        // alarm levels
  float riseLimit;           // "rapid rise" slope (units / s)
  uint16_t fOpen, fSat, fStuck;  // fault bits for this channel

  float r0 = 10.0f;          // calibrated sensor resistance in clean air (kOhm)
  float value = 0;           // concentration
  float mv = 0;              // ADC pin voltage (mV)
  uint16_t raw = 0;
  float z = 0;
  int anomalyCount = 0;
  bool anomaly = false;
  OnlineStat stat;
  Trend trend;
  int openCnt = 0, satCnt = 0;
  float stuckMin = 1e9, stuckMax = -1e9;
  uint32_t stuckStart = 0;

  GasChannel(const char *n, uint8_t p, float a_, float b_, float off, float clean,
             float w, float d, float rise, uint16_t fo, uint16_t fs, uint16_t fst)
    : name(n), pin(p), a(a_), b(b_), offset(off), cleanRatio(clean),
      warn(w), danger(d), riseLimit(rise), fOpen(fo), fSat(fs), fStuck(fst) {}
};

GasChannel mq135( "MQ135", PIN_MQ135, 110.47f, -2.862f, 400.0f, 3.6f,
                     MQ135_WARN_PPM, MQ135_DANGER_PPM, 60.0f,
                     FAULT_MQ135_OPEN, FAULT_MQ135_SAT, FAULT_MQ135_STUCK );
GasChannel mq2  ( "MQ2",   PIN_MQ2,   574.25f, -2.222f, 0.0f, 9.83f,
                     MQ2_WARN_PPM, MQ2_DANGER_PPM, 80.0f,
                     FAULT_MQ2_OPEN, FAULT_MQ2_SAT, FAULT_MQ2_STUCK );
GasChannel mq3  ( "MQ3",   PIN_MQ3,   0.3934f, -1.504f, 0.0f, 60.0f,
                     MQ3_WARN_MGL, MQ3_DANGER_MGL, 0.05f,
                     FAULT_MQ3_OPEN, FAULT_MQ3_SAT, FAULT_MQ3_STUCK );
GasChannel *gas[3] = { &mq135, &mq2, &mq3 };

// ------------------------- Vibration -------------------------
volatile uint32_t vibPulses = 0;
volatile uint32_t vibLastUs = 0;
float vibIndex = 0;
OnlineStat vibStat(1.0f);
float zVib = 0;
int vibAnomalyCount = 0;
bool vibAnomaly = false;
uint32_t vibActiveSince = 0;

void IRAM_ATTR vibISR() {
  uint32_t now = micros();
  if (now - vibLastUs > 2000) {          // 2 ms software debounce
    vibPulses++;
    vibLastUs = now;
  }
}

// ------------------------- DHT11 -------------------------
DHT dht(PIN_DHT, DHT_TYPE);
float tempC = 25.0f, humidity = 50.0f;    // last good values (safe defaults)
int dhtFailCount = 0;
bool dhtOk = false;
uint32_t lastDhtMs = 0;

// ------------------------- State -------------------------
Preferences prefs;
uint32_t bootMs, lastSampleMs = 0, lastTxMs = 0, seq = 0;
bool loraOk = false;
bool warmedUp = false, calibrated = false;
uint32_t learnStartS = 0;
uint8_t riskPct = 0, status = STATUS_WARMUP, lastStatus = 255, lastSentStatus = 255;
uint16_t alertFlags = 0, faultFlags = FAULT_WARMUP;

// =====================================================================
//                              HELPERS
// =====================================================================
uint32_t uptimeS() { return (millis() - bootMs) / 1000; }

float readMilliVolts(uint8_t pin, uint16_t *rawOut) {
  uint32_t sumMv = 0, sumRaw = 0;
  for (int i = 0; i < ADC_AVG_SAMPLES; i++) {
    sumMv  += analogReadMilliVolts(pin);
    sumRaw += analogRead(pin);
    delayMicroseconds(200);
  }
  *rawOut = sumRaw / ADC_AVG_SAMPLES;
  return (float)sumMv / ADC_AVG_SAMPLES;
}

// sensor resistance Rs in kOhm from the ADC pin voltage
float computeRs(float pinMv) {
  float vout = (pinMv / 1000.0f) * DIVIDER_RATIO;     // module AO voltage
  if (vout < 0.01f) vout = 0.01f;
  if (vout > VC_SENSOR - 0.01f) vout = VC_SENSOR - 0.01f;
  return RL_KOHM * (VC_SENSOR - vout) / vout;
}

// MQ sensors read differently at other temperatures / humidities.
// Correction factor fitted to the datasheet "Rs/Ro vs temperature & humidity"
// curves (normalised to 20 C / 33 % RH). Rs is divided by this factor.
float envCorrection() {
  const float CORA = 0.00035f, CORB = 0.02718f, CORC = 1.39538f, CORD = 0.0018f;
  float t = tempC, h = humidity;
  float cf = CORA * t * t - CORB * t + CORC - (h - 33.0f) * CORD;
  return constrain(cf, 0.6f, 1.4f);
}

float concentration(const GasChannel &g, float rs) {
  float ratio = (rs / envCorrection()) / g.r0;
  if (ratio < 0.01f) ratio = 0.01f;
  return g.a * powf(ratio, g.b) + g.offset;
}

void setAlarmOutputs() {
  bool danger = (status == STATUS_DANGER);
  bool warn   = (status == STATUS_WARNING || status == STATUS_FAULT);
  digitalWrite(PIN_LED_GREEN, (status == STATUS_NORMAL) ? HIGH : LOW);
  digitalWrite(PIN_LED_RED, danger ? HIGH : (warn ? ((millis() / 500) % 2) : LOW));
  if (danger)      digitalWrite(PIN_BUZZER, (millis() / 250) % 2);          // fast beeping
  else if (warn)   digitalWrite(PIN_BUZZER, ((millis() / 100) % 20) == 0);  // short chirp every 2 s
  else             digitalWrite(PIN_BUZZER, LOW);
}

// =====================================================================
//                               LoRa
// =====================================================================
bool startLoRa() {
  SPI.begin(LORA_SCK, LORA_MISO, LORA_MOSI, LORA_NSS);
  LoRa.setPins(LORA_NSS, LORA_RST, LORA_DIO0);
  if (!LoRa.begin(AG_LORA_FREQ)) return false;
  LoRa.setSpreadingFactor(AG_LORA_SF);
  LoRa.setSignalBandwidth(AG_LORA_BW);
  LoRa.setCodingRate4(AG_LORA_CR);
  LoRa.setSyncWord(AG_LORA_SYNC);
  LoRa.setTxPower(AG_LORA_TXPOWER);
  LoRa.enableCrc();
  return true;
}

// =====================================================================
//                        CALIBRATION (R0)
// =====================================================================
void calibrate() {
  Serial.println("[CAL] calibrating R0 in CLEAN AIR - keep the sensors away from gas ...");
  float sum[3] = { 0, 0, 0 };
  for (int s = 0; s < CALIB_SAMPLES; s++) {
    for (int i = 0; i < 3; i++) {
      uint16_t raw;
      sum[i] += computeRs(readMilliVolts(gas[i]->pin, &raw)) / envCorrection();
    }
    digitalWrite(PIN_LED_GREEN, s % 2);
    delay(250);
  }
  prefs.begin("airguard", false);
  for (int i = 0; i < 3; i++) {
    gas[i]->r0 = (sum[i] / CALIB_SAMPLES) / gas[i]->cleanRatio;
    prefs.putFloat(gas[i]->name, gas[i]->r0);
    Serial.printf("[CAL] %s R0 = %.2f kOhm\n", gas[i]->name, gas[i]->r0);
  }
  prefs.putBool("valid", true);
  prefs.end();
  calibrated = true;
}

bool loadCalibration() {
  prefs.begin("airguard", true);
  bool ok = prefs.getBool("valid", false);
  if (ok) for (int i = 0; i < 3; i++) gas[i]->r0 = prefs.getFloat(gas[i]->name, 10.0f);
  prefs.end();
  if (ok) for (int i = 0; i < 3; i++) Serial.printf("[CAL] loaded %s R0 = %.2f kOhm\n", gas[i]->name, gas[i]->r0);
  return ok;
}

// =====================================================================
//                SENSOR MALFUNCTION DETECTION (AI health check)
// =====================================================================
void checkGasFaults(GasChannel &g) {
  // open circuit / sensor missing: pin voltage near 0 V
  if (g.mv < 30) g.openCnt++; else g.openCnt = 0;
  if (g.openCnt >= 5) faultFlags |= g.fOpen;

  // saturation: pin at ADC full scale (short, missing divider, or extreme gas)
  if (g.mv > 3150) g.satCnt++; else g.satCnt = 0;
  if (g.satCnt >= 10) faultFlags |= g.fSat;

  // frozen sensor: the reading has not moved at all for STUCK_WINDOW_S
  uint32_t now = uptimeS();
  if (g.stuckStart == 0) { g.stuckStart = now; g.stuckMin = g.stuckMax = g.mv; }
  g.stuckMin = min(g.stuckMin, g.mv);
  g.stuckMax = max(g.stuckMax, g.mv);
  if (g.stuckMax - g.stuckMin > STUCK_RANGE_MV) {          // it moved -> restart window
    g.stuckStart = now; g.stuckMin = g.stuckMax = g.mv;
  } else if (now - g.stuckStart > STUCK_WINDOW_S && g.mv > 30 && g.mv < 3150) {
    faultFlags |= g.fStuck;
  }
}

void readDht() {
  if (millis() - lastDhtMs < 2000) return;    // DHT11 allows ~1 reading per second
  lastDhtMs = millis();
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  bool plausible = !isnan(t) && !isnan(h) && t > -5 && t < 60 && h > 1 && h <= 100;
  if (plausible) { tempC = t; humidity = h; dhtFailCount = 0; dhtOk = true; }
  else if (++dhtFailCount >= 3) dhtOk = false;
}

// =====================================================================
//                         ONE AI CYCLE
// =====================================================================
void runCycle() {
  uint32_t t = uptimeS();
  faultFlags = 0;
  alertFlags = 0;

  // ---------- 1. acquire ----------
  readDht();
  for (int i = 0; i < 3; i++) {
    GasChannel &g = *gas[i];
    g.mv = readMilliVolts(g.pin, &g.raw);
    g.value = concentration(g, computeRs(g.mv));
    g.trend.push(g.value);
  }
  noInterrupts();
  uint32_t pulses = vibPulses; vibPulses = 0;
  interrupts();
  vibIndex = pulses * (1000.0f / SAMPLE_PERIOD_MS);

  bool vibLevel = digitalRead(PIN_VIB) == (VIB_ACTIVE_HIGH ? HIGH : LOW);
  if (vibLevel && pulses == 0) { if (vibActiveSince == 0) vibActiveSince = t; }
  else vibActiveSince = 0;
  if (vibActiveSince && t - vibActiveSince > VIB_STUCK_S) faultFlags |= FAULT_VIB_STUCK;
  if (!dhtOk && t > 10) faultFlags |= FAULT_DHT;

  // ---------- 2. warm-up & calibration ----------
  if (!warmedUp) {
    faultFlags |= FAULT_WARMUP;
    status = STATUS_WARMUP;
    riskPct = 0;
    if (t >= WARMUP_SECONDS) {
      warmedUp = true;
      if (!calibrated) calibrate();
      learnStartS = uptimeS();
    }
    return;
  }

  // ---------- 3. sensor health ----------
  for (int i = 0; i < 3; i++) checkGasFaults(*gas[i]);

  // ---------- 4. adaptive baseline + z-score anomaly detection ----------
  float alpha = (t - learnStartS < LEARN_FAST_SECONDS) ? ALPHA_FAST : ALPHA_SLOW;
  float maxZ = 0;
  for (int i = 0; i < 3; i++) {
    GasChannel &g = *gas[i];
    g.z = g.stat.z(g.value);
    if (fabsf(g.z) > Z_ANOMALY) g.anomalyCount++; else g.anomalyCount = 0;
    g.anomaly = g.anomalyCount >= ANOMALY_CONFIRM;
    // learn ONLY from normal-looking data, so a slow leak is never "learned" as normal
    if (!g.anomaly && g.value < g.warn) g.stat.update(g.value, alpha);
    maxZ = max(maxZ, fabsf(g.z));
  }
  zVib = vibStat.z(vibIndex);
  if (fabsf(zVib) > Z_ANOMALY) vibAnomalyCount++; else vibAnomalyCount = 0;
  vibAnomaly = vibAnomalyCount >= ANOMALY_CONFIRM;
  if (!vibAnomaly && vibIndex < VIB_WARN_PPS) vibStat.update(vibIndex, alpha);
  maxZ = max(maxZ, fabsf(zVib));

  // ---------- 5. normalised features ----------
  float n135  = mq135.value / mq135.danger;
  float n2    = mq2.value   / mq2.danger;
  float n3    = mq3.value   / mq3.danger;
  float nVib  = vibIndex    / VIB_DANGER_PPS;
  float nHeat = dhtOk ? max(0.0f, (tempC - 35.0f) / (TEMP_DANGER_C - 35.0f)) : 0.0f;
  bool  rapidRise = false;
  for (int i = 0; i < 3; i++)
    if (gas[i]->trend.slope() > gas[i]->riseLimit) rapidRise = true;
  bool anyAnomaly = mq135.anomaly || mq2.anomaly || mq3.anomaly || vibAnomaly;

  // ---------- 6. logistic risk model ----------
  //   risk = sigmoid( w0 + sum(w_i * x_i) )   -> probability-like score 0..1
  float x = -4.5f
            + 6.0f * min(n135,  2.0f)
            + 6.0f * min(n2,    2.0f)
            + 6.0f * min(n3,    2.0f)
            + 4.0f * min(nVib,  2.0f)
            + 3.0f * min(nHeat, 2.0f)
            + (anyAnomaly ? 0.25f * min(maxZ, 8.0f) : 0.0f)
            + (rapidRise ? 0.8f : 0.0f);
  float risk = 1.0f / (1.0f + expf(-x));
  riskPct = (uint8_t)constrain((int)(risk * 100.0f + 0.5f), 0, 100);

  // ---------- 7. threat classification ----------
  bool hot = dhtOk && tempC >= TEMP_WARN_C;
  if (mq135.value >= mq135.warn)   alertFlags |= ALERT_POOR_AIR;
  if (mq2.value   >= mq2.warn)     alertFlags |= ALERT_GAS_LEAK;
  if (mq3.value   >= mq3.warn)     alertFlags |= ALERT_SOLVENT_VAPOUR;
  if (vibIndex    >= VIB_WARN_PPS) alertFlags |= ALERT_HIGH_VIBRATION;
  if (hot)                         alertFlags |= ALERT_HIGH_TEMP;
  if (dhtOk && (humidity >= HUM_HIGH_WARN || humidity <= HUM_LOW_WARN)) alertFlags |= ALERT_HUMIDITY;
  if (rapidRise)  alertFlags |= ALERT_RAPID_RISE;
  if (anyAnomaly) alertFlags |= ALERT_AI_ANOMALY;
  // combustible gas together with smoke/VOC or with high temperature -> fire risk
  if (mq2.value >= mq2.warn && (mq135.value >= mq135.warn || hot)) alertFlags |= ALERT_FIRE_RISK;
  // gas leak while a machine vibrates strongly -> structural / ignition (spark) risk
  if (mq2.value >= mq2.warn && vibIndex >= VIB_WARN_PPS) alertFlags |= ALERT_STRUCTURAL_RISK;
  if (faultFlags) alertFlags |= ALERT_SENSOR_FAULT;

  // ---------- 8. overall status ----------
  bool danger = mq135.value >= mq135.danger || mq2.value >= mq2.danger ||
                mq3.value >= mq3.danger || vibIndex >= VIB_DANGER_PPS ||
                (dhtOk && tempC >= TEMP_DANGER_C) || riskPct >= 75 ||
                (alertFlags & (ALERT_FIRE_RISK | ALERT_STRUCTURAL_RISK));
  bool warning = (alertFlags & ~ALERT_SENSOR_FAULT) || riskPct >= 40;
  if (danger)            status = STATUS_DANGER;
  else if (faultFlags)   status = STATUS_FAULT;
  else if (warning)      status = STATUS_WARNING;
  else                   status = STATUS_NORMAL;
}

// =====================================================================
//                          SEND PACKET (LoRa)
// =====================================================================
void sendPacket() {
  AgPacket p = {};
  p.magic = AG_MAGIC;  p.version = AG_PROTO_VERSION;  p.nodeId = NODE_ID;
  p.seq = seq++;       p.uptimeS = uptimeS();
  p.mq135ppm = mq135.value;  p.mq2ppm = mq2.value;  p.mq3mgL = mq3.value;  p.vibIndex = vibIndex;
  p.tempC = tempC;  p.humidity = humidity;
  p.z135 = mq135.z;  p.z2 = mq2.z;  p.z3 = mq3.z;  p.zVib = zVib;
  p.riskPct = riskPct;  p.status = status;
  p.alertFlags = alertFlags;  p.faultFlags = faultFlags;
  p.raw135 = mq135.raw;  p.raw2 = mq2.raw;  p.raw3 = mq3.raw;
  p.checksum = agChecksum(&p);

  if (!loraOk) return;
  LoRa.beginPacket();
  LoRa.write((const uint8_t *)&p, sizeof(p));
  LoRa.endPacket();               // blocking; ~123 ms air-time at SF7 / 125 kHz
  lastSentStatus = status;
}

void printCsv() {
  static bool header = false;
  if (!header) {
    Serial.println("t_s,mq135_ppm,mq2_ppm,mq3_mgL,vib_pps,temp_C,hum_pct,z135,z2,z3,zvib,risk,status,alerts,faults");
    header = true;
  }
  Serial.printf("%lu,%.1f,%.1f,%.3f,%.1f,%.1f,%.1f,%.2f,%.2f,%.2f,%.2f,%u,%u,0x%03X,0x%03X\n",
                (unsigned long)uptimeS(), mq135.value, mq2.value, mq3.value, vibIndex,
                tempC, humidity, mq135.z, mq2.z, mq3.z, zVib, riskPct, status, alertFlags, faultFlags);
}

// =====================================================================
//                           SETUP / LOOP
// =====================================================================
void setup() {
  Serial.begin(115200);
  delay(300);
  bootMs = millis();
  Serial.println("\n=== AirGuard AI - TX node (LoRa) ===");

  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_LED_RED, OUTPUT);
  pinMode(PIN_LED_GREEN, OUTPUT);
  pinMode(PIN_CAL_BUTTON, INPUT_PULLUP);
  pinMode(PIN_VIB, INPUT);
  analogReadResolution(12);
  attachInterrupt(digitalPinToInterrupt(PIN_VIB), vibISR, VIB_ACTIVE_HIGH ? RISING : FALLING);
  dht.begin();

  // noise floors for the z-score (in the unit of each channel)
  mq135.stat.minStd = 15.0f;   // ppm
  mq2.stat.minStd   = 5.0f;    // ppm
  mq3.stat.minStd   = 0.01f;   // mg/L

  bool forceCal = digitalRead(PIN_CAL_BUTTON) == LOW;
  calibrated = !forceCal && loadCalibration();
  if (forceCal) Serial.println("[CAL] BOOT held -> new calibration after warm-up");

  loraOk = startLoRa();
  if (loraOk) Serial.printf("[LORA] ready  %.1f MHz  SF%d  BW %.0f kHz\n",
                            AG_LORA_FREQ / 1e6, AG_LORA_SF, AG_LORA_BW / 1e3);
  else        Serial.println("[LORA] module NOT found - check wiring (3V3, NSS, RST, DIO0)");
  Serial.printf("[INFO] node %d | warm-up %d s\n", NODE_ID, WARMUP_SECONDS);
}

void loop() {
  uint32_t now = millis();
  if (now - lastSampleMs >= SAMPLE_PERIOD_MS) {
    lastSampleMs = now;
    runCycle();
    if (SERIAL_CSV) printCsv();
    if (status != lastStatus) {
      const char *names[] = { "WARM-UP", "NORMAL", "WARNING", "DANGER", "SENSOR FAULT" };
      Serial.printf("[AI] status -> %s  (risk %u%%, alerts 0x%03X, faults 0x%03X)\n",
                    names[status], riskPct, alertFlags, faultFlags);
      lastStatus = status;
    }
    // adaptive reporting: slow when normal, fast when something is wrong,
    // and immediately when the status changes
    uint32_t period = (status == STATUS_NORMAL || status == STATUS_WARMUP) ? TX_PERIOD_NORMAL_MS
                                                                           : TX_PERIOD_ALERT_MS;
    if ((status != lastSentStatus && now - lastTxMs >= 1500) || now - lastTxMs >= period) {
      lastTxMs = now;
      sendPacket();
    }
  }
  // retry the radio if it was missing at boot (loose wire fixed later)
  static uint32_t lastLoraRetry = 0;
  if (!loraOk && now - lastLoraRetry > 10000) {
    lastLoraRetry = now;
    loraOk = startLoRa();
    if (loraOk) Serial.println("[LORA] module found");
  }
  setAlarmOutputs();
  delay(5);
}
