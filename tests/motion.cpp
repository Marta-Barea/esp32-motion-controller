#include "../firmware/Mando/Motion.h"
#include <cassert>

int main() {
  Sample offset{0,0,.81f,{16,-14,2}};
  Sample moving = offset;
  moving.gyro[1] += 20;
  assert(offset.stable(offset));
  assert(!moving.stable(offset));
  assert(!Sample{}.stable(Sample{}));
  Motion biased;
  biased.calibrate(offset);
  for (int i=0; i<100; ++i) assert(!biased.update(offset,.01f,10*i));
  assert(biased.aim.x == 0 && biased.aim.y == 0);

  Motion motion;
  Sample still{0,0,1,{1,2,3}};
  motion.calibrate(still);
  uint32_t now = 0;
  auto read = [&](Sample s) {
    now += 10;
    return motion.update(s,.01f,now);
  };
  for (int i=0; i<150; i++) assert(!read(still));
  assert(motion.aim.x == 0 && motion.aim.y == 0);
  Sample right = still;
  right.gyro[2] -= 40;
  for (int i=0; i<40; i++) assert(!read(right));
  for (int i=0; i<60; i++) assert(!read(still));
  assert(fabsf(motion.aim.x-16)<.01 && motion.aim.y == 0);
  right.gyro[2] += 80;
  for (int i=0; i<80; i++) assert(!read(right));
  for (int i=0; i<60; i++) assert(!read(still));
  assert(fabsf(motion.aim.x+16)<.01);
  motion.calibrate(still);
  Sample tilt{-.17365,.33682,.92542,{1,2,3}};
  for (int i=0;i<300;i++) assert(!read(tilt));
  assert(fabsf(motion.aim.x-15)<.05 && fabsf(motion.aim.y+10)<.05);
  // Un giro rápido sin impacto mueve la mira, pero no dispara.
  Sample turn = tilt;
  turn.gyro[1] = 290;
  for (int i=0;i<7;i++) assert(!read(turn));
  Sample strike = tilt;
  strike.ax += .9f;
  assert(read(strike));
  assert(fabsf(motion.aim.y+10)<.05);
  // El rebote y las oscilaciones del mismo golpe no deben repetir el disparo.
  for (int i=0;i<75;i++) assert(!read(i%2 ? strike : tilt));
  for (int i=0;i<18;i++) assert(!read(tilt));
  strike = tilt;
  strike.az -= .88f;
  assert(read(strike));
  for (int i=0;i<75;i++) assert(!read(tilt));
  strike = tilt;
  strike.ay += .41f;
  assert(!read(strike));
  strike.ay += .2f;
  assert(read(strike));
  motion.calibrate(tilt);
  assert(!read(tilt));
  assert(fabsf(motion.aim.x)+fabsf(motion.aim.y)<.01);
}
