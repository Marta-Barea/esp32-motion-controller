import * as T from 'three'
import { ball, group, light, mesh, paint, solid, tube, V } from './shapes.js'
import { makeCrown } from './victory.js'

const { sin, cos, sqrt } = Math
const clamp = T.MathUtils.clamp
const surface = `
  vec3 n = normalize(vNormal);
  float top = smoothstep(-.8, .75, n.y);
  diffuseColor.rgb = mix(vec3(.115,.025,.75), diffuseColor.rgb, top);
  diffuseColor.rgb += vec3(0.,.26,.14)*smoothstep(.2,.93,n.y);
  // Pequeñas escamas tridimensionales, fijas en la piel.
  vec3 p = point*31.;
  p.x += .5*mod(floor(p.y),2.);
  vec3 cell = fract(p)-.5;
  float grain = fract(sin(dot(floor(p),vec3(13.1,39.13,71.7)))*4358.1);
  diffuseColor.rgb *= .96 + .08*grain + .07*(1.-smoothstep(.2,.43,length(cell)));
  diffuseColor.rgb += vec3(.05,.23,.42)*pow(1.-abs(n.z),2.);
`
const scales = (pattern = '') => paint(solid(0x207aff, { roughness: 0.48 }), surface + pattern)
const skin = scales()
const faceSkin = scales(`
  float edge = -.55 + .185 * point.x * point.x;
  float throat = (1.-smoothstep(edge-.075,edge,point.y))*smoothstep(-.2,.95,point.z);
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.18,.75,1.),throat*.94);
  float eyeDistance = length(vec3(abs(point.x)-.99, point.y-.593, point.z-.78));
  diffuseColor.rgb *= mix(.48,1.,smoothstep(.72,1.04,eyeDistance));
`)
const belly = scales(`
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.15,.55,1.),1.-smoothstep(-.77,-.48,point.y));
  diffuseColor.rgb *= .48 + .52*smoothstep(.04,.75,length(point.xy-vec2(.8,.32)));
`)
const aqua = solid(0x47eaff)
const dark = solid(0x140932, { roughness: 0.95 })
const crest = solid(0x278dfb)
const lilac = solid(0x9284ff)
const cream = solid(0xfff9df, { roughness: 0.3 })
const white = light(0xffffff)

function eye(head, side) {
  const socket = group(head, side * 0.99, 0.593, 0.78)
  ball(socket, skin, 0, 0, 0, 0.786, 0.814, 0.767)
  const lid = group(socket)
  const gaze = group(lid, 0, 0, 0.241)
  ball(gaze, cream, 0, 0, 0, 0.64)
  ball(gaze, dark, 0, 0, 0.494, 0.445, 0.445, 0.198)
  ball(gaze, solid(0xffad29), 0, 0, 0.528, 0.415, 0.415, 0.18)
  ball(gaze, solid(0x100d2b, { roughness: 0.22 }), 0, 0.013, 0.584, 0.334, 0.357, 0.168)
  ball(gaze, white, -0.108, 0.174, 0.74, 0.096)
  ball(gaze, white, 0.123, -0.122, 0.744, 0.039)
  const line = tube(
    lid,
    dark,
    [
      [-0.48, -0.05, 0.637],
      [-0.25, 0.085, 0.747],
      [0, 0.128, 0.767],
      [0.25, 0.085, 0.747],
      [0.48, -0.05, 0.637],
    ],
    0.032,
  )
  const inverse = new T.Quaternion()
  return (time, aim, blink, glance, fixed) => {
    // Orientación en espacio de cámara independiente del giro de la cabeza.
    head.getWorldQuaternion(inverse).invert()
    lid.quaternion.copy(inverse)
    lid.rotation.y += side * 0.13 + 0.22
    const wander = fixed ? 0 : 0.075 * sin(time * 2.5 + side * 2)
    gaze.rotation.y = (0.29 + 0.052 * aim.x - 0.11 * side + wander) * (1 - glance) - 0.22 * glance
    gaze.rotation.x = (-0.13 - aim.y * 0.129 + wander) * (1 - glance)
    gaze.position.z = 0.241 - blink * 0.203
    gaze.visible = blink < 0.6
    line.visible = !gaze.visible
  }
}

