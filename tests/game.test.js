import test from 'node:test'
import assert from 'node:assert/strict'
import { Pad, axes } from '../src/pad.js'
import { Vector3 } from 'three'
import { Game, contact, goal, levels } from '../src/game.js'

function playing(effect) {
  const game = new Game(effect)
  game.start()
  return game
}

const origin = new Vector3(-1, 0, 2)
const at = (x, y) => new Vector3(x, y, 3.1)
function advance(game, seconds) {
  for (let i = 0; i < Math.round(seconds * 200); i++) game.step(0.005, origin)
}

test('la punta y la mosca pueden cruzarse entre dos fotogramas', () => {
  assert.ok(contact(at(1, 0), at(4, 0), at(2.5, 1), at(2.5, -1)))
  assert.ok(!contact(at(1, 0), at(4, 0), at(2.5, 0.46), at(2.5, 0.46)))
  assert.ok(!contact(at(1, 0), at(4, 0), at(4.6, 0), at(4.6, 0)))
})

test('apuntado fijo, captura durante el vuelo, regreso y una sola mosca nueva', () => {
  const events = []
  const game = playing((name) => events.push(name))
  game.fly.copy(at(3, 0))
  game.point(6, 0)
  game.fire()
  game.point(1, 2)
  game.fire()
  advance(game, 0.24)
  assert.ok(game.shot.hit)
  assert.equal(game.score, 0)
  assert.ok(game.shot.tip.x < 4)
  advance(game, 0.12)
  assert.deepEqual(game.fly, game.shot.tip)
  advance(game, 0.32)
  assert.equal(game.score, 1)
  assert.ok(game.respawn > 0)
  game.fire()
  advance(game, 0.7)
  assert.deepEqual(events, ['fire', 'hit', 'eat', 'spawn'])
  assert.equal(game.shot, null)
})

test('si la lengua se queda corta no puntúa y la mosca esquiva', () => {
  const events = []
  const game = playing((name) => events.push(name))
  game.fly.copy(at(5, 0))
  game.point(3, 0)
  game.fire()
  advance(game, 0.3)
  assert.ok(game.dodge > 0)
  advance(game, 0.6)
  assert.equal(game.score, 0)
  assert.ok(game.pose.glance > 0)
  assert.deepEqual(events, ['fire', 'miss'])
  advance(game, 1.3)
  assert.equal(game.pose.glance, 0)
})

test('el mando llega a ambos extremos y filtra el ruido en el centro', () => {
  const game = playing()
  const pad = new Pad()
  game.fly.copy(at(1.3, 2.4))
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 30; i++) pad.update(game, { x: sign * 18, y: sign * 16 }, 0.02)
    assert.ok(sign * (game.aim.x - 4) > 2.8)
    assert.ok(sign * game.aim.y > 2.3)
  }
  pad.reset()
  pad.update(game, { x: 0.44, y: -0.39 }, 0.02)
  assert.equal(game.aim.x, 4.03)
  assert.equal(game.aim.y, 0.14)
})

test('dos posturas separan ejes cruzados y rechazan direcciones indistinguibles', () => {
  assert.equal(axes({ x: 8, y: 4 }, { x: 16, y: 8 }), null)
  const right = { x: -8, y: 6 },
    up = { x: 3, y: 12 }
  const pad = new Pad(axes(right, up))
  const game = playing()
  game.fly.copy(at(1, -2))
  for (let i = 0; i < 30; i++) pad.update(game, right, 0.02)
  assert.ok(game.aim.x > 6.8 && Math.abs(game.aim.y - 0.14) < 0.01)
  for (let i = 0; i < 30; i++) pad.update(game, up, 0.02)
  assert.ok(game.aim.y > 2.6 && Math.abs(game.aim.x - 4.03) < 0.01)
  // El gesto hacia abajo usa el eje calibrado aunque los dos sensores varíen.
  const down = { x: -up.x * 0.58, y: -up.y * 0.58 }
  for (let i = 0; i < 30; i++) pad.update(game, down, 0.02)
  assert.ok(game.aim.y < -2.4 && Math.abs(game.aim.x - 4.03) < 0.01)
})

test('bajar 8° da todo el recorrido sin alterar la subida ni el eje horizontal', () => {
  const game = playing()
  const pad = new Pad()
  game.fly.copy(at(1.22, 0))
  const tilt = (y) => {
    for (let i = 0; i < 40; i++) pad.update(game, { x: 5, y }, 0.02)
    return game.aim.clone()
  }
  const up = tilt(8)
  const down = tilt(-8)
  assert.ok(down.y < -2.43)
  assert.ok(up.y > 1.4 && up.y < 1.5)
  assert.ok(Math.abs(up.x - down.x) < 0.001)
  assert.ok(tilt(14).y > 2.71)
  assert.ok(Math.abs(tilt(0).y - 0.14) < 0.001)
})

test('la inclinación de -6,25° registrada alcanza la mosca en su límite inferior', () => {
  const game = playing()
  game.padMode = true
  const pad = new Pad()
  game.fly.copy(at(4.03, -2.29))
  const gesture = { x: 0, y: -6.25 }
  for (let i = 0; i < 15; i++) pad.update(game, gesture, 0.02)
  assert.ok(pad.locked && !game.shot)
  pad.update(game, { ...gesture, fire: true }, 0.02)
  advance(game, 0.9)
  assert.equal(game.score, 1)
})

