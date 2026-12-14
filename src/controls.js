import { controllerMessage } from './controller-message.js'
import { Pad, axes, standard } from './pad.js'

const $ = (id) => document.getElementById(id)
let audio
let muted = false

function unlock() {
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
}

export function play(event) {
  if (!audio || muted) return
  const tone = (from, to, duration, delay = 0, volume = 0.095) => {
    const start = audio.currentTime + delay
    const osc = audio.createOscillator()
    const envelope = audio.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(from, start)
    osc.frequency.exponentialRampToValueAtTime(to, start + duration)
    envelope.gain.setValueAtTime(0.001, start)
    envelope.gain.exponentialRampToValueAtTime(volume, start + 0.012)
    envelope.gain.exponentialRampToValueAtTime(0.001, start + duration)
    osc.connect(envelope).connect(audio.destination)
    osc.start(start)
    osc.stop(start + duration)
  }
  if (event === 'fire') tone(210, 1190, 0.17, 0.047)
  if (event === 'miss') tone(322, 88, 0.21)
  if (event === 'eat') tone(340, 114, 0.163)
  if (event === 'start') {
    tone(370, 590, 0.19)
    tone(740, 880, 0.26, 0.09)
  }
  if (event === 'won' || event === 'between') {
    const melody =
      event === 'won' ? [523, 659, 784, 1047, 0, 784, 1047, 1319, 1568, 2093] : [523, 659, 784, 1047]
    melody.forEach((hz, i) => {
      if (!hz) return
      tone(hz, hz, 0.5, 0.22 + i * 0.135)
      tone(hz / 2, hz / 2, 0.65, 0.22 + i * 0.135, 0.053)
    })
  }
  if (event === 'hit') {
    tone(740, 880, 0.17)
    tone(1175, 1320, 0.31, 0.095)
  }
}