// La misma superficie define el hocico, la sonrisa y la salida de la lengua.
function face(a, h) {
  const r = sqrt(Math.max(0, 1 - h * h))
  const x = sin(a) * r
  const z = cos(a) * r
  return [1.53 * x * (1 - 0.12 * h), 1.28 * h + 0.22 * x * x - 0.1 * z, 1.44 * z * (1 - 0.21 * h)]
}

function makeHead(head) {
  const geo = new T.SphereGeometry(1, 96, 64)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(i, ...face(Math.atan2(pos.getX(i), pos.getZ(i)), pos.getY(i)))
  }
  geo.computeVertexNormals()
  const jaw = mesh(head, geo, faceSkin)
  const opened = pos.clone()
  for (let i = 0; i < pos.count; i++) {
    const nearLip = Math.exp(-1.9 * pos.getX(i) ** 2) * Math.max(0, pos.getZ(i) / 1.44)
    const drop = clamp((-pos.getY(i) - 0.23) * 3.2, 0, 1)
    opened.setY(i, pos.getY(i) - 0.22 * drop * nearLip)
  }
  geo.morphAttributes.position = [opened]
  jaw.updateMorphTargets()
  const lip = (a, h = 0) => {
    const [x, y, z] = face(a, -0.335 + 0.058 * (a * a) + h)
    return [x * 1.012, y, z * 1.012]
  }
  const smile = Array.from({ length: 33 }, (_, i) => lip((i - 16) * 0.08))
  tube(head, dark, smile, (t) => 0.032 + 0.016 * Math.pow(2 * t - 1, 6), 64)
  for (const side of [-1, 1]) {
    ball(head, dark, ...lip(side * 1.28), 0.057)
    const nose = face(side * 0.22, -0.095)
    ball(head, crest, ...nose, 0.105, 0.094, 0.046)
    ball(head, dark, nose[0], nose[1] + 0.016, nose[2] + 0.036, 0.057, 0.037, 0.018)
    for (const [a, h, r] of [
      [1.23, 0.06, 0.065],
      [1.39, 0.14, 0.042],
      [1.45, 0.013, 0.075],
      [1.58, 0.12, 0.038],
      [1.12, -0.07, 0.041],
      [1.66, 0, 0.04],
    ]) {
      ball(head, aqua, ...face(a * side, h), r)
    }
  }
  // Cresta de aletas redondeadas.
  for (let i = 0; i < 8; i++) {
    const a = i * 0.31
    const fin = ball(
      head,
      i % 2 ? crest : aqua,
      0,
      1.239 * cos(a),
      -1.32 * sin(a),
      0.155,
      0.525 - 0.033 * i,
      0.24,
    )
    fin.rotation.x = -0.52 - a
  }
  const mouth = group(head, 0, -0.55, 1.48)
  ball(mouth, dark, 0, 0, 0, 0.529, 0.244, 0.09)
  ball(mouth, solid(0xcf326d), 0, -0.096, 0.04, 0.36, 0.126, 0.069)
  const eyes = [-1, 1].map((side) => eye(head, side))
  return { eyes, jaw, mouth }
}

