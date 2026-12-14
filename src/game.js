import { Vector3, MathUtils } from 'three'

const { clamp, lerp } = MathUtils
const vec = (x, y, z) => new Vector3(x, y, z)
const depth = 3.1
const windup = 0.075
const launch = 0.182
const retract = 0.315
// Semiejes del cuerpo de la mosca y de la punta, sin contar las alas ni el halo.
const reach = vec(0.365 + 0.17, 0.225 + 0.137, 0.23 + 0.137)
const smooth = (x) => x * x * (3 - 2 * x)

export const goal = 3
export const levels = [
  { name: 'First Flight', speed: 0.8, turn: 1.4, wave: 0.48, hue: 0 },
  { name: 'Sway', speed: 0.92, turn: 1.2, wave: 1.6, hue: -28 },
  { name: 'Zigzag', speed: 1.09, turn: 0.85, wave: 0.7, hue: 30 },
  { name: 'Full Speed', speed: 1.22, turn: 0.95, wave: 0.95, hue: -46 },
  { name: 'Star Storm', speed: 1.35, turn: 0.69, wave: 1.25, hue: 50 },
]

// Distancia mínima entre dos centros que se desplazan durante el mismo intervalo.
export function contact(start, end, flyStart, flyEnd) {
  const relative = start.clone().sub(flyStart).divide(reach)
  const delta = end.clone().sub(flyEnd).divide(reach).sub(relative)
  const k = clamp(-relative.dot(delta) / (delta.lengthSq() || 1), 0, 1)
  return relative.addScaledVector(delta, k).lengthSq() <= 1
}

export class Game {
  aim = vec(3, 0.52, depth)
  fly = vec(4.44, 1.31, depth)
  velocity = vec(0.8, 0.33, 0)
  nextTurn = 1.24
  clock = 0
  score = 0
  attempts = 0
  level = 0
  phase = 'intro'
  phaseTime = 0
  shot = null
  dodge = 0
  respawn = 0
  satisfaction = 0
  surprise = 0
  focusTime = 0
  padMode = false
  tracking = false

  constructor(effect = () => {}) {
    this.effect = effect
  }

  get progress() {
    return this.score - this.level * goal
  }

  start() {
    if (this.phase !== 'intro' && this.phase !== 'won') return
    // Reiniciar la partida sin tocar el mando conectado ni su calibración.
    const { padMode, clock } = this
    Object.assign(this, new Game(this.effect), { padMode, clock, phase: 'playing' })
  }

  home() {
    if (this.phase !== 'won') return
    this.start()
    this.phase = 'intro'
  }

  point(x, y) {
    this.aim.set(clamp(x, -0.25, 7.37), clamp(y, -3.22, 3.54), depth)
  }

  fire() {
    if (this.phase !== 'playing' || this.shot || this.respawn) return
    this.attempts++
    this.surprise = this.satisfaction = 0
    this.shot = { target: this.aim.clone(), age: 0, state: 'launch', points: [], hit: false }
    this.effect('fire')
  }

  get pose() {
    const s = this.shot
    const won = this.phase === 'won'
    return {
      celebration: won ? this.phaseTime : null,
      fixed: !!s,
      focus: this.focusTime > 0,
      open: s ? Math.min(1, s.age / windup, (1 - (s.returned || 0)) * 5) : 0,
      recoil: s ? Math.sin(Math.min(s.age / 0.27, 1) * Math.PI) : 0,
      happy: Math.sin((this.satisfaction / 0.61) * Math.PI),
      glance: won ? 0.9 : Math.min(1, this.surprise * 5, (1.18 - this.surprise) * 6),
    }
  }