export function controls(game, view) {
  const stage = $('stage')
  const mode = $('mode')
  const sound = $('sound')
  const full = $('full')
  const help = $('guide').innerHTML
  const pad = new Pad()
  const profileKey = 'mando-ejes-v1'
  try {
    const saved = JSON.parse(localStorage.getItem(profileKey))
    if (Array.isArray(saved) && [4, 6].includes(saved.length) && saved.every(Number.isFinite))
      pad.profile = saved
  } catch {
    /* El juego también funciona sin almacenamiento local. */
  }
  let previous = 0,
    latest,
    setup,
    readyAt = 0
  let zero = { x: 0, y: 0 }
  function save(profile) {
    pad.profile = profile
    try {
      localStorage.setItem(profileKey, JSON.stringify(profile))
    } catch {}
    pad.reset()
  }
  const touch = matchMedia('(pointer:coarse)').matches
  const offline = 'Bridge offline · Run npm run controller in Terminal'
  let connection = offline
  let socket,
    validUntil = -Infinity,
    manual = false,
    usingPad = false,
    hide
  function notify(message) {
    $('notice').textContent = message
    $('notice').style.opacity = 1
    clearTimeout(hide)
    hide = setTimeout(() => ($('notice').style.opacity = 0), 2300)
  }
  function displayMode() {
    usingPad = !manual && performance.now() < validUntil
    game.padMode = usingPad
    document.body.classList.toggle('pad', usingPad)
    $('shortcut').textContent = usingPad ? 'Or flick the controller to start' : touch ? '' : 'Or press Space'
    $('again').textContent = usingPad ? 'Play again? Flick the controller' : 'Play again?'
    if (!usingPad) {
      pad.reset()
      game.tracking = false
      cancelSetup()
    }
    mode.querySelector('use').setAttribute('href', usingPad ? '#pad' : '#mouse')
    mode.querySelector('span').textContent = usingPad ? 'ESP32' : touch ? 'Touch' : 'Mouse'
    mode.title = usingPad
      ? touch
        ? 'Switch to touch'
        : 'Switch to mouse'
      : connection || 'Use ESP32 controller'
    $('guide').innerHTML = usingPad
      ? '<span id="hint">Aim at the fly</span><i></i><button id="center"><kbd>C</kbd>Recenter</button><i></i><button id="adjust">Set up axes</button>'
      : touch
        ? 'Drag to aim and release to shoot'
        : help
  }

  function connect() {
    const port = Number(new URLSearchParams(location.search).get('ws')) || 8765
    socket = new WebSocket('ws://127.0.0.1:' + port)
    socket.onopen = () => {
      connection = 'Bridge connected · Waiting for sensor data'
      displayMode()
    }
    socket.onclose = () => {
      zero = { x: 0, y: 0 }
      if (usingPad) notify(offline)
      connection = offline
      validUntil = -Infinity
      displayMode()
      setTimeout(connect, 3000)
    }
    socket.onmessage = ({ data }) => {
      let m
      try {
        m = JSON.parse(data)
      } catch {
        return
      }
      const message = controllerMessage(m?.error || m?.status)
      if (typeof message === 'string') {
        zero = { x: 0, y: 0 }
        connection = message
        if (m.error) validUntil = -Infinity
        displayMode()
        if (!manual) notify(message)
        return
      }
      if (!Number.isFinite(m?.x) || !Number.isFinite(m.y) || typeof m.fire !== 'boolean') return
      connection = ''
      validUntil = performance.now() + 850
      if (manual) return
      if (!usingPad) displayMode()
      latest = m
      const now = performance.now()
      const dt = Math.min(0.06, (now - previous) / 1000)
      previous = now
      if (setup || now < readyAt) return
      if (game.phase !== 'playing') {
        if (m.fire && game.phaseTime > (game.phase === 'won' ? 2 : 0.6)) start()
        return
      }
      pad.update(game, { x: m.x - zero.x, y: m.y - zero.y, fire: m.fire }, dt)
      if (game.tracking !== pad.locked) {
        game.tracking = pad.locked
        $('hint').textContent = pad.locked ? 'Flick now!' : 'Aim at the fly'
        $('hint').classList.toggle('locked', pad.locked)
      }
    }
  }
  connect()
  displayMode()
  setInterval(() => {
    if (usingPad && performance.now() >= validUntil) displayMode()
  }, 200)
  mode.onclick = () => {
    manual = usingPad
    displayMode()
    if (!manual && !usingPad) notify(connection || 'Waiting for controller data')
  }
  function start() {
    if (game.phase !== 'intro' && game.phase !== 'won') return
    game.start()
    pad.reset()
    displayMode()
    play('start')
  }
  $('start').onclick = start
  $('replay').onclick = start
  $('home').onclick = () => game.home()
  function center() {
    if (!usingPad || socket.readyState !== WebSocket.OPEN) return
    validUntil = performance.now() + 2200
    cancelSetup()
    pad.reset()
    game.tracking = false
    readyAt = performance.now() + 1000
    socket.send('c')
    notify('Calibrating · Hold the controller still')
  }
  function cancelSetup() {
    setup = null
    $('setup').hidden = true
  }
  function adjust() {
    if (!usingPad || !latest || game.shot) return
    setup = []
    $('setup').hidden = false
    $('pose').textContent = '1/4 · Hold the controller in the center'
  }
  function capture() {
    if (!setup || !latest) return
    setup.push(latest)
    if (setup.length === 1) $('pose').textContent = '2/4 · Aim to the right'
    if (setup.length === 2) $('pose').textContent = '3/4 · Return to center, then aim up'
    if (setup.length === 3) $('pose').textContent = '4/4 · Return to center, then aim down'
    if (setup.length < 4) return
    const [origin, right, up, down] = setup
    const relative = (p) => ({ x: p.x - origin.x, y: p.y - origin.y })
    const profile = axes(relative(right), relative(up), relative(down))
    if (!profile) {
      adjust()
      notify('Try again with distinct right, up and down movements')
      return
    }
    zero = origin
    save(profile)
    cancelSetup()
    notify('Axes saved · Return to center')
  }
  $('capture').onclick = capture
  $('cancel').onclick = cancelSetup
  $('defaults').onclick = () => {
    zero = { x: 0, y: 0 }
    save(standard)
    cancelSetup()
    notify('Default axes restored')
  }
  $('guide').onclick = (e) => {
    if (e.target.closest('#adjust')) adjust()
    if (e.target.closest('#center')) center()
  }
  function point(e) {
    if (!usingPad && game.phase === 'playing')
      game.point(
        (e.clientX / stage.clientWidth - 0.5) * view.width,
        (0.5 - e.clientY / stage.clientHeight) * view.height,
      )
  }
  stage.onpointermove = point
  stage.onpointerdown = (e) => {
    point(e)
    stage.setPointerCapture(e.pointerId)
  }
  stage.onpointerup = (e) => {
    if (usingPad || game.phase !== 'playing') return
    point(e)
    game.fire()
  }
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
    unlock()
    if (e.code === 'Space') {
      e.preventDefault()
      if (setup) capture()
      else if (game.phase === 'intro' || (game.phase === 'won' && game.phaseTime > 1.6)) start()
      else game.fire()
    }
    if (e.code === 'Escape') {
      cancelSetup()
      if (game.phase === 'won') game.home()
    }
    if (e.code === 'KeyH') document.body.classList.toggle('clean')
    if (e.code === 'KeyC') center()
    if (usingPad && e.code === 'KeyY') {
      save(pad.profile.slice(0, 4).map((v, i) => (i >= 2 ? -v : v)))
      notify('Vertical axis flipped')
    }
    if (usingPad && e.code === 'KeyX') {
      save(pad.profile.slice(0, 4).map((v, i) => (i < 2 ? -v : v)))
      notify('Horizontal axis flipped')
    }
  })
  function toggle(button, active, label) {
    button.classList.toggle('active', active)
    button.title = label
    button.setAttribute('aria-label', label)
  }
  sound.onclick = () => {
    muted = !muted
    toggle(sound, muted, muted ? 'Unmute' : 'Mute')
    if (!muted) play('hit')
  }
  if (!document.fullscreenEnabled) full.style.display = 'none'
  full.onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
  document.onfullscreenchange = () =>
    toggle(
      full,
      !!document.fullscreenElement,
      document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen',
    )
}
