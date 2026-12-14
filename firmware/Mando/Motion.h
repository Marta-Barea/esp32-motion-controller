#pragma once
#include <math.h>
#include <stdint.h>

// GY-521 horizontal, componentes hacia arriba. Unidades en grados y segundos.
constexpr int AXIS = 1;      // 0 = X, 1 = Y, 2 = Z
constexpr int SIGN = 1;      // 1 o -1
constexpr float THRESHOLD = 210.0f; // grados/s
constexpr float IMPACT = 0.53f; // cambio de aceleración en g durante 30 ms
constexpr uint32_t COOLDOWN = 650;  // ms
static_assert(AXIS >= 0 && AXIS < 3 && (SIGN == 1 || SIGN == -1), "Gesto no válido");

struct Sample {
  float ax, ay, az; // g
  float gyro[3];    // grados/s
  float norm() const { return sqrtf(ax*ax + ay*ay + az*az); }
  bool stable(const Sample &first) const {
    // Comprobar la variación sin confundir el offset constante con un giro.
    if (norm() < .55f || norm() > 1.45f ||
        fabsf(ax-first.ax) > .09f || fabsf(ay-first.ay) > .09f ||
        fabsf(az-first.az) > .09f) return false;
    for (int i=0; i<3; ++i)
      if (fabsf(gyro[i]) > 75 || fabsf(gyro[i]-first.gyro[i]) > 9) return false;
    return true;
  }
  float roll() const { return atan2f(ay, az) * 57.29578f; }
  float pitch() const { return atan2f(-ax, hypotf(ay, az)) * 57.29578f; }
};

struct Aim { float x, y; };

class Motion {
  float gravity = 1;
  float bias[3] = {};
  Aim neutral{}, angle{}, smooth{}, locked{};
  float heading = 0;
  float headingAt[12] = {};
  // A 100 Hz, recuperar la mira 120 ms antes del impulso.
  Aim history[12] = {};
  Sample recent[3] = {};
  int accelCursor = 0;
  bool primed = false;
  int cursor = 0;
  bool armed = true;
  uint32_t lastShot = 0;
  int quiet = 0;

  static float wrap(float x) {
    return x > 180 ? x - 360 : (x < -180 ? x + 360 : x);
  }

public:
  Aim aim{};
  float speed = 0, impact = 0;

  void calibrate(const Sample &avg) {
    *this = Motion();
    for (int i = 0; i < 3; ++i) bias[i] = avg.gyro[i];
    for (Sample &last : recent) last = avg;
    gravity = avg.norm();
    neutral = angle = {avg.roll(), avg.pitch()};
  }

  bool update(const Sample &s, float dt, uint32_t now) {
    // Filtro complementario. Ignorar la aceleración lineal fuerte durante el golpe.
    float k = fabsf(s.norm() - gravity) < 0.15f ? dt / (0.32f + dt) : 0;
    angle.x = wrap(angle.x + (s.gyro[0] - bias[0]) * dt);
    angle.y += (s.gyro[1] - bias[1]) * dt;
    angle.x = wrap(angle.x + k * wrap(s.roll() - angle.x));
    angle.y += k * (s.pitch() - angle.y);
    float gain = dt / (0.045f + dt);
    // Giro alrededor de la vertical: proyectar el giroscopio sobre la
    // gravedad estimada aunque la mano esté inclinada. Derecha es positiva.
    float roll = angle.x / 57.29578f;
    float pitch = angle.y / 57.29578f;
    float yawRate = (s.gyro[0]-bias[0])*sinf(pitch) -
        cosf(pitch)*((s.gyro[1]-bias[1])*sinf(roll) + (s.gyro[2]-bias[2])*cosf(roll));
    if ((armed || now-lastShot > 460) && fabsf(yawRate) > 2.5f)
      heading = fmaxf(-25, fminf(25, heading + yawRate*dt));
    smooth.x += gain * (heading + .75f * wrap(angle.x - neutral.x) - smooth.x);
    smooth.y += gain * (neutral.y - angle.y - smooth.y);

    speed = SIGN * (s.gyro[AXIS] - bias[AXIS]);
    // Diferencia vectorial en cualquier dirección para reconocer un golpe seco.
    // Un giro por sí solo no dispara. El eje elegido ayuda si el golpe es más suave.
    const Sample &last = recent[accelCursor];
    float dx = s.ax - last.ax, dy = s.ay - last.ay, dz = s.az - last.az;
    impact = sqrtf(dx*dx + dy*dy + dz*dz);
    recent[accelCursor] = s;
    accelCursor = (accelCursor + 1) % 3;
    float threshold = speed >= THRESHOLD ? IMPACT * .78f : IMPACT;
    bool fire = armed && impact >= threshold && (primed || impact >= 1.4f * threshold);
    primed = impact >= .55f * threshold;
    if (fire) {
      locked = history[cursor];
      heading = headingAt[cursor];
      lastShot = now;
      armed = false;
    }
    history[cursor] = smooth;
    headingAt[cursor] = heading;
    cursor = (cursor + 1) % 12;
    if (!armed) {
      quiet = impact < .12f && fabsf(speed) < THRESHOLD * 0.35f ? quiet + 1 : 0;
      if (now - lastShot >= COOLDOWN && quiet >= 8) armed = true;
    }
    aim = !armed && now - lastShot < 460 ? locked : smooth;
    return fire;
  }
};
