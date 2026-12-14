import * as T from 'three'
import { ball, group, halo, light, solid, tube, V } from './shapes.js'

function insect(scene) {
  const fly = group(scene)
  const ink = solid(0x22173d)
  const dark = solid(0x392054)
  const gleam = light(0xffffff)
  const wing = solid(0xadebff, { transparent: true, opacity: 0.8, depthWrite: false })
  const red = solid(0xff3f57, { roughness: 0.25, emissive: 0x770518 })
  const wings = []
  const aura = halo(fly, 0xff983a, 2.38, 0.73)
  aura.position.z = -0.45
  ball(fly, ink, 0.096, 0, 0, 0.32, 0.227, 0.232)
  ball(fly, dark, 0.24, -0.016, 0, 0.195, 0.181, 0.17)
  ball(fly, ink, -0.166, 0.032, 0.072, 0.237, 0.248, 0.239)
  for (const side of [-1, 1]) {
    const flap = group(fly, 0.063, 0.133, 0.122 * side)
    wings.push(flap)
    ball(flap, wing, 0, 0.285, 0, 0.151, 0.345, 0.042)
    ball(flap, gleam, -0.067, 0.45, 0.029, 0.035, 0.092, 0.01).rotation.z = 0.24
    const x = -0.207 + side * 0.128
    const z = 0.222 + side * 0.043
    ball(fly, red, x, 0.081, z, 0.136, 0.164, 0.124)
    ball(fly, ink, x - 0.027, 0.082, z + 0.102, 0.064, 0.091, 0.039)
    ball(fly, gleam, x - 0.05, 0.127, z + 0.14, 0.033)
    tube(
      fly,
      ink,
      [
        [-0.19, 0.18, 0.11],
        [x, 0.31, 0.14],
        [x + side * 0.07, 0.36, 0.15],
      ],
      0.013,
    )
    ball(fly, ink, x + side * 0.07, 0.36, 0.15, 0.029)
    for (let i = 0; i < 3; i++) {
      const px = -0.16 + i * 0.166
      tube(
        fly,
        ink,
        [
          [px, -0.12, side * 0.1],
          [px + 0.045, -0.253, side * 0.143],
          [px - 0.039, -0.319, side * 0.16],
        ],
        0.018,
        10,
      )
    }
  }
  return (game) => {
    fly.position.copy(game.fly)
    fly.visible = !game.respawn && (game.phase === 'playing' || game.phase === 'intro')
    fly.rotation.z = game.shot?.hit ? -0.34 - (game.shot.returned || 0) * 5 : 0.12 * Math.sin(game.clock * 4)
    fly.scale.setScalar(1 - 0.86 * (game.shot?.hit ? game.shot.returned || 0 : 0) ** 4)
    wings.forEach((w, i) => {
      const a = game.shot?.hit ? 0.12 : 0.35 * Math.sin(75 * game.clock)
      w.rotation.z = i ? -0.88 - a : 0.43 + a
      w.rotation.x = a
    })
  }
}

// Rastros construidos con las posiciones registradas de la punta y de la mosca.
function stroke(parent, material, radius) {
  let line
  return (points, opacity = 1) => {
    if (line) {
      parent.remove(line)
      line.geometry.dispose()
      line = null
    }
    if (points.length < 2 || opacity <= 0) return
    material.opacity = opacity
    line = tube(
      parent,
      material,
      points.map((p) => p.toArray()),
      radius,
      40,
      9,
    )
  }
}

export function action(scene) {
  const fly = insect(scene)
  const tip = group(scene)
  const pink = solid(0xff417c, { emissive: 0x87062c, roughness: 0.25 })
  ball(tip, pink, 0, 0, 0, 0.219, 0.157, 0.16)
  ball(tip, light(0xffcbce), 0.04, 0.062, 0.133, 0.09, 0.028, 0.02)
  const tongue = stroke(scene, pink, (t) => 0.105 - 0.059 * t)
  const gloss = stroke(scene, light(0xffb6df), 0.015)
  const streak = (color, r) =>
    stroke(
      scene,
      new T.MeshBasicMaterial({
        color,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
      r,
    )
  const trails = [streak(0x449eff, 0.029), streak(0xc256ff, 0.047), streak(0x6944ff, 0.137)]
  const escape = streak(0xff9926, (t) => 0.048 * t)
  let warm = []
  const flash = halo(scene, 0xffe6a3, 3, 0)
  const sparks = Array.from({ length: 26 }, (_, i) => {
    const particle = group(scene)
    const color = [0xffe59e, 0xfffcde, 0x71ffff, 0xe587ff][i % 4]
    ball(particle, light(color), 0, 0, 0, 0.033, 0.095, 0.03)
    halo(particle, color, 0.45, 0.78)
    const angle = (2 * Math.PI * i) / 26
    particle.rotation.z = -angle
    return {
      particle,
      velocity: V(Math.sin(angle), Math.cos(angle), 0.11).multiplyScalar(0.55 + Math.random()),
    }
  })
  let age = 1
  function burst(position) {
    age = 0
    flash.position.copy(position)
    flash.position.z += 0.315
  }

  function draw(game, mouth, dt) {
    fly(game)
    age += dt
    flash.material.opacity = Math.max(0, 1 - age * 4)
    for (const { particle, velocity } of sparks) {
      particle.visible = age < 0.54
      if (!particle.visible) continue
      particle.position.copy(flash.position).addScaledVector(velocity, 1 - Math.exp(-7 * age))
      particle.position.y -= age * age * 0.92
      particle.scale.setScalar(1.3 - age * 2.35)
    }
    if (game.dodge) warm.push({ point: game.fly.clone(), time: game.clock })
    warm = warm.filter((p) => game.clock - p.time < 0.169)
    escape(
      warm.map((p) => p.point),
      0.94,
    )

    const s = game.shot
    tip.visible = !!s?.tip
    const path = []
    if (s?.tip) {
      tip.position.copy(s.tip)
      tip.rotation.z = Math.atan2(s.tip.y - mouth.y, s.tip.x - mouth.x)
      const length = mouth.distanceTo(s.tip)
      for (let i = 0; i <= 12; i++) {
        const u = i / 12
        const point = mouth.clone().lerp(s.tip, u)
        point.y += length * 0.03 * Math.sin(u * Math.PI) * Math.sin(7 * u - s.age * 16)
        path.push(point)
      }
    }
    tongue(path)
    gloss(path.map((p, i) => p.clone().add(V(0, 0.039, 0.096 - i * 0.005))))
    trails.forEach((draw, i) => {
      const points =
        s?.points.map((p, j) => {
          const u = j / (s.points.length - 1)
          const offset = [0.115, -0.13, 0][i] * Math.sin(u * Math.PI)
          return p.clone().add(V(0, offset, -0.13))
        }) || []
      draw(points, (1 - (s?.returned || 0)) * [0.95, 0.87, 0.28][i])
    })
  }
  return { burst, draw }
}
