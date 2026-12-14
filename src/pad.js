import { MathUtils } from 'three'

const { clamp, lerp } = MathUtils

// Las dos columnas son las inclinaciones medidas al apuntar a la derecha y arriba.
// Invertir la matriz separa los ejes incluso cuando el sensor se sujeta en diagonal.
export function axes(right, up, down) {
  const d = right.x * up.y - up.x * right.y
  const w = Math.hypot(right.x, right.y)
  const h = Math.hypot(up.x, up.y)
  if (Math.min(w, h) < 4 || Math.abs(d) < w * h * 0.42) return null
  const profile = [up.y / d, -up.x / d, -right.y / d, right.x / d]
  if (!down) return profile
  if (Math.hypot(down.x, down.y) < 3) return null
  return [...profile, down.x, down.y]
}

export const standard = axes({ x: 16, y: 0 }, { x: 0, y: 14 })

// A small downward tilt should reach the bottom without amplifying idle jitter.
const downRange = 5.5
const centerY = 0.14
const yRange = 2.58

function axis(value, deadZone = 0.055) {
  const u = clamp((Math.abs(value) - deadZone) / (1 - deadZone), 0, 1)
  return Math.sign(value) * u * (0.82 + 0.18 * u)
}

// The board combines yaw and roll in X. With a sideways grip the measured
// downward gesture was about (+32, +5.5), close to a right turn.
const sidewaysDown = [32, 5.5]

function project(profile, m, fly, wasFollowingDown) {
  const [a, b, c, d, dx, dy] = profile
  let horizontal = a * m.x + b * m.y
  let vertical = c * m.x + d * m.y
  let followingDown = false
  const downX = dx ?? sidewaysDown[0]
  const downY = dy ?? sidewaysDown[1]
  const downH = a * downX + b * downY
  const downV = c * downX + d * downY

  if (dx !== undefined && downV < -0.15 && -downV > Math.abs(downH) * 0.35) {
    // Separate lower half of the calibration. At the horizontal axis both
    // mappings agree, so moving through the center does not cause a jump.
    if (vertical < 0) {
      const amount = vertical / downV
      horizontal -= downH * Math.min(1, amount)
      vertical = -amount
    }
  } else {
    if (vertical < 0) vertical *= 14 / downRange
    // Only consider a second interpretation for a low target. A horizontal
    // turn alone, a small movement, or a target above center keeps normal aim.
    const length = Math.hypot(downX, downY)
    const along = (m.x * downX + m.y * downY) / (length * length)
    const across = (m.y * downX - m.x * downY) / length
    if (
      fly.y < (wasFollowingDown ? 0 : -0.55) &&
      along > (wasFollowingDown ? 0.32 : 0.48) &&
      Math.abs(across) < Math.max(1.2, 0.1 * length * along) &&
      (dx !== undefined || m.y > 0.08 * m.x)
    ) {
      // Remove the sideways motion of the tilt, keeping the player's steering.
      const amount = Math.abs(downV) > 0.15 ? (c * m.x + d * m.y) / downV : along
      const steer = horizontal - downH * clamp(amount, 0, 1.15)
      const normalError = Math.hypot(
        4.03 + 2.92 * axis(horizontal) - fly.x,
        centerY + yRange * axis(vertical) - fly.y,
      )
      const lowError = Math.hypot(4.03 + 2.92 * axis(steer) - fly.x, centerY - yRange * axis(along) - fly.y)
      if (lowError < normalError) {
        horizontal = steer
        vertical = -along
        followingDown = true
      }
    }
  }
  return {
    x: 4.03 + 2.92 * axis(horizontal),
    y: centerY + yRange * axis(vertical, vertical < 0 ? 0.09 : 0.055),
    followingDown,
  }
}

export class Pad {
  constructor(profile = standard) {
    this.profile = profile
    this.reset()
  }

  reset() {
    this.x = 4.03
    this.y = centerY
    this.followingDown = false
    this.locked = false
    this.release = 0
  }

  update(game, m, dt) {
    const { x, y, followingDown } = project(this.profile, m, game.fly, this.followingDown)
    this.followingDown = followingDown
    // El firmware envía la posición previa al golpe en el paquete de disparo.
    const gain = m.fire ? 1 : 1 - Math.exp(-dt / 0.062)
    this.x = lerp(this.x, x, gain)
    const falling = y < this.y && y < centerY
    this.y = lerp(this.y, y, falling && !m.fire ? 1 - Math.exp(-dt / 0.03) : gain)

    const distance = Math.hypot(game.fly.x - this.x, game.fly.y - this.y)
    if (game.respawn || game.shot) {
      this.locked = false
    } else if (distance < 1.05) {
      this.locked = true
      this.release = 0
    } else if (this.locked) {
      // Keep following a descending fly while the player is still aiming
      // down its path. This never acquires a target or fires a shot.
      const followingLowerFly = this.y < -0.2 && game.fly.y < this.y && Math.abs(game.fly.x - this.x) < 1.05
      this.release = distance > 1.7 && !followingLowerFly ? this.release + dt : 0
      if (this.release > 0.14 || distance > 2.65) this.locked = false
    }
    if (this.locked) {
      const follow = m.fire ? 1 : 1 - Math.exp(-dt / 0.04)
      game.point(lerp(game.aim.x, game.fly.x, follow), lerp(game.aim.y, game.fly.y, follow))
    } else {
      game.point(this.x, this.y)
    }
    if (m.fire) game.fire()
  }
}
