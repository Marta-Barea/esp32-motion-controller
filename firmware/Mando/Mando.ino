#include <Wire.h>
#include "Motion.h"

constexpr uint8_t MPU = 0x68;
Motion motion;
bool ready = false;
uint32_t previous;
int samples;
Sample total, first;
uint32_t lastReport;

bool setRegister(uint8_t reg, uint8_t value) {
  Wire.beginTransmission(MPU);
  Wire.write(reg);
  Wire.write(value);
  return Wire.endTransmission() == 0;
}

bool readRegisters(uint8_t reg, uint8_t count) {
  Wire.beginTransmission(MPU);
  Wire.write(reg);
  return Wire.endTransmission(false) == 0 && Wire.requestFrom(MPU, count) == count;
}

bool initialize() {
  Wire.beginTransmission(MPU);
  if (Wire.endTransmission() != 0 || !readRegisters(0x75, 1) || Wire.read() != MPU)
    return false;
  if (!setRegister(0x6B, 0x80)) return false;
  delay(120);
  return setRegister(0x6C, 0) && // habilitar los seis ejes
         setRegister(0x6B, 1) && // reloj PLL, salir del reposo
         setRegister(0x1A, 3) && // filtro digital ~42 Hz
         setRegister(0x1B, 8) && // ±500 grados/s
         setRegister(0x1C, 0);   // ±2 g
}

int16_t readWord() {
  uint16_t hi = Wire.read();
  return int16_t((hi << 8) | Wire.read());
}

bool measure(Sample &s) {
  if (!readRegisters(0x3B, 14)) return false;
  s.ax = readWord() / 16384.f;
  s.ay = readWord() / 16384.f;
  s.az = readWord() / 16384.f;
  readWord(); // temperatura
  for (float &v : s.gyro) v = readWord() / 65.5f;
  return true;
}

void startCalibration() {
  lastReport = millis();
  samples = 0;
  total = {};
  Serial.println(R"({"status":"Calibrating. Hold the controller still for one second."})");
}

void collect(const Sample &s) {
  if (millis() - lastReport > 1500) {
    lastReport = millis();
    Serial.printf(R"({"status":"Calibrating %d/100. Acceleration [g] %.2f %.2f %.2f. Rotation [°/s] %.1f %.1f %.1f"})",
                  samples, s.ax, s.ay, s.az, s.gyro[0], s.gyro[1], s.gyro[2]);
    Serial.println();
  }
  if (samples == 0) first = s;
  if (!s.stable(first)) {
    samples = 0;
    total = {};
    return;
  }
  total.ax += s.ax / 100;
  total.ay += s.ay / 100;
  total.az += s.az / 100;
  for (int i = 0; i < 3; ++i) total.gyro[i] += s.gyro[i] / 100;
  if (++samples == 100) {
    motion.calibrate(total);
    Serial.printf(R"({"status":"Neutral %.2f g. Offset [°/s] %.1f %.1f %.1f"})",
                  total.norm(), total.gyro[0], total.gyro[1], total.gyro[2]);
    Serial.println();
    Serial.println(R"({"status":"Ready. Send c to recalibrate."})");
  }
}

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
}

void loop() {
  if (!ready) {
    if (!initialize()) {
      Serial.println(R"({"error":"MPU-6050 not found at 0x68. Check 3V3, GND, SDA 21 and SCL 22."})");
      delay(1500);
      return;
    }
    Serial.println(R"({"status":"GY-521 detected at 0x68"})");
    delay(100);
    startCalibration();
    ready = true;
    previous = micros();
  }
  while (Serial.available()) {
    if (Serial.read() == 'c') startCalibration();
  }
  uint32_t now = micros();
  uint32_t elapsed = now - previous;
  if (elapsed < 10000) { delay(1); return; }
  previous = now;
  Sample s;
  if (!measure(s)) {
    Serial.println(R"({"error":"I2C read failed. Reconnecting."})");
    ready = false;
    return;
  }
  if (samples < 100) { collect(s); return; }
  bool fire = motion.update(s, fminf(elapsed * 1e-6f, 0.04f), millis());
  static bool transmit = false;
  transmit = !transmit;
  if (transmit || fire) {
    Serial.printf("{\"x\":%.2f,\"y\":%.2f,\"speed\":%.1f,\"impact\":%.2f,\"fire\":%s}\n",
                  motion.aim.x, motion.aim.y, motion.speed, motion.impact, fire ? "true" : "false");
  }
}
