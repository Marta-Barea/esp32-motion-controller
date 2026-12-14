import * as T from 'three'

export const V = (x, y, z) => new T.Vector3(x, y, z)
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}

export const solid = (color, options) => new T.MeshStandardMaterial({ color, ...options })
export const light = (color) => new T.MeshBasicMaterial({ color })

export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, material)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}

const unit = new T.SphereGeometry(1, 40, 28)
const detail = new T.SphereGeometry(1, 14, 10)
export function ball(parent, material, x, y, z, w, h = w, d = w) {
  const m = mesh(parent, Math.max(w, h, d) < 0.15 ? detail : unit, material, x, y, z)
  m.scale.set(w, h, d)
  return m
}

// Barrido con radio variable, para dedos, cola y ramas.
export function tube(parent, material, points, radius, steps = 32, sides = 10) {
  const curve = new T.CatmullRomCurve3(points.map((p) => V(...p)))
  const shape = new T.TubeGeometry(curve, steps, 1, sides)
  const { position, normal } = shape.attributes
  const n = V()
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const center = curve.getPointAt(t)
    const r = typeof radius === 'function' ? radius(t) : radius
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j
      n.fromBufferAttribute(normal, k).multiplyScalar(r).add(center)
      position.setXYZ(k, n.x, n.y, n.z)
    }
  }
  shape.computeVertexNormals()
  return mesh(parent, shape, material)
}

export function paint(material, fragment) {
  material.customProgramCacheKey = () => fragment
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 point;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n point = position;',
      )
    shader.fragmentShader =
      'varying vec3 point;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n' + fragment,
      )
  }
  return material
}

export function haloTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [stop, alpha] of [
    [0, 1],
    [0.12, 0.7],
    [0.38, 0.25],
    [1, 0],
  ]) {
    grad.addColorStop(stop, 'rgba(255,255,255,' + alpha + ')')
  }
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(canvas)
}

const glow = haloTexture()
export function halo(parent, color, size, opacity = 1) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  s.scale.setScalar(size)
  parent.add(s)
  return s
}