test('la asistencia acompaña a la mosca sin disparar y se suelta al alejarse', () => {
  const game = playing()
  const pad = new Pad()
  game.fly.copy(at(4.85, 0.13))
  for (let i = 0; i < 15; i++) pad.update(game, { x: 0, y: 0 }, 0.02)
  assert.ok(pad.locked && !game.shot)
  assert.ok(game.aim.distanceTo(game.fly) < 0.01)
  for (let i = 0; i < 15; i++) pad.update(game, { x: -20, y: 10 }, 0.02)
  assert.ok(!pad.locked)
  pad.update(game, { x: -20, y: 10, fire: true }, 0.02)
  advance(game, 0.9)
  assert.equal(game.score, 0)
  game.fly.copy(at(4.85, 0.13))
  pad.update(game, { x: 0, y: 0, fire: true }, 0.02)
  advance(game, 0.9)
  assert.equal(game.score, 1)
})

test('la entrada espera y no permite puntuar ni acumular disparos', () => {
  const game = new Game()
  advance(game, 6)
  game.fire()
  assert.equal(game.phase, 'intro')
  assert.equal(game.attempts, 0)
  assert.equal(game.shot, null)
  game.start()
  game.fire()
  game.start()
  assert.equal(game.attempts, 1)
})

test('cinco niveles, una victoria y una partida nueva con el mismo mando', () => {
  const events = []
  const game = playing((event) => events.push(event))
  game.padMode = true
  assert.equal(levels.length, 5)
  assert.equal(goal, 3)
  for (let i = 0; i < levels.length; i++) {
    assert.equal(game.level, i)
    assert.equal(game.progress, 0)
    assert.equal(game.phase, 'playing')
    for (let n = 1; n <= goal; n++) {
      game.point(game.fly.x, game.fly.y)
      game.fire()
      advance(game, 0.8)
      assert.equal(game.progress, n)
      if (n < goal) advance(game, 0.6)
    }
    assert.equal(game.phase, i === 4 ? 'won' : 'between')
    game.fire()
    assert.equal(game.shot, null)
    advance(game, 2)
  }
  advance(game, 30)
  assert.equal(game.score, 15)
  assert.equal(game.attempts, 15)
  assert.equal(game.phase, 'won')
  assert.deepEqual(
    events.filter((e) => ['between', 'won'].includes(e)),
    ['between', 'between', 'between', 'between', 'won'],
  )
  assert.equal(events.at(-1), 'won')
  game.start()
  assert.equal(game.score, 0)
  assert.equal(game.attempts, 0)
  assert.equal(game.level, 0)
  assert.equal(game.phase, 'playing')
  assert.equal(game.padMode, true)
  assert.equal(game.pose.celebration, null)
})

test('a short downward tilt catches a moving low fly without triggering a shot', () => {
  const pad = new Pad()
  const game = playing()
  game.padMode = true
  game.fly.copy(at(4.03, -1.96))
  game.velocity.set(0.55, -0.8, 0)
  for (let i = 0; i < 10; i++) {
    pad.update(game, { x: 0, y: -4.3 }, 0.02)
    game.tracking = pad.locked
    advance(game, 0.02)
  }
  assert.ok(pad.locked && game.aim.distanceTo(game.fly) < 0.08)
  assert.equal(game.attempts, 0)
  pad.update(game, { x: 0, y: -4.3, fire: true }, 0.02)
  advance(game, 0.8)
  assert.equal(game.score, 1)
})

test('the measured sideways grip can aim down while pure turns and high targets retain their direction', () => {
  const pad = new Pad()
  const game = playing()
  game.fly.copy(at(4.03, -2.29))
  const center = { x: -46.72, y: -7.62 }
  const hold = (x, y) => {
    for (let i = 0; i < 24; i++) pad.update(game, { x, y }, 0.02)
  }
  hold(16, 0)
  assert.ok(game.aim.x > 6.8 && Math.abs(game.aim.y - 0.14) < 0.01)
  hold(-14.63 - center.x, -2.34 - center.y)
  assert.ok(pad.locked && !game.shot)
  assert.ok(game.aim.distanceTo(game.fly) < 0.01)
  game.fly.copy(at(2, 2.4))
  hold(32, 5.5)
  assert.ok(!pad.locked && game.aim.y > 0.9 && game.aim.x > 6.8)
})

test('the fourth position corrects a diagonal tilt without changing the other three directions', () => {
  const right = { x: 14, y: 1 },
    up = { x: -3, y: 12 },
    down = { x: 6, y: -4 }
  const profile = axes(right, up, down)
  assert.ok(profile)
  assert.equal(axes(right, up, { x: 0.4, y: 0.2 }), null)
  const pad = new Pad(profile)
  const game = playing()
  game.fly.copy(at(1.3, 2.4))
  for (const [pose, x, y] of [
    [down, 4.03, -2.44],
    [right, 6.95, 0.14],
    [up, 4.03, 2.72],
    [{ x: 0, y: 0 }, 4.03, 0.14],
  ]) {
    for (let i = 0; i < 30; i++) pad.update(game, pose, 0.02)
    assert.ok(Math.abs(game.aim.x - x) < 0.01 && Math.abs(game.aim.y - y) < 0.01)
  }
})

test('a slight tilt keeps a tracked fly in sight through a descent but steering away releases it', () => {
  const pad = new Pad()
  const game = playing()
  game.padMode = true
  const down = { x: 0, y: -1.5 }
  game.fly.copy(at(4.03, -2.29))
  for (let i = 0; i < 20; i++) pad.update(game, down, 0.02)
  assert.ok(!pad.locked)
  for (let i = 0; i < 200; i++) {
    game.fly.y = Math.max(-2.29, -0.5 - i * 0.012)
    pad.update(game, down, 0.02)
    assert.ok(pad.locked)
  }
  assert.ok(game.aim.distanceTo(game.fly) < 0.01)
  assert.equal(game.attempts, 0)
  for (let i = 0; i < 20; i++) pad.update(game, { x: 15, y: -1.5 }, 0.02)
  assert.ok(!pad.locked)
})
