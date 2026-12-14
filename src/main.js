import * as T from 'three'
import { forest } from './forest.js'
import { chameleon } from './chameleon.js'
import { celebration } from './victory.js'
import { presentation } from './presentation.js'
import { Game } from './game.js'
import { action } from './action.js'
import { controls, play } from './controls.js'

const canvas = document.querySelector('#stage')
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
const scene = new T.Scene()
const camera = new T.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 50)
camera.position.z = 16
const view = {}
function resize() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  const aspect = w / h
  view.width = Math.max(16, 8.44 * aspect)
  view.height = view.width / aspect
  camera.left = -view.width / 2
  camera.right = -camera.left
  camera.top = view.height / 2
  camera.bottom = -camera.top
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, 2500 / w))
  renderer.setSize(w, h, false)
}
window.onresize = resize
resize()
const lights = forest(scene)
const pose = chameleon(scene)
const effects = action(scene)
const celebrate = celebration(scene)
const present = presentation()
const counter = document.querySelector('#count')
const aim = document.querySelector('#aim')
const game = new Game((name, position) => {
  play(name)
  if (name === 'hit') effects.burst(position)
  if (name === 'eat') {
    counter.textContent = game.progress
    counter.animate([{ transform: 'scale(1.6)', color: '#ffdf60' }, { transform: 'scale(1)' }], {
      duration: 350,
    })
  }
})
controls(game, view)
let previous = performance.now()
function frame(now) {
  const dt = T.MathUtils.clamp((now - previous) / 1000, 0, 0.09)
  previous = now
  const target = game.shot?.target || game.aim
  const mouth = pose(dt, game.clock, target, game.pose)
  // Subpasos cortos para que la trayectoria sea estable también con pocos FPS.
  const steps = Math.ceil(dt * 180)
  for (let i = 0; i < steps; i++) game.step(dt / steps, mouth)
  // En vertical, encuadrar al protagonista en los menús y abrir el plano para apuntar.
  const closeUp = game.phase === 'intro' || game.phase === 'won'
  const zoom = closeUp ? T.MathUtils.clamp(view.height / 19, 1, 1.68) : 1
  if (camera.zoom !== zoom) {
    camera.zoom = zoom
    camera.position.x = -8 * (1 - 1 / zoom)
    camera.position.y = -0.5 * (zoom - 1)
    camera.updateProjectionMatrix()
  }
  present(game)
  celebrate(game)
  lights(game.clock)
  effects.draw(game, mouth, dt)
  aim.style.left = 50 + (target.x / view.width) * 100 + '%'
  aim.style.top = 50 - (target.y / view.height) * 100 + '%'
  aim.classList.toggle('focus', game.focusTime > 0)
  aim.classList.toggle('tracking', game.tracking)
  aim.style.opacity = game.shot ? 0.38 : 1
  renderer.render(scene, camera)
}
renderer.setAnimationLoop(frame)
