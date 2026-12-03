import gsap from 'gsap'
import { BUILDINGS, NPCS, STYLES } from './townData'
import { loadGroundAssets } from './groundAssets'

export const N = 26
const TW = 64, K = TW / Math.SQRT2, OL = '#3b2a4a'
const CL = [5, 12, 19], XS = [1, 5, 12, 19, 24] // road centre lines and walking nodes
const rt = (v) => (v >= 4 && v <= 5) || (v >= 11 && v <= 12) || (v >= 18 && v <= 19)
const roadT = (x, y) => rt(x) || rt(y)
const walkT = (x, y) => !roadT(x, y) && (rt(x - 1) || rt(x + 1) || rt(y - 1) || rt(y + 1))
const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const sh = (hex, a) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(Math.min(255, Math.max(0, a > 0 ? v + (255 - v) * a : v * (1 + a)))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})` }
const FL = ['#ff7eb6', '#ffd166', '#ffffff', '#c77dff', '#ff9f68']
const EMOJI = ['🙂', '📖', '💡', '☕', '🎵', '✏️', '⭐', '😄']

// Illustrated chess-piece villager: smooth shapes, gradient shading, dark outline.
export function piece(c, x, y, st, s = 1, wv = 0) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineWidth = 1.8; c.strokeStyle = OL; c.lineJoin = 'round'
  c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(2, 1, 14, 5, 0, 0, 7); c.fill()
  c.fillStyle = st.base; c.beginPath(); c.ellipse(0, -3, 12, 5, 0, 0, 7); c.fill(); c.stroke()
  const body = new Path2D(st.cone ? 'M-11 -5 L11 -5 L4.5 -33 Q0 -36 -4.5 -33 Z' : 'M-8.5 -5 L8.5 -5 L8.5 -32 Q0 -36 -8.5 -32 Z')
  c.save(); c.clip(body)
  if (st.stripes) st.stripes.forEach((col, i) => { c.fillStyle = col; c.fillRect(-12, -5 - (i + 1) * 10, 24, 10) })
  else { c.fillStyle = st.coat; c.fillRect(-12, -36, 24, 32) }
  if (st.panel) { c.fillStyle = st.accent; c.fillRect(-3.5, -34, 7, 20); c.fillStyle = st.tri; c.beginPath(); c.moveTo(-3.5, -34); c.lineTo(3.5, -34); c.lineTo(0, -26); c.fill() }
  const g = c.createLinearGradient(-11, 0, 11, 0); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)')
  c.fillStyle = g; c.fillRect(-12, -36, 24, 32); c.restore(); c.stroke(body)
  c.fillStyle = st.skin; c.beginPath(); c.arc(0, -40, 8, 0, 7); c.fill(); c.stroke()
  if (st.specs) { c.fillStyle = 'rgba(255,255,255,.65)'; [-3.4, 3.4].forEach((dx) => { c.beginPath(); c.arc(dx, -40, 2.8, 0, 7); c.fill(); c.stroke() }) }
  else { c.fillStyle = '#111'; c.beginPath(); c.roundRect(-6.5, -42.5, 13, 5, 2); c.fill() }
  c.fillStyle = st.cap; c.beginPath(); c.arc(0, -42, 8.6, Math.PI, 0); c.closePath(); c.fill(); c.stroke()
  if (st.hat2) { c.fillRect(-5, -54, 10, 5); c.strokeRect(-5, -54, 10, 5) }
  if (st.badge) { c.fillStyle = '#e63946'; c.fillRect(2, -48, 3, 3) }
  c.fillStyle = st.held === 'clip' ? '#f6f6f6' : '#8b5a2b'; c.save(); c.translate(11, -22); c.rotate(0.25); c.fillRect(0, -6, 7, 12); c.strokeRect(0, -6, 7, 12); c.restore()
  if (wv) { c.strokeStyle = st.stripes ? st.stripes[0] : st.coat; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-9, -24); c.lineTo(-16, -34 - wv * 6); c.stroke(); c.fillStyle = st.skin; c.beginPath(); c.arc(-16, -35 - wv * 6, 3, 0, 7); c.fill() }
  c.restore()
}
function makePfp(st) {
  const c = document.createElement('canvas'); c.width = c.height = 64
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#cfe8ff'); g.addColorStop(1, '#fdf3d0')
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); piece(x, 32, 88, st, 1.6); return c.toDataURL()
}

// Procedural clouds: cumulus, stratus, cirrus and heavy clumps, drawn from soft radial puffs.
function makeCloud(kind) {
  const [w, h] = { cumulus: [620, 340], stratus: [900, 200], cirrus: [800, 220], clump: [1000, 480] }[kind]
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const x = c.getContext('2d'), r = Math.random
  const puff = (px, py, rad, a) => { const g = x.createRadialGradient(px, py - rad * 0.25, rad * 0.1, px, py, rad); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.65, `rgba(255,255,255,${a * 0.85})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, rad, 0, 7); x.fill() }
  if (kind === 'cirrus') {
    x.lineCap = 'round'; x.filter = 'blur(3px)'
    for (let i = 0; i < 6; i++) { x.strokeStyle = `rgba(255,255,255,${0.35 + r() * 0.3})`; x.lineWidth = 3 + r() * 8; const y0 = 40 + i * 24 + r() * 20; x.beginPath(); x.moveTo(40 + r() * 60, y0); x.bezierCurveTo(w * 0.3, y0 - 60 * r(), w * 0.6, y0 + 50 * r(), w - 40 - r() * 80, y0 - 20 + r() * 40); x.stroke() }
    x.filter = 'none'
  } else {
    const n = kind === 'stratus' ? 26 : kind === 'clump' ? 34 : 16
    for (let i = 0; i < n; i++) {
      const px = kind === 'stratus' ? 80 + (i / (n - 1)) * (w - 160) : w * (0.2 + r() * 0.6), mid = 1 - Math.abs(px - w / 2) / (w / 2)
      const py = kind === 'stratus' ? h / 2 + (r() - 0.5) * 30 : h * 0.68 - mid * h * 0.34 * r()
      puff(px, py, kind === 'stratus' ? 34 + r() * 30 : 38 + r() * 60 * (0.4 + mid * 0.8), kind === 'stratus' ? 0.55 : 0.95)
    }
    x.globalCompositeOperation = 'source-atop'
    const g = x.createLinearGradient(0, h * 0.35, 0, h * 0.85); g.addColorStop(0, 'rgba(160,180,215,0)'); g.addColorStop(1, 'rgba(150,170,205,.6)')
    x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'
  }
  const s = document.createElement('canvas'); s.width = w; s.height = h
  const sx = s.getContext('2d'); sx.drawImage(c, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = 'rgba(10,25,50,.5)'; sx.fillRect(0, 0, w, h)
  return { k: kind, img: c, shadow: s, w, h }
}