function makeBody(root) {
  const body = group(root, -4.01, -1.39, 0.07)
  ball(body, belly, 0, 0, 0, 1.505, 0.991, 0.901)
  for (let i = 0; i < 7; i++) {
    const a = 0.12 + i * 0.215
    ball(
      body,
      i % 2 ? crest : aqua,
      -1.42 * sin(a),
      0.945 * cos(a),
      0,
      0.16,
      0.296 - 0.016 * i,
      0.118,
    ).rotation.z = a + 0.28
  }
  for (let i = 0; i < 5; i++) {
    const x = -0.96 + i * 0.388
    const y = 0.37 + 0.13 * sin(i * 0.88)
    const r = 0.093 + 0.04 * sin(i * 1.2)
    for (const [dx, dy, size] of [
      [0, 0, r],
      [-0.098, -0.224, r * 0.54],
      [0.088, -0.31, r * 0.29],
    ]) {
      const z = 0.9 * sqrt(1 - ((x + dx) / 1.505) ** 2 - ((y + dy) / 0.991) ** 2)
      ball(body, dy ? lilac : aqua, x + dx, y + dy, z, size, size, size * 0.78)
    }
  }
  const tail = [
    [-4.74, -1.51, 0],
    [-5.26, -1.24, 0.15],
  ]
  for (let i = 0; i <= 112; i++) {
    const a = 0.85 + i * 0.099
    const r = 1.205 - 0.0093 * i
    tail.push([-6.2 + r * cos(a), -1.99 + r * sin(a), 0.36 + 0.005 * i])
  }
  tube(root, skin, tail, (t) => 0.357 - 0.27 * t, 144, 24)
  ball(root, aqua, ...tail.at(-1), 0.092)
  // Patas traseras y delanteras, con dedos curvados alrededor de la corteza.
  for (const side of [-1, 1]) {
    for (const back of [true, false]) {
      const x = (back ? -4.9 : -2.943) + (side < 0 ? 0.42 : 0)
      const y = back ? -2.28 : -2.207
      const leg = group(root, x, y, 0)
      const knee = back ? 0.35 : -0.41
      tube(
        leg,
        skin,
        [
          [back ? 0.24 : -0.26, 0.95, side * 0.54],
          [knee, 0.564, side * 0.81],
          [knee * 0.68, 0.274, side * 0.816],
          [0, 0.105, side * 0.326],
        ],
        (t) => 0.259 - 0.134 * t,
        25,
        16,
      )
      ball(leg, skin, knee, 0.56, side * 0.81, back ? 0.342 : 0.21, back ? 0.39 : 0.204, 0.207)
      ball(leg, crest, 0, 0.095, side * 0.326, 0.343, 0.145, 0.22)
      for (let j = -1; j <= 1; j++) {
        const tip = [j * 0.247, -0.22 + 0.047 * j * j, side * 0.59]
        tube(leg, crest, [[j * 0.117, 0.13, side * 0.343], [j * 0.21, 0.031, side * 0.487], tip], 0.091)
        ball(leg, aqua, ...tip, 0.096, 0.117, 0.099)
      }
    }
  }
  return body
}

export function chameleon(scene) {
  const root = group(scene)
  const body = makeBody(root)
  const head = group(root)
  const { eyes, jaw, mouth } = makeHead(head)
  const crown = makeCrown(head)
  let yaw = 0.74,
    tilt = 0.15,
    clock = 0
  return function pose(dt, time, aim, { fixed, open, glance, happy, recoil, focus, celebration }) {
    if (!fixed && !focus) clock += dt
    const ease = fixed ? 1 : 1 - Math.exp(-dt * 13)
    yaw += ((0.445 + aim.x * 0.078) * (1 - glance) - yaw) * ease
    tilt += ((0.09 + aim.y * 0.138) * (1 - glance) - tilt) * ease
    body.scale.y = 1 + 0.023 * sin(clock * 2.7)
    head.position.set(-2.51 - 0.115 * recoil, -0.548 + 0.039 * sin(clock * 2.7) + happy * 0.09, 0.736)
    head.rotation.set(
      -tilt + 0.31 * happy,
      yaw,
      0.042 * sin(clock * 1.67) + 0.185 * glance + 0.075 * happy,
      'YXZ',
    )
    crown(celebration)
    if (celebration !== null) {
      head.rotation.z += 0.1 * sin(celebration * 5)
      head.position.y += 0.09 * Math.abs(sin(celebration * 5))
    }
    jaw.morphTargetInfluences[0] = open
    mouth.visible = open > 0.02
    mouth.scale.y = open
    eyes.forEach((animate, i) => {
      const blink = fixed || focus ? 0 : clamp(1.48 - Math.abs((time % 4.66) - 3.72 - i * 0.038) * 14, 0, 1)
      const wink =
        celebration !== null && i === 0 ? clamp(1.8 - Math.abs((celebration % 4) - 1.42) * 9, 0, 1) : 0
      animate(time, aim, Math.max(wink, blink, Math.min(1, happy * 1.6)), glance, fixed || focus)
    })
    return head.localToWorld(V(0, -0.55, 1.52))
  }
}
