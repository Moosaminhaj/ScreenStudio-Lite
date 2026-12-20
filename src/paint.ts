import { camera, clamp, pointer, theme, type Clip, type Settings } from './model'

type Ctx = CanvasRenderingContext2D
function box(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = fill
  c.fill()
}

function orbit(c: Ctx, t: number) {
  const text = (s: string, x: number, y: number, size = 20, color = '#202330', weight = 550) => {
    c.font = weight + ' ' + size + 'px Inter, sans-serif'
    c.fillStyle = color
    c.fillText(s, x, y)
  }
  const dot = (x: number, y: number, r: number, color: string) =>
    box(c, x - r, y - r, r * 2, r * 2, r, color)
  const avatar = (x: number, y: number, i: number) => {
    dot(x, y, 18, 'white')
    dot(x, y, 16, ['#454462', '#ff906d', '#9881ec', '#17a887'][i % 4])
    text(['JD', 'AL', 'MK', 'NS'][i % 4], x - 9, y + 5, 13, 'white', 700)
  }
  const gray = '#767a8b',
    purple = '#6947ec'
  box(c, 0, 0, 1440, 900, 0, '#fff')
  box(c, 0, 0, 268, 900, 0, '#f7f8fc')
  box(c, 267, 0, 1, 900, 0, '#e8e8ef')
  dot(50, 54, 22, purple)
  dot(50, 54, 11, '#f7f8fc')
  dot(65, 38, 7, '#ffad76')
  text('Orbit', 86, 65, 36, '#212030', 760)
  text('⌄', 215, 61, 23, gray)
  const nav = ['⌂   Home', '◫   My tasks', '▣   Inbox', '◷   Activity']
  nav.forEach((s, i) => text(s, 34, 143 + i * 55, 22, '#535568'))
  box(c, 194, 229, 38, 30, 9, '#e5e2fd')
  text('5', 207, 251, 18, purple, 700)
  text('WORKSPACE', 34, 383, 16, gray, 680)
  text('+', 219, 385, 24, gray)
  box(c, 16, 406, 235, 51, 11, '#eae6ff')
  ;['Product', 'Design', 'Marketing', 'Engineering'].forEach((s, i) => {
    box(c, 37, 423 + i * 57, 17, 17, 5, [purple, '#ee799c', '#f8ae43', '#31beab'][i])
    text(s, 70, 439 + i * 57, 22, i ? '#565969' : purple, i ? 500 : 660)
  })
  text('☆   Favorites', 33, 714, 21, gray)
  text('⚙   Settings', 33, 770, 21, gray)
  avatar(49, 844, 0)
  text('Jules Davis', 78, 851, 21)
  text('Workspace   /   Product', 315, 58, 20, gray)
  for (let i = 0; i < 3; i++) avatar(1220 + i * 26, 51, i)
  box(c, 1310, 29, 96, 45, 10, '#f2f1fa')
  text('Share', 1329, 59, 20, '#4d4d62')
  box(c, 268, 96, 1172, 1, 0, '#ececf4')
  text('Product roadmap', 315, 177, 45, '#1e2031', 720)
  text('☆', 720, 176, 32, '#85899a')
  text('▥  Board', 316, 253, 22, purple, 680)
  text('☰  List', 471, 253, 22, gray)
  text('▦  Calendar', 590, 253, 22, gray)
  text('≡  Filter', 1090, 251, 21, gray)
  box(c, 1210, 208, 188, 60, 13, purple)
  text('+  New task', 1241, 246, 22, 'white', 620)
  box(c, 313, 278, 1085, 2, 0, '#e9e9f0')
  box(c, 313, 276, 110, 5, 2, purple)
  const tasks = [
    ['Landing page', 'Design', 'Wireframe the hero section'],
    ['API documentation', 'Dev', 'Update integration examples'],
    ['Onboarding flow', 'Product', 'Simplify the welcome steps'],
    ['Mobile navigation', 'Design', 'Explore bottom tab layouts'],
    ['Analytics setup', 'Dev', 'Connect workspace events'],
    ['Customer interviews', 'Research', 'Summarize early feedback'],
  ]
  const tags: Record<string, string[]> = {
    Design: ['#f7e7f3', '#b44b91'],
    Dev: ['#dcefff', '#2879b8'],
    Product: ['#ebe6ff', purple],
    Research: ['#fff0d7', '#bd7316'],
  }
  for (let i = 0; i < 3; i++) {
    const x = 310 + i * 369
    box(c, x, 314, 351, 620, 17, '#f6f7fa')
    dot(x + 28, 354, 8, ['#8c93ab', '#feae44', '#2fc497'][i])
    text(['To do', 'In progress', 'Done'][i], x + 48, 362, 23, '#37394a', 670)
    text('2', x + [131, 201, 132][i], 362, 20, gray)
    text('+', x + 303, 361, 24, gray)
    for (let j = 0; j < 2; j++) {
      const y = 390 + j * 242,
        n = i * 2 + j,
        [title, tag, desc] = tasks[n]
      box(c, x + 14, y + 3, 323, 225, 15, '#e4e5ed')
      box(c, x + 14, y, 323, 225, 15, 'white')
      box(c, x + 33, y + 20, tag.length * 10 + 30, 33, 8, tags[tag][0])
      text(tag, x + 46, y + 43, 17, tags[tag][1], 650)
      text('···', x + 282, y + 45, 25, gray)
      text(title, x + 33, y + 94, 24, '#292b3c', 680)
      text(desc, x + 33, y + 130, 18, gray, 460)
      box(c, x + 33, y + 159, 285, 1, 0, '#eeeeF4')
      avatar(x + 52, y + 192, n + 1)
      text('◷  Jun ' + (12 + n), x + 224, y + 199, 16, gray)
    }
  }
  if (t > 2.2 && t < 4.1) box(c, 324, 390, 323, 5, 2, purple)
  if (t > 5.9 && t < 7.4) {
    c.shadowColor = '#28234933'
    c.shadowBlur = 32
    box(c, 1090, 277, 305, 144, 15, '#fff')
    c.shadowBlur = 0
    text('＋   Create task', 1119, 330, 21)
    text('▤   Use template', 1119, 383, 21)
  }
  if (t > 9.3) box(c, 693, 632, 323, 5, 2, purple)
}

