import * as T from 'three'
import { ball, group, halo, mesh, solid } from './shapes.js'

// Aro y ocho puntas de una sola pieza. La corona sigue los movimientos de la cabeza.
export function makeCrown(head) {
  const crown = group(head)
  const gold = solid(0xffbb27, { emissive: 0x7d3904, roughness: 0.26, side: T.DoubleSide })
  const edge = solid(0xffe26e, { emissive: 0x996305, roughness: 0.18 })
  const ruby = solid(0xff2249, { emissive: 0x9c0032, roughness: 0.16 })
  const band = new T.CylinderGeometry(0.98, 0.8, 1, 16, 1, true)
  const p = band.attributes.position
  for (let i = 0; i < p.count; i++) {
    p.setY(i, p.getY(i) < 0 ? 0 : i % 2 ? 0.38 : 0.86)
  }
  band.computeVertexNormals()
  mesh(crown, band, gold)
  mesh(crown, new T.TorusGeometry(0.805, 0.083, 12, 48), edge).rotation.x = Math.PI / 2
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    const x = Math.sin(a),
      z = Math.cos(a)
    ball(crown, edge, x * 0.98, 0.86, z * 0.98, 0.102)
    mesh(crown, new T.OctahedronGeometry(0.156), ruby, x * 0.89, 0.34, z * 0.89).scale.y = 1.24
  }
  const glow = halo(crown, 0xffb431, 4, 0.68)
  glow.position.set(0, 0.4, -1.2)
  crown.visible = false
  return (time) => {
    crown.visible = time !== null
    if (!crown.visible) return
    const t = Math.max(0, time - 0.28)
    const drop = Math.max(0, 1 - (t / 0.61) ** 2)
    const bounce = Math.max(0, t - 0.61)
    crown.position.set(
      -0.15,
      1.32 + 5 * drop + 0.37 * Math.abs(Math.sin(12 * bounce)) * Math.exp(-5 * bounce),
      0.12,
    )
    crown.rotation.set(0.08, drop * 2.8, 0.12 + drop * 0.48)
  }
}

export function celebration(scene) {
  const colors = [0xffc944, 0x6dfff7, 0xff5477, 0xb294ff, 0xfff399]
  const count = 280
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide })
  const pieces = new T.InstancedMesh(new T.PlaneGeometry(1, 1), material, count)
  pieces.frustumCulled = false
  scene.add(pieces)
  const model = new T.Object3D()
  const color = new T.Color()
  const seeds = Array.from({ length: count }, (_, i) => {
    pieces.setColorAt(i, color.setHex(colors[i % colors.length]))
    return {
      angle: Math.random() * Math.PI * 2,
      speed: 4 + Math.random() * 7,
      depth: Math.random() * 4 - 2,
      rotation: 4 + Math.random() * 9,
      delay: Math.random() * 0.16,
    }
  })
  const centers = [
    [-4.9, 1.3],
    [5.7, 1.6],
    [-1.85, 2.1],
    [2.5, -0.4],
  ]
  const flashes = centers.map(([x, y], i) => {
    const flash = halo(scene, colors[i], 4)
    flash.position.set(x, y, -1)
    return flash
  })
  return (game) => {
    const won = game.phase === 'won'
    pieces.visible = won
    for (const [i, flash] of flashes.entries()) {
      const elapsed = (game.phaseTime - 0.24 - i * 0.49) % 4.7
      flash.visible = won && elapsed >= 0 && elapsed < 0.55
      flash.material.opacity = Math.max(0, 1 - elapsed / 0.55)
    }
    if (!won) return
    for (let i = 0; i < count; i++) {
      const k = i % centers.length
      const { angle, speed, depth, rotation, delay } = seeds[i]
      const t = (game.phaseTime - 0.24 - k * 0.49 - delay) % 4.7
      const travel = (speed * (1 - Math.exp(-2.6 * t))) / 2.6
      const size = t < 0 ? 0 : Math.max(0, Math.min(1, (3.4 - t) * 2))
      const [x, y] = centers[k]
      model.position.set(
        x + Math.cos(angle) * travel + t * 0.25 * Math.sin(t * 4 + angle),
        y + Math.sin(angle) * travel - 2.6 * (t - (1 - Math.exp(-2 * t)) * 0.5),
        depth * t - 0.4,
      )
      model.rotation.set(angle + rotation * t, angle + t * 5, rotation * t * 0.5)
      model.scale.set(size * 0.07, size * (0.15 + 0.12 * Math.exp(-4 * t)), 1)
      model.updateMatrix()
      pieces.setMatrixAt(i, model.matrix)
    }
    pieces.instanceMatrix.needsUpdate = true
  }
}
