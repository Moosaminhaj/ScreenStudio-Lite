export type Point = { t: number; x: number; y: number; click?: boolean }
export type Clip = {
  id: string
  title: string
  width: number
  height: number
  duration: number
  points: Point[]
  src?: string
}
export const theme = [
  ['Aurora', '#4333ac', '#956bff', '#ff9cc7', '#ffd697'],
  ['Ocean', '#0c2772', '#006ed8', '#46c8ff', '#d2ffee'],
  ['Sunset', '#9a235b', '#e74864', '#ff9666', '#ffe997'],
  ['Lagoon', '#083451', '#046973', '#41cab3', '#d4ff9d'],
  ['Dusk', '#20215b', '#4650bf', '#da80ef', '#ffbcde'],
  ['Honey', '#e06e22', '#ffac34', '#ffdc7c', '#fffbd1'],
  ['Slate', '#17171e', '#333442', '#636779', '#999cb1'],
  ['Chalk', '#fafafb', '#fafafb', '#fafafb', '#fafafb'],
  ['Ink', '#101013', '#101013', '#101013', '#101013'],
]
export const defaults = {
  background: 0,
  color: '#a7a4fc',
  padding: 9,
  radius: 16,
  shadow: 52,
  ratio: '16:9',
  windowBar: true,
  zoom: true,
  strength: 1.65,
  cursor: true,
  size: 1.3,
  smooth: 65,
  ripple: true,
  speed: 1,
  start: 0,
  end: 0,
  markers: [] as Point[],
}
export type Settings = typeof defaults
export const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v))
export const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))

export function dimensions(ratio: string, clip: Clip, edge: number) {
  const [w, h] = ratio === 'Source' ? [clip.width, clip.height] : ratio.split(':').map(Number)
  const even = (x: number) => Math.max(2, Math.round((x * edge) / Math.max(w, h) / 2) * 2)
  return [even(w), even(h)]
}

export function pointer(points: Point[], time: number, smoothing: number) {
  if (!points.length) return { x: 0.5, y: 0.5 }
  let lo = 0,
    hi = points.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (points[mid].t < time) lo = mid + 1
    else hi = mid
  }
  const a = points[Math.max(0, lo - 1)],
    b = points[lo]
  const p = clamp((time - a.t) / (b.t - a.t || 1))
  const raw = { x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p }
  const range = smoothing * 0.002
  if (!range) return raw
  // Symmetric filtering avoids introducing a permanent lag behind clicks.
  let x = raw.x,
    y = raw.y,
    weight = 1
  for (let i = lo - 1; i >= 0 && points[i].t >= time - range; i--) lo = i
  for (let i = lo; i < points.length && points[i].t <= time + range; i++) {
    const q = points[i],
      k = clamp(1 - Math.abs(q.t - time) / range)
    if (q.click && Math.abs(q.t - time) < 0.001) return q
    x += q.x * k
    y += q.y * k
    weight += k
  }
  return { x: x / weight, y: y / weight }
}

export function camera(markers: Point[], t: number, strength: number) {
  let amount = 0,
    sum = 0,
    x = 0,
    y = 0
  for (const m of markers) {
    const dt = t - m.t
    if (dt < -0.55 || dt > 1.75) continue
    const k = ease((dt + 0.55) / 0.55) * ease((1.75 - dt) / 0.65)
    const weight = k * Math.exp(2 * Math.min(0, -dt))
    amount = Math.max(amount, k)
    x += weight * m.x
    y += weight * m.y
    sum += weight
  }
  const scale = 1 + (strength - 1) * amount
  const focus = (v: number) => clamp(0.5 + (v / (sum || 1) - 0.5) * amount, 0.5 / scale, 1 - 0.5 / scale)
  return { scale, x: focus(x), y: focus(y) }
}

export function stamp(t: number) {
  const cs = Math.round(t * 100)
  return [Math.floor(cs / 6000), Math.floor(cs / 100) % 60, cs % 100]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}

export const demo: Clip = {
  id: 'demo',
  title: 'Orbit workspace',
  width: 1440,
  height: 900,
  duration: 12,
  points: [],
}
const path = [
  [0, 0.69, 0.64],
  [1, 0.65, 0.55],
  [2.1, 0.365, 0.46],
  [2.45, 0.365, 0.46],
  [4, 0.58, 0.55],
  [5.7, 0.85, 0.235],
  [6.3, 0.85, 0.235],
  [8, 0.47, 0.55],
  [9.1, 0.555, 0.73],
  [9.6, 0.555, 0.73],
  [12, 0.69, 0.64],
]
for (let i = 0; i <= 720; i++) {
  const t = i / 60,
    b = path.findIndex((row) => row[0] >= t)
  const [t1, x1, y1] = path[Math.max(0, b - 1)],
    [t2, x2, y2] = path[b],
    f = ease((t - t1) / (t2 - t1 || 1))
  demo.points.push({
    t,
    x: x1 + (x2 - x1) * f,
    y: y1 + (y2 - y1) * f,
    click: [132, 354, 558].includes(i),
  })
}