export function colors(s: Settings) {
  return theme[s.background]?.slice(1) ?? [s.color, s.color]
}

export function paint(c: Ctx, clip: Clip, s: Settings, t: number, video?: HTMLVideoElement) {
  const { width: w, height: h } = c.canvas
  const unit = Math.min(w / 1440, h / 900)
  const gradient = c.createLinearGradient(0, 0, w * 0.65, h)
  const stops = colors(s)
  stops.forEach((v, i) => gradient.addColorStop(i / (stops.length - 1), v))
  c.fillStyle = gradient
  c.fillRect(0, 0, w, h)
  if (s.background < 7) {
    for (const [x, y, r, idx] of [
      [0.08, 0.88, 0.62, 1],
      [0.85, 0.1, 0.61, 0],
      [0.95, 0.75, 0.52, 2],
      [0.32, 0.06, 0.45, 2],
    ]) {
      const g = c.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w)
      g.addColorStop(0, stops[idx] + 'ec')
      g.addColorStop(1, stops[idx] + '00')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
    }
  }
  const margin = (Math.min(w, h) * s.padding) / 100
  const bar = s.windowBar ? 36 * unit : 0
  const k = Math.min((w - 2 * margin) / clip.width, (h - 2 * margin - bar) / clip.height)
  const bw = clip.width * k,
    bh = clip.height * k
  const left = (w - bw) / 2,
    top = (h - bh - bar) / 2
  c.save()
  c.translate(left, top)
  c.shadowColor = 'rgba(12,7,42,' + s.shadow / 105 + ')'
  c.shadowOffsetY = unit * 23
  c.shadowBlur = unit * 55
  box(c, 0, 0, bw, bh + bar, s.radius * unit, '#f5f5f8')
  c.shadowColor = 'transparent'
  c.clip()
  if (bar) {
    ;['#fa6059', '#f9bd38', '#2bca42'].forEach((color, i) =>
      box(c, (17 + i * 21) * unit, 12 * unit, 12 * unit, 12 * unit, 6 * unit, color),
    )
    box(c, 0, bar - 1, bw, 1, 0, '#dfdfe7')
  }
  c.translate(0, bar)
  c.beginPath()
  c.rect(0, 0, bw, bh)
  c.clip()
  const cam = camera(s.zoom ? s.markers : [], t, s.strength)
  c.translate(bw / 2, bh / 2)
  c.scale(cam.scale, cam.scale)
  c.translate(-bw * cam.x, -bh * cam.y)
  if (!clip.src) {
    c.save()
    c.scale(k, k)
    orbit(c, t)
    c.restore()
  } else if (video && video.readyState >= 2) c.drawImage(video, 0, 0, bw, bh)
  if (s.ripple) {
    for (const m of s.markers) {
      const d = (t - m.t) / 0.48
      if (d < 0 || d > 1) continue
      c.beginPath()
      c.arc(m.x * bw, m.y * bh, (10 + 34 * d) * unit, 0, Math.PI * 2)
      c.strokeStyle = 'rgba(105,71,236,' + (1 - d) + ')'
      c.lineWidth = 4 * unit
      c.stroke()
    }
  }
  if (s.cursor && clip.points.length) {
    const { x, y } = pointer(clip.points, t, s.smooth)
    if (x >= 0 && y >= 0 && x <= 1 && y <= 1) {
      c.translate(bw * x, bh * y)
      c.scale(s.size * unit, s.size * unit)
      c.shadowColor = '#12112466'
      c.shadowBlur = 4
      c.shadowOffsetY = 2
      const arrow = new Path2D('M0 0 L3 26 L10 19 L15 30 L20 27 L15 17 L25 16 Z')
      c.lineJoin = 'round'
      c.lineWidth = 3
      c.strokeStyle = 'white'
      c.stroke(arrow)
      c.fillStyle = '#16161c'
      c.fill(arrow)
    }
  }
  c.restore()
}
