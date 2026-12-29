/*
 * airguard_packet.h
 * ------------------------------------------------------------
 * Shared data packet for AirGuard AI (TX -> RX over LoRa).
 * IMPORTANT: this file must be IDENTICAL in AirGuard_TX and AirGuard_RX.
 * ------------------------------------------------------------
 */
#pragma once
#include <stdint.h>
#include <stddef.h>

#define AG_MAGIC          0xA16A      // packet signature
#define AG_PROTO_VERSION  3

// ---------- LoRa radio settings (must match on TX and RX) ----------
// 433E6  : SX1278 Ra-02 (433 MHz). In India 433-434.79 MHz is licence-exempt only for
//          very-low-power devices (10 mW e.r.p., 10 % duty cycle), so keep TX power low.
// 866E6  : SX1276 / RFM95 865-868 MHz modules - the band India allows for LoRa-type
//          data links (up to 500 mW e.r.p., <= 200 kHz, <= 2.5 % duty). Preferred for a
//          permanent industrial installation.  (868E6 = EU, 915E6 = US)
#define AG_LORA_FREQ      433E6
#define AG_LORA_SF        7           // spreading factor 7..12 (SF7: ~123 ms air-time per packet)
#define AG_LORA_BW        125E3       // bandwidth
#define AG_LORA_CR        5           // coding rate 4/5
#define AG_LORA_SYNC      0x3A        // private sync word: ignores other LoRa networks
#define AG_LORA_TXPOWER   10          // dBm (2..20). 10 dBm = 10 mW. Raise only where the rules allow.

// ---------- Alert bit flags (threats detected by the TX edge-AI) ----------
enum AlertFlags : uint16_t {
  ALERT_NONE            = 0,
  ALERT_POOR_AIR        = 1 << 0,   // MQ135 high  (CO2 / NH3 / smoke / VOC)
  ALERT_GAS_LEAK        = 1 << 1,   // MQ2 high    (LPG / methane / H2 / smoke)
  ALERT_SOLVENT_VAPOUR  = 1 << 2,   // MQ3 high    (alcohol / solvent vapour)
  ALERT_HIGH_VIBRATION  = 1 << 3,   // machine vibration above limit
  ALERT_RAPID_RISE      = 1 << 4,   // gas concentration rising very fast
  ALERT_AI_ANOMALY      = 1 << 5,   // statistical anomaly (z-score) on any channel
  ALERT_FIRE_RISK       = 1 << 6,   // combustible gas + smoke, or gas + high temperature
  ALERT_STRUCTURAL_RISK = 1 << 7,   // gas leak + strong vibration together
  ALERT_SENSOR_FAULT    = 1 << 8,   // at least one sensor malfunction (see faultFlags)
  ALERT_HIGH_TEMP       = 1 << 9,   // DHT11 temperature above limit (heat stress / overheating)
  ALERT_HUMIDITY        = 1 << 10   // humidity outside the safe band
};

// ---------- Sensor malfunction bit flags ----------
enum FaultFlags : uint16_t {
  FAULT_NONE            = 0,
  FAULT_MQ135_OPEN      = 1 << 0,   // reading stuck near 0 V  -> wire broken / sensor missing
  FAULT_MQ135_SAT       = 1 << 1,   // reading stuck at full scale -> short / divider missing
  FAULT_MQ135_STUCK     = 1 << 2,   // no variation for a long time -> frozen sensor / dead heater
  FAULT_MQ2_OPEN        = 1 << 3,
  FAULT_MQ2_SAT         = 1 << 4,
  FAULT_MQ2_STUCK       = 1 << 5,
  FAULT_MQ3_OPEN        = 1 << 6,
  FAULT_MQ3_SAT         = 1 << 7,
  FAULT_MQ3_STUCK       = 1 << 8,
  FAULT_VIB_STUCK       = 1 << 9,   // vibration output stuck active (sensor fault / loose module)
  FAULT_WARMUP          = 1 << 10,  // sensors still pre-heating, values not yet trusted
  FAULT_DHT             = 1 << 11   // DHT11 not answering / implausible values
};

// ---------- Overall status ----------
enum AgStatus : uint8_t {
  STATUS_WARMUP  = 0,
  STATUS_NORMAL  = 1,
  STATUS_WARNING = 2,
  STATUS_DANGER  = 3,
  STATUS_FAULT   = 4
};

// ---------- The packet (packed, 66 bytes -> short LoRa air-time) ----------
typedef struct __attribute__((packed)) {
  uint16_t magic;          // AG_MAGIC
  uint8_t  version;        // AG_PROTO_VERSION
  uint8_t  nodeId;         // TX node number (supports several TX nodes)
  uint32_t seq;            // packet counter (RX uses it to count lost packets)
  uint32_t uptimeS;        // TX uptime in seconds

  float    mq135ppm;       // air quality (CO2-equivalent ppm)
  float    mq2ppm;         // combustible gas (LPG-equivalent ppm)
  float    mq3mgL;         // alcohol / solvent vapour (mg/L)
  float    vibIndex;       // vibration pulses per second (0..~100)
  float    tempC;          // DHT11 temperature (deg C)
  float    humidity;       // DHT11 relative humidity (%)

  float    z135;           // AI anomaly z-scores per channel
  float    z2;
  float    z3;
  float    zVib;

  uint8_t  riskPct;        // AI risk score 0..100 %
  uint8_t  status;         // AgStatus
  uint16_t alertFlags;     // AlertFlags bitmask
  uint16_t faultFlags;     // FaultFlags bitmask
  uint16_t raw135;         // raw ADC values (0..4095) for diagnostics
  uint16_t raw2;
  uint16_t raw3;
  uint16_t checksum;       // weighted checksum of all previous bytes
} AgPacket;

static inline uint16_t agChecksum(const AgPacket *p) {
  const uint8_t *b = (const uint8_t *)p;
  uint16_t s = 0;
  for (size_t i = 0; i < sizeof(AgPacket) - sizeof(uint16_t); i++) s = (uint16_t)(s + b[i] * (uint16_t)(i + 1));
  return s;
}
