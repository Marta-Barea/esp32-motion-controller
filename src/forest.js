import * as T from 'three'
import { ball, group, halo, light, mesh, paint, solid, tube } from './shapes.js'

function leaf(parent, x, y, z, angle, size, color) {
  const leaf = group(parent, x, y, z)
  leaf.rotation.z = angle
  leaf.scale.setScalar(size)
  const geo = new T.PlaneGeometry(1, 1, 16, 24)
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const t = uv.getY(i),
      w = uv.getX(i) * 2 - 1
    const width = Math.sin(t * Math.PI) ** 0.84
    position.setXYZ(
      i,
      w * 0.36 * width + 0.33 * t * t,
      t,
      (0.17 - 0.236 * Math.abs(w)) * width - 0.18 * t * t,
    )
  }
  geo.computeVertexNormals()
  const mat = paint(
    solid(color, { side: T.DoubleSide }),
    `
    float x = abs(vUv.x-.5);
    float v = vUv.y;
    float rib = smoothstep(.44,.5,abs(fract((v-.43*pow(x,1.3))*7.)-.5));
    diffuseColor.rgb *= (.48 + v + .26*rib + .68*(1.-smoothstep(.0,.018,x)));
  `,
  )
  mat.defines = { USE_UV: '' }
  mesh(leaf, geo, mat)
  return leaf
}

function branch(scene) {
  const wood = paint(
    solid(0x643864),
    `
    float s = point.x;
    float t = point.y*18.+point.z*12.+sin(s*3.)+sin(s*7.+point.z*4.)*.36;
    float grain = sin(t+sin(t*.72+s))*.19 + sin(3.*t+s)*.064 + sin(t*11.)*.037;
    diffuseColor.rgb *= (.77+grain+.22*sin(point.x*3.+t*.22));
    float moss = smoothstep(.43,.88,normalize(vNormal).y+grain*.58);
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.014,.19,.19)*(.84+grain),moss);
    float shade = 1. - smoothstep(.5,2.1,abs(s+4.1));
    float contact = exp(-12.*pow(abs(s+4.9),2.)) + exp(-12.*pow(abs(s+2.94),2.));
    diffuseColor.rgb *= (.68 + .32*smoothstep(-5.3,-1.7,s))*(1.-.55*shade-.34*contact);
    diffuseColor.rgb += .017 * vec3(1.,.55,.18)*smoothstep(.12,.25,grain);
  `,
  )
  tube(
    scene,
    wood,
    [
      [-14, -4.76, -0.8],
      [-9, -3.49, -0.51],
      [-5.65, -2.945, -0.24],
      [-4, -2.831, -0.15],
      [-2.8, -2.716, -0.06],
      [-1.53, -2.77, 0.02],
      [-0.65, -2.565, 0.06],
      [0.24, -2.25, 0.04],
    ],
    (t) => 0.066 + (1 - t ** 3) * 0.863,
    124,
    32,
  )
  tube(
    scene,
    wood,
    [
      [-1.6, -2.65, 0.11],
      [-1, -2.749, 0.23],
      [-0.52, -2.92, 0.22],
      [-0.13, -2.84, 0.22],
    ],
    (t) => 0.229 - 0.214 * t,
  )
  leaf(scene, 0.14, -2.29, 0.09, -0.97, 0.807, 0x24af94)
  leaf(scene, 0.14, -2.29, 0.08, 0.54, 0.526, 0x3ddaba)
  leaf(scene, -0.18, -2.85, 0.29, -1.85, 0.525, 0x248da2)
  leaf(scene, -0.22, -2.85, 0.25, -0.54, 0.41, 0x28c7b2)
  const moss = solid(0x198c89)
  for (let i = 0; i < 24; i++) {
    const x = -2.52 + i * 0.064
    ball(
      scene,
      moss,
      x,
      -2.369 - 0.062 * Math.sin(i * 0.22),
      0.264 + 0.053 * Math.sin(i * 2),
      0.053 + 0.028 * Math.sin(i * 1.74),
      0.041 + 0.033 * Math.cos(i * 2),
      0.045,
    )
  }
  leaf(scene, -7.76, -3.32, 1.8, -0.4, 1.12, 0x15477a)
  leaf(scene, -7.76, -3.32, 1.9, -1.33, 1.4, 0x18517d)
  leaf(scene, -7.65, -3.32, 2, -1.94, 1.22, 0x3d439b)
}

export function forest(scene) {
  scene.add(new T.HemisphereLight(0xfffaff, 0xb495ff, 1.25))
  for (const [x, y, z, color, intensity] of [
    [-4, 7, 5, 0xfff6ee, 2.1],
    [4, 6, -4, 0x79efff, 4.2],
    [-3, -4, -1, 0x985aff, 1.8],
  ]) {
    const sun = new T.DirectionalLight(color, intensity)
    sun.position.set(x, y, z)
    scene.add(sun)
  }
  branch(scene)
  const spark = light(0xfff6bd)
  const bugs = Array.from({ length: 52 }, (_, i) => {
    const mote = group(scene)
    const size = 0.009 + 0.017 * Math.random()
    ball(mote, spark, 0, 0, 0, size)
    halo(mote, i % 4 ? 0xffad23 : 0x4effed, size * 19, 0.77)
    const x = Math.random() * 20 - 10
    const y = Math.random() * 10 - 5
    return (t) => {
      mote.position.set(x + 0.36 * Math.sin(0.53 * t + i), y + 0.24 * Math.cos(t * 0.74 + i * 5), -1.5)
      mote.scale.setScalar(0.66 + 0.51 * Math.sin(t * 1.57 + i * 9))
    }
  })
  return (time) => bugs.forEach((move) => move(time))
}