export function createEngine(canvas, h, initial) {
  const ctx = canvas.getContext('2d')
  let groundImages = {}
  loadGroundAssets().then((images) => { groundImages = images })
  let W = 0, H = 0, dpr = 1, cs = 1, sn = 0, tl = null, tp = null
  const intro = initial !== 'town'
  const S = { zoom: intro ? 0.7 : 0.95, theta: Math.PI / 4, ys: 0.5, disperse: intro ? 0 : 1, t: 0, hover: null, sel: null, role: 'teacher' }
  const cam = { gx: 13, gy: 13, vx: 0, vy: 0 }
  const player = { gx: 12, gy: 12, s: 1, ring: 1 }
  const P = (gx, gy) => { const a = gx - N / 2, b = gy - N / 2; return [(a * cs - b * sn) * K, (a * sn + b * cs) * K * S.ys] }
  const vec = (ax, ay) => { const a = ax / K, b = ay / (K * S.ys); return [a * cs + b * sn, -a * sn + b * cs] }
  const hf = () => (1 - S.ys) * 2
  const shown = () => BUILDINGS.filter((b) => !b.salesOnly || S.role === 'sales')

  // ---- static world: grass shades and props, seeded so the town is the same every visit ----
  const rnd = mulberry(11)
  const grass = Array.from({ length: N * N }, () => ['#92d95c', '#88d054', '#9be066'][(rnd() * 3) | 0])
  const near = new Set()
  BUILDINGS.forEach((b) => { for (let i = -1; i <= 3; i++) for (let j = -1; j <= 3; j++) near.add(`${b.x + i},${b.y + j}`) })
  const props = []
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (roadT(x, y) || walkT(x, y) || near.has(`${x},${y}`)) continue
    const r = rnd(), park = x >= 13 && x <= 17 && y >= 20 && y <= 24, p = { x: x + 0.5 + (rnd() - 0.5) * 0.5, y: y + 0.5 + (rnd() - 0.5) * 0.5, s: 0.8 + rnd() * 0.5, k: (rnd() * 5) | 0 }
    if (park && x >= 14 && x <= 16 && y >= 21 && y <= 23) continue
    if (r < (park ? 0.3 : 0.15)) props.push({ ...p, t: 'tree', c: ['#3fae4b', '#52b947', '#2f9e5a'][p.k % 3] })
    else if (r < 0.22) props.push({ ...p, t: 'flowers' })
  }
  for (const c of CL) for (let v = 2; v < N - 1; v += 5) { props.push({ t: 'lamp', x: c + 2.5, y: v + 0.5 }, { t: 'lamp', x: v + 0.5, y: c + 2.5 }) }
  props.push({ t: 'fountain', x: 15.5, y: 22.5 })

  // ---- walkers: villagers roam the road graph and pop emoji bubbles ----
  const nodes = []
  XS.forEach((x) => XS.forEach((y) => { if (CL.includes(x) || CL.includes(y)) nodes.push([x, y]) }))
  const nbrs = ([x, y]) => nodes.filter(([a, b]) => (a === x && CL.includes(x) && Math.abs(XS.indexOf(b) - XS.indexOf(y)) === 1) || (b === y && CL.includes(y) && Math.abs(XS.indexOf(a) - XS.indexOf(x)) === 1))
  const npcs = NPCS.map((n) => {
    const st = { ...STYLES[n.s], ...n.over }, cur = nodes[(Math.random() * nodes.length) | 0]
    return { ...n, st, pfp: makePfp(st), cur, prev: cur, tgt: nbrs(cur)[0], gx: cur[0], gy: cur[1], spd: 0.9 + Math.random() * 0.6, waveUntil: 0, next: Math.random() * 6, until: 0, e: '🙂', dx: 0, dy: 0 }
  })

  // ---- clouds (screen space) ----
  const KINDS = ['cumulus', 'clump', 'stratus', 'cumulus', 'cirrus', 'stratus', 'cirrus', 'cumulus']
  let clouds = []
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight
    canvas.width = W * dpr; canvas.height = H * dpr
  }
  resize()
  const spawn = (k, left) => { const c = makeCloud(k); c.sc = 0.8 + Math.random() * 0.9; c.x = left ? -c.w * c.sc : Math.random() * W - c.w * 0.3; c.y = Math.random() * H * 0.9 - c.h * 0.4; c.sp = 12 + Math.random() * 20; return c }
  clouds = KINDS.map((k) => spawn(k))

  const update = (dt) => {
    clouds = clouds.map((c) => { c.x += c.sp * dt; return c.x > W ? spawn(KINDS[(Math.random() * KINDS.length) | 0], true) : c })
    npcs.forEach((n) => {
      const [tx, ty] = n.tgt, dx = tx - n.gx, dy = ty - n.gy, d = Math.hypot(dx, dy), st = n.spd * dt
      if (d <= st) {
        n.gx = tx; n.gy = ty; const o = nbrs(n.tgt).filter((q) => q !== n.cur), pick = o.length ? o : nbrs(n.tgt)
        n.prev = n.cur; n.cur = n.tgt; n.tgt = pick[(Math.random() * pick.length) | 0]
      } else { n.gx += (dx / d) * st; n.gy += (dy / d) * st; n.dx = dx / d; n.dy = dy / d }
      if (S.t > n.next) { n.e = EMOJI[(Math.random() * EMOJI.length) | 0]; n.until = S.t + 2.6; n.next = S.t + 5 + Math.random() * 8 }
    })
    if (S.disperse > 0.99) {
      const ax = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0)
      const ay = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0)
      if (ax || ay) { const [gx, gy] = vec((ax * 520 * dt) / S.zoom, (ay * 520 * dt) / S.zoom); cam.gx += gx; cam.gy += gy }
      if (!(down && drag)) { cam.gx += cam.vx * dt; cam.gy += cam.vy * dt; const k = Math.exp(-dt * 5); cam.vx *= k; cam.vy *= k }
      cam.gx = Math.min(N - 3, Math.max(3, cam.gx)); cam.gy = Math.min(N - 3, Math.max(3, cam.gy))
    }
  }

  // ---- drawing helpers ----
  const poly = (pts, fill, stroke = true) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill() } if (stroke) ctx.stroke() }
  const ball = (x, y, r, c) => { const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r); g.addColorStop(0, sh(c, 0.4)); g.addColorStop(1, c); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke() }
  const ell = (x, y, rx, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * S.ys, 0, 0, 7); ctx.fill() }
  const drawTileImage = (image, x, y, size = 1) => {
    if (!image) return false
    const a = P(x + size, y), b = P(x, y + size), o = P(x, y)
    ctx.save()
    ctx.transform((a[0] - o[0]) / image.width, (a[1] - o[1]) / image.width, (b[0] - o[0]) / image.height, (b[1] - o[1]) / image.height, o[0], o[1])
    ctx.drawImage(image, 0, 0)
    ctx.restore()
    return true
  }

  const ground = (vis) => {
    ctx.lineWidth = 1
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const [cx, cy] = P(x + 0.5, y + 0.5); if (!vis(cx, cy, 90)) continue
      const road = roadT(x, y), walk = !road && walkT(x, y), image = road ? groundImages.road : walk ? groundImages.sidewalk : groundImages.grass
      if (!drawTileImage(image, x, y)) {
        const col = road ? '#8b91a1' : walk ? '#ebe3cf' : grass[y * N + x]
        ctx.strokeStyle = walk ? '#d6cbb0' : col
        poly([P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1)], col)
      }
    }
    if (groundImages.intersection) CL.forEach((x) => CL.forEach((y) => drawTileImage(groundImages.intersection, x - 1, y - 1, 2)))
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2.5; ctx.setLineDash([16, 14])
    CL.forEach((c) => [[0, 4], [6, 11], [13, 18], [20, N]].forEach(([a, b]) => {
      ctx.beginPath(); ctx.moveTo(...P(a, c)); ctx.lineTo(...P(b, c)); ctx.moveTo(...P(c, a)); ctx.lineTo(...P(c, b)); ctx.stroke()
    }))
    ctx.setLineDash([])
  }

  const tree = (p) => {
    const [x, y] = P(p.x, p.y), k = hf(), th = 22 * p.s * k, r = 20 * p.s, sw = Math.sin(S.t * 1.4 + p.x) * 1.5 * k
    ell(x + 6, y + 2, r * 0.9, 'rgba(0,0,0,.18)')
    ctx.fillStyle = '#8a5a34'; ctx.fillRect(x - 3 * p.s, y - th, 6 * p.s, th); ctx.strokeRect(x - 3 * p.s, y - th, 6 * p.s, th)
    ball(x - r * 0.7 + sw, y - th - r * 0.05, r * 0.75, p.c); ball(x + r * 0.7 + sw, y - th, r * 0.75, p.c); ball(x + sw, y - th - r * 0.5, r, p.c)
  }
  const flowers = (p) => {
    const [x, y] = P(p.x, p.y)
    if (groundImages.flowerPatch) {
      const w = K * 1.15 * p.s, h = K * 1.25 * p.s
      ell(x + 3, y + 1, w * 0.34, 'rgba(0,0,0,.17)')
      ctx.drawImage(groundImages.flowerPatch, x - w / 2, y - h, w, h)
      return
    }
    ell(x, y, 16, '#5fa83a'); ctx.stroke()
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + p.k; ball(x + Math.cos(a) * 8, y + Math.sin(a) * 8 * S.ys - 5 * hf(), 3.2, FL[(i + p.k) % 5]) }
  }
  const lamp = (p) => {
    const [x, y] = P(p.x, p.y), top = y - 46 * hf()
    ctx.strokeStyle = '#4a4358'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, top); ctx.stroke(); ctx.strokeStyle = OL; ctx.lineWidth = 1.6
    const g = ctx.createRadialGradient(x, top, 1, x, top, 24); g.addColorStop(0, 'rgba(255,235,150,.55)'); g.addColorStop(1, 'rgba(255,235,150,0)')
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, top, 24, 0, 7); ctx.fill(); ball(x, top - 3, 5, '#fff2b0')
  }
  const fountain = (p) => {
    const [x, y] = P(p.x, p.y), k = hf()
    ell(x, y, 40, '#e7e1d0'); ctx.stroke(); ell(x, y - 4 * k, 32, '#cfe9ff'); ctx.stroke(); ell(x, y - 5 * k, 26, '#6ec6ff')
    ctx.fillStyle = '#e7e1d0'; ctx.fillRect(x - 4, y - 24 * k - 2, 8, 24 * k + 2)
    for (let i = 0; i < 10; i++) {
      const ph = (S.t * 1.1 + i / 10) % 1, a = i * 0.63, px = x + Math.cos(a) * ph * 20, py = y - 24 * k - (1 - (2 * ph - 1) ** 2) * 18 * k + Math.sin(a) * ph * 20 * S.ys
      ctx.fillStyle = `rgba(255,255,255,${1 - ph * 0.5})`; ctx.beginPath(); ctx.arc(px, py + ph * 24 * k, 2.2, 0, 7); ctx.fill()
    }
  }

  const building = (b) => {
    const hh = b.h * hf(), rh = b.rh * hf(), X = b.x, Y = b.y, F = 3, o = 0.35
    const A = P(X, Y + F), B = P(X + F, Y + F), C = P(X + F, Y), up = (p, k = hh) => [p[0], p[1] - k]
    const hov = S.hover === b.id, sel = S.sel === b.id
    poly([P(X - 0.2, Y + F + 0.6), P(X + F + 0.6, Y + F + 0.6), P(X + F + 0.6, Y - 0.2), P(X - 0.2, Y - 0.2)], 'rgba(0,0,0,.17)', false)
    if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3 + Math.sin(S.t * 6); poly([P(X - 0.5, Y - 0.5), P(X + F + 0.5, Y - 0.5), P(X + F + 0.5, Y + F + 0.5), P(X - 0.5, Y + F + 0.5)], 'rgba(255,210,63,.25)'); ctx.strokeStyle = OL; ctx.lineWidth = 1.6 }
    const wall = (p, q, c) => { const y1 = Math.max(p[1], q[1]), g = ctx.createLinearGradient(0, y1 - hh - 1, 0, y1); g.addColorStop(0, sh(c, 0.18)); g.addColorStop(1, sh(c, -0.08)); poly([p, q, up(q), up(p)], g) }
    wall(A, B, b.wall); wall(B, C, sh(b.wall, -0.22))
    const wp = (p, q, u, v) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - hh * v]
    const win = (p, q, u0, v0, u1, v1) => { poly([wp(p, q, u0, v0), wp(p, q, u1, v0), wp(p, q, u1, v1), wp(p, q, u0, v1)], '#fff3b8'); ctx.beginPath(); ctx.moveTo(...wp(p, q, (u0 + u1) / 2, v0)); ctx.lineTo(...wp(p, q, (u0 + u1) / 2, v1)); ctx.stroke() }
    ;[[A, B], [B, C]].forEach(([p, q], f) => [0.14, 0.43, 0.72].forEach((u, i) => [0.22, 0.58].forEach((v) => { if (!(f === 1 && i === 1 && v < 0.5)) win(p, q, u, v, u + 0.14, v + 0.2) })))
    poly([wp(B, C, 0.4, 0), wp(B, C, 0.6, 0), wp(B, C, 0.6, 0.45), wp(B, C, 0.4, 0.45)], '#6b3f2a')
    for (let i = 0; i < 4; i++) poly([wp(B, C, 0.34 + i * 0.08, 0.45), wp(B, C, 0.42 + i * 0.08, 0.45), wp(B, C, 0.42 + i * 0.08, 0.56), wp(B, C, 0.34 + i * 0.08, 0.56)], i % 2 ? '#fff' : b.roof)
    const EA = up(P(X - o, Y + F + o)), EB = up(P(X + F + o, Y + F + o)), EC = up(P(X + F + o, Y - o)), ED = up(P(X - o, Y - o)), ap = up(P(X + F / 2, Y + F / 2), hh + rh)
    poly([EC, ED, ap], sh(b.roof, -0.3)); poly([ED, EA, ap], sh(b.roof, -0.2)); poly([EA, EB, ap], sh(b.roof, 0.12)); poly([EB, EC, ap], b.roof)
    if (hh > 8) { const [bx, by] = wp(A, B, 0.5, 0.82); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, 15, 0, 7); ctx.fill(); ctx.stroke(); ctx.font = '19px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(b.icon, bx, by + 1) }
    if (hov || sel) { const f = 'rgba(255,255,255,.18)'; poly([A, B, up(B), up(A)], f, false); poly([B, C, up(C), up(B)], f, false); poly([EA, EB, ap], f, false); poly([EB, EC, ap], f, false) }
    ctx.font = '600 13px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    const tw = ctx.measureText(b.name).width + 16, tx = ap[0], ty = ap[1] - 20
    ctx.fillStyle = sel ? '#ffd23f' : 'rgba(255,255,255,.94)'; ctx.beginPath(); ctx.roundRect(tx - tw / 2, ty - 10, tw, 20, 10); ctx.fill(); ctx.stroke()
    ctx.fillStyle = OL; ctx.fillText(b.name, tx, ty + 1)
  }

  const npcDraw = (n, x, y) => {
    piece(ctx, x, y, n.st, 0.72, S.t < n.waveUntil ? Math.sin(S.t * 14) * 0.5 + 0.5 : 0)
    if (S.t < n.until) {
      const a = Math.min(1, (n.until - S.t) * 2, (S.t - (n.until - 2.6)) * 4); ctx.globalAlpha = Math.max(0, a)
      const by = y - 52 - Math.sin(S.t * 3) * 2
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x - 13, by - 13, 26, 24, 9); ctx.fill(); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(x - 4, by + 11); ctx.lineTo(x, by + 17); ctx.lineTo(x + 4, by + 11); ctx.fillStyle = '#fff'; ctx.fill()
      ctx.font = '15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(n.e, x, by); ctx.globalAlpha = 1
    }
  }

  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1
    ctx.fillStyle = '#6aa84a'; ctx.fillRect(0, 0, W, H)
    const [cpx, cpy] = P(cam.gx, cam.gy), z = S.zoom
    ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - cpx * z), dpr * (H / 2 - cpy * z))
    ctx.lineJoin = 'round'; ctx.lineWidth = 1.6; ctx.strokeStyle = OL
    const vis = (wx, wy, m = 100) => { const x = (wx - cpx) * z + W / 2, y = (wy - cpy) * z + H / 2; return x > -m && x < W + m && y > -m && y < H + m }
    ground(vis)
    const items = []
    props.forEach((p) => { const [x, y] = P(p.x, p.y); if (vis(x, y, 140)) items.push({ d: p.x * sn + p.y * cs, f: () => ({ tree, flowers, lamp, fountain })[p.t](p) }) })
    shown().forEach((b) => items.push({ d: (b.x + 1.5) * sn + (b.y + 1.5) * cs + 0.6, f: () => building(b) }))
    npcs.forEach((n) => { const lane = 0.45, gx = n.gx - n.dy * lane, gy = n.gy + n.dx * lane, [x, y] = P(gx, gy); if (vis(x, y, 100)) items.push({ d: gx * sn + gy * cs, f: () => npcDraw(n, x, y) }) })
    items.push({ d: player.gx * sn + player.gy * cs, f: () => {
      const [x, y] = P(player.gx, player.gy), pu = 1 + Math.sin(S.t * 5) * 0.08
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, 20 * pu, 20 * pu * S.ys, 0, 0, 7); ctx.stroke()
      if (player.ring < 1) { ctx.globalAlpha = 1 - player.ring; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, y, 20 + player.ring * 60, (20 + player.ring * 60) * S.ys, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1 }
      ctx.strokeStyle = OL; ctx.lineWidth = 1.6; if (player.s > 0.02) piece(ctx, x, y, STYLES.P, 0.95 * player.s)
    } })
    items.sort((a, b) => a.d - b.d).forEach((i) => { ctx.lineWidth = 1.6; ctx.strokeStyle = OL; i.f() })
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const d = S.disperse, drawClouds = (shadow) => {
      if (d >= 1) return
      clouds.forEach((c) => {
        const dir = c.x + (c.w * c.sc) / 2 < W / 2 ? -1 : 1, ox = dir * d * W * 0.8, w = c.w * c.sc, hh = c.h * c.sc
        ctx.globalAlpha = (shadow ? 0.55 : c.k === 'cirrus' ? 0.85 : 1) * (1 - d)
        ctx.drawImage(shadow ? c.shadow : c.img, c.x + ox + (shadow ? 90 : 0), c.y - d * 40 + (shadow ? 130 : 0), w, hh)
      }); ctx.globalAlpha = 1
    }
    drawClouds(true); drawClouds(false)
    toWorldC = [cpx, cpy]
  }

  // ---- picking, drag-to-explore, keyboard ----
  let toWorldC = [0, 0], down = null, drag = false, lastT = 0
  const keys = new Set()
  const toWorld = (e) => [(e.clientX - W / 2) / S.zoom + toWorldC[0], (e.clientY - H / 2) / S.zoom + toWorldC[1]]
  const unproj = (wx, wy) => { const a = wx / K, b = wy / (K * S.ys); return [a * cs + b * sn + N / 2, -a * sn + b * cs + N / 2] }
  const hit = (e) => {
    if (S.disperse < 0.99) return null
    const [wx, wy] = toWorld(e)
    for (const n of npcs) { const [px, py] = P(n.gx, n.gy); if (Math.abs(wx - px) < 16 && wy > py - 46 && wy < py + 6) return { npc: n } }
    const list = shown().sort((a, b) => (b.x * sn + b.y * cs) - (a.x * sn + a.y * cs))
    for (const b of list) for (const lift of [0, b.h * hf() * 0.5, b.h * hf(), (b.h + b.rh * 0.6) * hf()]) {
      const [gx, gy] = unproj(wx, wy + lift)
      if (gx >= b.x - 0.3 && gx < b.x + 3.3 && gy >= b.y - 0.3 && gy < b.y + 3.3) return { b }
    }
    return null
  }
  const teleport = (b) => {
    tp?.kill()
    tp = gsap.timeline().to(player, { s: 0, duration: 0.16, ease: 'power2.in' })
      .add(() => { player.gx = b.x + 3.5; player.gy = b.y + 1.5; player.ring = 0 })
      .to(player, { s: 1, duration: 0.3, ease: 'back.out(2.5)' }).to(player, { ring: 1, duration: 0.6, ease: 'none' }, '<')
  }
  const onDown = (e) => { if (S.disperse < 0.99) return; down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY }; drag = false; cam.vx = cam.vy = 0; lastT = performance.now(); canvas.setPointerCapture(e.pointerId) }
  const onMove = (e) => {
    if (down) {
      if (!drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { drag = true; canvas.style.cursor = 'grabbing' }
      if (drag) {
        const now = performance.now(), dts = Math.max((now - lastT) / 1000, 0.008), [gx, gy] = vec(-(e.clientX - down.lx) / S.zoom, -(e.clientY - down.ly) / S.zoom)
        cam.gx += gx; cam.gy += gy; cam.vx = gx / dts; cam.vy = gy / dts; down.lx = e.clientX; down.ly = e.clientY; lastT = now
      }
      return
    }
    const r = hit(e); S.hover = r?.b?.id || null; canvas.style.cursor = r ? 'pointer' : 'grab'
  }
  const onUp = (e) => {
    const was = drag; down = null; drag = false; canvas.style.cursor = 'grab'
    if (was) return
    const r = hit(e)
    if (r?.npc) { r.npc.waveUntil = S.t + 1.8; S.sel = null; h.onNpc(r.npc.id) }
    else if (r?.b) { S.sel = r.b.id; teleport(r.b); h.onBuilding(r.b.id) }
    else { S.sel = null; h.onClear() }
  }
  const onWheel = (e) => { if (S.disperse < 0.99) return; gsap.to(S, { zoom: Math.min(1.6, Math.max(0.55, S.zoom * (e.deltaY < 0 ? 1.12 : 0.89))), duration: 0.25, overwrite: 'auto' }) }
  const kd = (e) => { if (!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) keys.add(e.key.toLowerCase()) }
  const ku = (e) => keys.delete(e.key.toLowerCase())
  canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('wheel', onWheel, { passive: true })
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('resize', resize)

  const tick = (_, ms) => {
    const dt = Math.min(ms / 1000, 0.1)
    S.t += dt; cs = Math.cos(S.theta); sn = Math.sin(S.theta)
    update(dt); draw()
  }
  gsap.ticker.add(tick)

  return {
    // intro: clouds drift over the town; entering disperses them and zooms in
    setMode(m, done) {
      const t = m === 'town'; tl?.kill()
      tl = gsap.timeline({ onComplete: done })
      tl.to(S, { disperse: t ? 1 : 0, duration: 1.6, ease: 'power2.inOut' }, 0)
        .to(S, { zoom: t ? 0.95 : 0.7, duration: 2.2, ease: 'power3.inOut' }, 0)
        .to(cam, { gx: 13, gy: 13, duration: 1.5, ease: 'power2.inOut' }, 0)
    },
    setSel(id) { S.sel = id },
    setRole(r) { S.role = r; if (S.sel && !shown().some((b) => b.id === S.sel)) S.sel = null },
    pfp: (id) => npcs.find((n) => n.id === id)?.pfp,
    destroy() {
      gsap.ticker.remove(tick); tl?.kill(); tp?.kill(); gsap.killTweensOf(S)
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('wheel', onWheel); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', resize)
    },
  }
}
export { rt, roadT, walkT, CL, XS, mulberry, makePfp, makeCloud }