  moveFly(dt) {
    if (this.respawn) {
      this.respawn = Math.max(0, this.respawn - dt)
      if (!this.respawn) {
        this.fly.set(2.4 + Math.random() * 3.7, Math.random() * 3.45 - 1.11, depth)
        this.effect('spawn', this.fly)
      }
      return
    }
    const stage = levels[this.level]
    if ((this.nextTurn -= dt) <= 0) {
      const angle = Math.random() * Math.PI * 2
      const direction = this.velocity.x < 0 ? 1 : -1
      this.velocity.set(Math.cos(angle) * 1.51, Math.sin(angle) * 1.23, 0)
      if (this.level === 2 || this.level === 4) {
        this.velocity.x = direction * 1.65
        this.velocity.y = Math.sign(this.velocity.y) * 1.1
      }
      this.nextTurn = (0.71 + Math.random() * 1.14) * stage.turn
    }
    const burst = this.level >= 3 && this.clock % 2.4 < 0.38
    const speed = this.dodge ? 5 : this.shot ? 0.41 : stage.speed * (burst ? 1.85 : 1)
    const pace = this.padMode && !this.dodge ? (this.tracking ? 0.28 : 0.59) : 1
    this.fly.addScaledVector(this.velocity, speed * pace * dt)
    this.fly.y += stage.wave * Math.sin(this.clock * 6) * pace * dt * (this.shot ? 0.41 : 1)
    for (const [k, min, max] of [
      ['x', 1.22, 6.84],
      ['y', -2.29, 2.565],
    ]) {
      if (this.fly[k] < min || this.fly[k] > max) {
        this.velocity[k] = (this.fly[k] < min ? 1 : -1) * Math.max(0.69, Math.abs(this.velocity[k]))
        this.fly[k] = clamp(this.fly[k], min, max)
      }
    }
  }

  step(dt, mouth) {
    this.clock += dt
    this.phaseTime += dt
    for (const key of ['surprise', 'satisfaction', 'dodge', 'focusTime'])
      this[key] = Math.max(0, this[key] - dt)
    if (this.phase === 'intro') {
      const t = this.phaseTime
      const enter = (1 - Math.min(1, t / 1.25)) ** 2
      this.fly.set(
        -1.36 + 10 * enter + 0.72 * Math.sin(t * 1.7),
        2.12 + 0.36 * Math.sin(t * 3.4) + 1.2 * enter,
        depth,
      )
      this.aim.copy(this.fly)
      return
    }
    if (this.phase === 'won') return
    if (this.phase === 'between') {
      if (this.phaseTime < 2) return
      this.level++
      this.phase = 'playing'
      this.phaseTime = 0
      this.nextTurn = 0
      this.respawn = dt
    }
    const s = this.shot
    const before = this.fly.clone()
    if (!s?.hit) this.moveFly(dt)
    if (!s) {
      if (this.aim.distanceTo(this.fly) < 0.48 && !this.respawn) this.focusTime = 0.14
      return
    }
    s.age += dt
    if (s.age <= windup) return
    if (s.state === 'launch') {
      if (!s.points.length) s.points.push(mouth.clone())
      const t = Math.min(1, (s.age - windup) / launch)
      const u = 1 - (1 - t) ** 1.43
      const end = s.points[0].clone().lerp(s.target, u)
      end.y += 0.078 * Math.sin(u * Math.PI * 2)
      end.z = lerp(s.points[0].z, depth, Math.min(1, u * 4))
      const hit = contact(s.points.at(-1), end, before, this.fly)
      s.points.push(end)
      s.tip = end
      if (hit || t === 1) {
        s.hit = hit
        s.state = 'hold'
        s.impact = s.age
        if (hit) {
          this.fly.copy(end)
          this.effect('hit', end)
        } else {
          this.dodge = 0.211
          this.velocity.subVectors(this.fly, s.target).normalize().multiplyScalar(1.46)
          this.nextTurn = 0.47
          this.effect('miss', end)
        }
      }
    } else {
      const pause = s.hit ? 0.113 : 0.061
      s.returned = clamp((s.age - s.impact - pause) / retract, 0, 1)
      const fraction = 1 - smooth(s.returned)
      const end = s.points.at(-1)
      s.tip = mouth.clone().lerp(end, fraction)
      s.tip.y -= 0.35 * Math.sin(Math.PI * fraction)
      if (s.hit) this.fly.copy(s.tip)
      if (!fraction) {
        if (s.hit) {
          this.respawn = 0.61
          this.satisfaction = 0.61
          this.score++
          this.effect('eat', mouth)
          if (this.progress === goal) {
            this.phase = this.level === levels.length - 1 ? 'won' : 'between'
            this.phaseTime = 0
            this.respawn = 0
            this.focusTime = 0
            this.tracking = false
            this.effect(this.phase)
          }
        } else this.surprise = 1.18
        this.shot = null
      }
    }
  }
}
