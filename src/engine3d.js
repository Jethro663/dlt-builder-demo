import * as THREE from 'three'
import gsap from 'gsap'
import { BUILDINGS, NPCS, STYLES } from './townData'
import { N, roadT, walkT, CL, XS, mulberry, makePfp, makeCloud } from './engine'

const EMOJI = ['🙂', '📖', '💡', '☕', '🎵', '✏️', '⭐', '😄']
const PSI = Math.PI / 4
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o })
const cvTex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t }
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return cvTex(c) }
const sprite = (map, sx, sy) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false })); s.scale.set(sx, sy, 1); s.renderOrder = 10; return s }

const label = (text) => {
  const f = '600 40px Fredoka, sans-serif', w = Math.ceil(document.createElement('canvas').getContext('2d').measureText(text).width * 0 + text.length * 22) + 40
  return sprite(canvasTex(w, 64, (x) => {
    x.font = f; x.beginPath(); x.roundRect(2, 2, w - 4, 60, 30); x.fillStyle = 'rgba(255,255,255,.95)'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#3b2a4a'; x.stroke()
    x.fillStyle = '#3b2a4a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, 34)
  }), (w / 64) * 0.5, 0.5)
}
const emojiTex = (e, bubble) => canvasTex(96, 96, (x) => {
  if (bubble) { x.beginPath(); x.roundRect(6, 6, 84, 70, 24); x.moveTo(40, 74); x.lineTo(48, 90); x.lineTo(56, 74); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#3b2a4a'; x.stroke() }
  else { x.beginPath(); x.arc(48, 48, 44, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#3b2a4a'; x.stroke() }
  x.font = '48px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 48, bubble ? 42 : 52)
})

const groundTex = () => {
  const T = 64, r = mulberry(11)
  return canvasTex(N * T, N * T, (x) => {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const road = roadT(i, j), walk = !road && walkT(i, j)
      x.fillStyle = road ? '#8b91a1' : walk ? '#ebe3cf' : ['#92d95c', '#88d054', '#9be066'][(r() * 3) | 0]; x.fillRect(i * T, j * T, T, T)
      if (walk) { x.strokeStyle = '#d6cbb0'; x.lineWidth = 2; x.strokeRect(i * T, j * T, T, T) }
    }
    x.strokeStyle = '#ffd34d'; x.lineWidth = 5; x.setLineDash([32, 28])
    CL.forEach((c) => [[0, 4], [6, 11], [13, 18], [20, N]].forEach(([a, b]) => { x.beginPath(); x.moveTo(a * T, c * T); x.lineTo(b * T, c * T); x.moveTo(c * T, a * T); x.lineTo(c * T, b * T); x.stroke() }))
  })
}

// 3D chess-piece villager built from lathe-like primitives
function makePiece(st) {
  const g = new THREE.Group()
  const add = (geo, c, x, y, z = 0) => { const m = new THREE.Mesh(geo, lam(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m }
  add(new THREE.CylinderGeometry(0.34, 0.38, 0.12, 20), st.base, 0, 0.06)
  if (st.cone) st.stripes.forEach((c, i) => add(new THREE.CylinderGeometry(0.36 - (0.22 * (i + 1)) / 3, 0.36 - (0.22 * i) / 3, 0.25, 20), c, 0, 0.245 + 0.25 * i))
  else { add(new THREE.CylinderGeometry(0.27, 0.27, 0.75, 20), st.coat, 0, 0.495); add(new THREE.BoxGeometry(0.16, 0.5, 0.05), st.accent, 0, 0.55, 0.265); add(new THREE.BoxGeometry(0.16, 0.14, 0.055), st.tri, 0, 0.82, 0.265) }
  add(new THREE.SphereGeometry(0.2, 20, 14), st.skin, 0, 1.05)
  add(new THREE.SphereGeometry(0.215, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), st.cap, 0, 1.08)
  if (st.hat2) add(new THREE.CylinderGeometry(0.13, 0.13, 0.16, 16), st.cap, 0, 1.33)
  add(new THREE.BoxGeometry(0.3, 0.07, 0.06), st.specs ? '#333' : '#111', 0, 1.03, 0.18)
  add(new THREE.BoxGeometry(0.12, 0.28, 0.2), st.held === 'clip' ? '#f6f6f6' : '#8b5a2b', 0.34, 0.6)
  g.userData.arm = add(new THREE.CylinderGeometry(0.045, 0.045, 0.32, 8), st.stripes ? st.stripes[0] : st.coat, -0.36, 0.7)
  g.userData.arm.visible = false
  return g
}

export function createEngine3D(canvas, h, initial) {
  const intro = initial !== 'town'
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#bfe6ff')
  const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 300)
  let W = 0, H = 0, tl = null, tp = null, lastSat = -1, down = null, drag = false, lastT = 0
  const S = { d: intro ? 42 : 22, phi: intro ? 0.03 : 0.95, disperse: intro ? 0 : 1, sat: intro ? 1 : 0, t: 0, hover: null, sel: null, role: 'teacher' }
  const tgt = { x: 13, z: 13, vx: 0, vz: 0 }, keys = new Set()
  const resize = () => { W = innerWidth; H = innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix() }
  resize()

  // ---- light and ground ----
  scene.add(new THREE.HemisphereLight('#ffffff', '#7fae5a', 1.25))
  const sun = new THREE.DirectionalLight('#fff4dd', 1.9)
  sun.position.set(38, 38, 28); sun.target.position.set(13, 0, 13); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 120 })
  scene.add(sun, sun.target)
  const far = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), lam('#5f9a42')); far.rotation.x = -Math.PI / 2; far.position.set(13, -0.02, 13); scene.add(far)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(N, N), new THREE.MeshLambertMaterial({ map: groundTex() }))
  ground.rotation.x = -Math.PI / 2; ground.position.set(N / 2, 0, N / 2); ground.receiveShadow = true; scene.add(ground)

  // ---- buildings ----
  const bGroups = BUILDINGS.map((b) => {
    const g = new THREE.Group(), Hh = b.h / 32, RH = b.rh / 32, wall = lam(b.wall), roof = lam(b.roof)
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m }
    add(new THREE.BoxGeometry(3, Hh, 3), wall, 0, Hh / 2, 0)
    const rf = add(new THREE.ConeGeometry(2.55, RH, 4), roof, 0, Hh + RH / 2, 0); rf.rotation.y = Math.PI / 4
    const win = new THREE.MeshBasicMaterial({ color: '#fff3b8' })
    ;[-0.95, 0, 0.95].forEach((u) => [0.38, 0.72].forEach((v) => { add(new THREE.BoxGeometry(0.05, 0.4, 0.4), win, 1.5, Hh * v, u); add(new THREE.BoxGeometry(0.4, 0.4, 0.05), win, u, Hh * v, 1.5) }))
    add(new THREE.BoxGeometry(0.08, 0.95, 0.7), lam('#6b3f2a'), 1.5, 0.475, 0)
    add(new THREE.BoxGeometry(0.5, 0.1, 1.0), roof, 1.7, 1.02, 0)
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ map: emojiTex(b.icon, false), transparent: true })); badge.position.set(0, Hh * 0.55, 1.53); g.add(badge)
    const lb = label(b.name); lb.position.y = Hh + RH + 0.7; g.add(lb)
    g.position.set(b.x + 1.5, 0, b.y + 1.5); g.userData = { kind: 'b', id: b.id, mats: [wall, roof], on: false }
    scene.add(g); return g
  })

  // ---- props: trees, flowers, lamps, fountain ----
  const rnd = mulberry(5), near = new Set()
  BUILDINGS.forEach((b) => { for (let i = -1; i <= 3; i++) for (let j = -1; j <= 3; j++) near.add(`${b.x + i},${b.y + j}`) })
  const trunkG = new THREE.CylinderGeometry(0.08, 0.1, 0.5, 8), cG = new THREE.IcosahedronGeometry(0.45, 1), trunkM = lam('#8a5a34')
  const cM = ['#3fae4b', '#52b947', '#2f9e5a'].map((c) => lam(c, { flatShading: true })), fG = new THREE.SphereGeometry(0.07, 8, 6), fM = ['#ff7eb6', '#ffd166', '#ffffff', '#c77dff', '#ff9f68'].map((c) => lam(c))
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (roadT(x, y) || walkT(x, y) || near.has(`${x},${y}`)) continue
    const r = rnd(), park = x >= 13 && x <= 17 && y >= 20 && y <= 24, px = x + 0.5 + (rnd() - 0.5) * 0.5, pz = y + 0.5 + (rnd() - 0.5) * 0.5, s = 0.8 + rnd() * 0.5, k = (rnd() * 5) | 0
    if (park && x >= 14 && x <= 16 && y >= 21 && y <= 23) continue
    if (r < (park ? 0.3 : 0.15)) {
      const g = new THREE.Group(), t = new THREE.Mesh(trunkG, trunkM), c = new THREE.Mesh(cG, cM[k % 3]); t.position.y = 0.25; c.position.y = 0.8; c.scale.y = 1.15; t.castShadow = c.castShadow = true
      g.add(t, c); g.scale.setScalar(s * 1.2); g.position.set(px, 0, pz); scene.add(g)
    } else if (r < 0.22) for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(fG, fM[(i + k) % 5]); f.position.set(px + Math.cos(i * 1.26) * 0.25, 0.08, pz + Math.sin(i * 1.26) * 0.25); scene.add(f) }
  }
  const lampM = lam('#4a4358'), bulbM = new THREE.MeshBasicMaterial({ color: '#fff2b0' }), poleG = new THREE.CylinderGeometry(0.04, 0.05, 1.3, 8), bulbG = new THREE.SphereGeometry(0.12, 10, 8)
  const lamp = (x, z) => { const p = new THREE.Mesh(poleG, lampM), b = new THREE.Mesh(bulbG, bulbM); p.position.set(x, 0.65, z); b.position.set(x, 1.35, z); p.castShadow = true; scene.add(p, b) }
  for (const c of CL) for (let v = 2; v < N - 1; v += 5) { lamp(c + 2.5, v + 0.5); lamp(v + 0.5, c + 2.5) }
  const fountain = new THREE.Group(); fountain.position.set(15.5, 0, 22.5)
  const fb = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.3, 0.35, 28), lam('#e7e1d0')), fw = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.1, 28), lam('#6ec6ff')), fc = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 12), lam('#e7e1d0'))
  fb.position.y = 0.17; fw.position.y = 0.32; fc.position.y = 0.6; fb.castShadow = true; fountain.add(fb, fw, fc)
  const drops = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), new THREE.MeshBasicMaterial({ color: '#fff' })); fountain.add(m); return m })
  scene.add(fountain)

  // ---- villagers ----
  const nodes = []
  XS.forEach((x) => XS.forEach((y) => { if (CL.includes(x) || CL.includes(y)) nodes.push([x, y]) }))
  const nbrs = ([x, y]) => nodes.filter(([a, b]) => (a === x && CL.includes(x) && Math.abs(XS.indexOf(b) - XS.indexOf(y)) === 1) || (b === y && CL.includes(y) && Math.abs(XS.indexOf(a) - XS.indexOf(x)) === 1))
  const bubTex = EMOJI.map((e) => emojiTex(e, true))
  const npcs = NPCS.map((n) => {
    const st = { ...STYLES[n.s], ...n.over }, cur = nodes[(Math.random() * nodes.length) | 0], g = new THREE.Group(), body = makePiece(st), bub = sprite(bubTex[0], 0.8, 0.8)
    body.scale.setScalar(0.95); bub.position.y = 1.9; bub.material.opacity = 0; g.add(body, bub); g.userData = { kind: 'n', id: n.id }; scene.add(g)
    return { ...n, g, body, bub, pfp: makePfp(st), cur, prev: cur, tgt: nbrs(cur)[0], gx: cur[0], gy: cur[1], spd: 0.9 + Math.random() * 0.6, waveUntil: 0, next: Math.random() * 6, until: 0, dx: 0, dy: 1 }
  })

  // ---- player piece + teleport ring ----
  const pl = new THREE.Group(), me = makePiece(STYLES.P), ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 8, 40), new THREE.MeshBasicMaterial({ color: '#ffd23f' }))
  const pop = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.03, 8, 40), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true }))
  ring.rotation.x = pop.rotation.x = Math.PI / 2; ring.position.y = pop.position.y = 0.03; me.scale.setScalar(1.15); pl.add(me, ring, pop); pl.position.set(12, 0, 12); scene.add(pl)
  const player = { s: 1, ring: 1 }
  const sel = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.4, 4), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.85, side: THREE.DoubleSide }))
  sel.rotation.set(-Math.PI / 2, 0, Math.PI / 4); sel.position.y = 0.05; sel.visible = false; scene.add(sel)

  // ---- clouds above the town, with shadows on the ground ----
  const KINDS = ['cumulus', 'clump', 'stratus', 'cumulus', 'cirrus', 'stratus', 'cirrus', 'cumulus']
  const mkCloud = (k, left) => {
    const c = makeCloud(k), w = (c.w / 50) * (0.8 + Math.random() * 0.9), hh = (c.h / c.w) * w
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ map: cvTex(c.img), transparent: true, depthWrite: false }))
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ map: cvTex(c.shadow), transparent: true, depthWrite: false }))
    m.rotation.x = s.rotation.x = -Math.PI / 2; m.renderOrder = 5; scene.add(m, s)
    return { k, m, s, y: 13 + Math.random() * 4, sp: 0.5 + Math.random() * 0.9, x: left ? -w - 8 : Math.random() * (N + 20) - 10, z: Math.random() * (N + 10) - 5 }
  }
  let clouds = KINDS.map((k) => mkCloud(k))
  const killCloud = (c) => { scene.remove(c.m, c.s); c.m.material.map.dispose(); c.s.material.map.dispose(); c.m.geometry.dispose(); c.s.geometry.dispose() }

  // ---- update ----
  const right = () => [Math.cos(PSI), -Math.sin(PSI)], fwd = () => [-Math.sin(PSI), -Math.cos(PSI)]
  const update = (dt) => {
    clouds = clouds.map((c) => { c.x += c.sp * dt; if (c.x > N + 14) { killCloud(c); return mkCloud(KINDS[(Math.random() * KINDS.length) | 0], true) } return c })
    const d = S.disperse
    clouds.forEach((c) => {
      const ox = (c.x < N / 2 ? -1 : 1) * d * 34
      c.m.position.set(c.x + ox, c.y, c.z); c.s.position.set(c.x + ox + 3.5, 0.06, c.z + 2.5)
      c.m.material.opacity = (c.k === 'cirrus' ? 0.85 : 1) * (1 - d); c.s.material.opacity = 0.5 * (1 - d); c.m.visible = c.s.visible = d < 1
    })
    npcs.forEach((n) => {
      const [tx, ty] = n.tgt, dx = tx - n.gx, dy = ty - n.gy, dd = Math.hypot(dx, dy), st = n.spd * dt
      if (dd <= st) { n.gx = tx; n.gy = ty; const o = nbrs(n.tgt).filter((q) => q !== n.cur), pick = o.length ? o : nbrs(n.tgt); n.prev = n.cur; n.cur = n.tgt; n.tgt = pick[(Math.random() * pick.length) | 0] }
      else { n.gx += (dx / dd) * st; n.gy += (dy / dd) * st; n.dx = dx / dd; n.dy = dy / dd }
      n.g.position.set(n.gx - n.dy * 0.45, 0, n.gy + n.dx * 0.45); n.body.rotation.y = Math.atan2(n.dx, n.dy)
      const arm = n.body.userData.arm, w = S.t < n.waveUntil; arm.visible = w; if (w) arm.rotation.z = -0.7 + Math.sin(S.t * 14) * 0.4
      n.body.position.y = Math.abs(Math.sin(S.t * 8 + n.spd * 5)) * 0.04
      if (S.t > n.next) { n.bub.material.map = bubTex[(Math.random() * EMOJI.length) | 0]; n.until = S.t + 2.6; n.next = S.t + 5 + Math.random() * 8 }
      n.bub.material.opacity = S.t < n.until ? Math.max(0, Math.min(1, (n.until - S.t) * 2, (S.t - (n.until - 2.6)) * 4)) : 0
    })
    drops.forEach((m, i) => { const ph = (S.t * 1.1 + i / 12) % 1, a = i * 0.52; m.position.set(Math.cos(a) * ph * 0.8, 0.8 + (1 - (2 * ph - 1) ** 2) * 0.7 - ph * 0.3, Math.sin(a) * ph * 0.8) })
    if (S.disperse > 0.99) {
      const ax = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0), ay = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0)
      if (ax || ay) { const [rx, rz] = right(), [fx, fz] = fwd(), k = 14 * dt * (S.d / 22); tgt.x += rx * ax * k - fx * ay * k; tgt.z += rz * ax * k - fz * ay * k }
      if (!(down && drag)) { tgt.x += tgt.vx * dt; tgt.z += tgt.vz * dt; const f = Math.exp(-dt * 5); tgt.vx *= f; tgt.vz *= f }
      tgt.x = Math.min(N - 3, Math.max(3, tgt.x)); tgt.z = Math.min(N - 3, Math.max(3, tgt.z))
    }
  }

  const tick = (_, ms) => {
    const dt = Math.min(ms / 1000, 0.1); S.t += dt; update(dt)
    const sp = Math.sin(S.phi); camera.position.set(tgt.x + S.d * sp * Math.sin(PSI), S.d * Math.cos(S.phi), tgt.z + S.d * sp * Math.cos(PSI)); camera.lookAt(tgt.x, 0, tgt.z)
    bGroups.forEach((g) => { const on = S.hover === g.userData.id || S.sel === g.userData.id; if (on !== g.userData.on) { g.userData.on = on; g.userData.mats.forEach((m) => m.emissive.setHex(on ? 0x3a3a3a : 0)) } })
    const sb = bGroups.find((g) => g.userData.id === S.sel); sel.visible = !!sb && sb.visible
    if (sb) { sel.position.x = sb.position.x; sel.position.z = sb.position.z; sel.scale.setScalar(1 + Math.sin(S.t * 6) * 0.03) }
    me.scale.setScalar(1.15 * Math.max(player.s, 0.001)); ring.scale.setScalar(Math.max(player.s, 0.001))
    pop.visible = player.ring < 1; pop.scale.setScalar(1 + player.ring * 3); pop.material.opacity = 1 - player.ring
    if (Math.abs(S.sat - lastSat) > 0.005) { lastSat = S.sat; canvas.style.filter = S.sat > 0.01 ? `grayscale(${0.8 * S.sat}) sepia(${0.5 * S.sat}) hue-rotate(${70 * S.sat}deg) brightness(${1 - 0.1 * S.sat})` : '' }
    renderer.render(scene, camera)
  }

  // ---- picking, drag-to-pan, zoom ----
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2()
  const pick = (e) => {
    if (S.disperse < 0.99) return null
    mouse.set((e.clientX / W) * 2 - 1, -(e.clientY / H) * 2 + 1); ray.setFromCamera(mouse, camera)
    const hit = ray.intersectObjects([...bGroups.filter((g) => g.visible), ...npcs.map((n) => n.g)], true)[0]
    let o = hit?.object; while (o && !o.userData.kind) o = o.parent
    return o?.userData.kind ? o.userData : null
  }
  const teleport = (b) => {
    tp?.kill()
    tp = gsap.timeline().to(player, { s: 0, duration: 0.16, ease: 'power2.in' }).add(() => { pl.position.set(b.x + 3.5, 0, b.y + 1.5); player.ring = 0 })
      .to(player, { s: 1, duration: 0.3, ease: 'back.out(2.5)' }).to(player, { ring: 1, duration: 0.6, ease: 'none' }, '<')
  }
  const onDown = (e) => { if (S.disperse < 0.99) return; down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY }; drag = false; tgt.vx = tgt.vz = 0; lastT = performance.now(); canvas.setPointerCapture(e.pointerId) }
  const onMove = (e) => {
    if (down) {
      if (!drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { drag = true; canvas.style.cursor = 'grabbing' }
      if (drag) {
        const now = performance.now(), dts = Math.max((now - lastT) / 1000, 0.008), k = (2 * S.d * Math.tan(0.305)) / H, [rx, rz] = right(), [fx, fz] = fwd()
        const dx = (e.clientX - down.lx) * k, dy = ((e.clientY - down.ly) * k) / Math.max(0.35, Math.cos(S.phi))
        const mx = -rx * dx + fx * dy, mz = -rz * dx + fz * dy
        tgt.x += mx; tgt.z += mz; tgt.vx = mx / dts; tgt.vz = mz / dts; down.lx = e.clientX; down.ly = e.clientY; lastT = now
      }
      return
    }
    const r = pick(e); S.hover = r?.kind === 'b' ? r.id : null; canvas.style.cursor = r ? 'pointer' : 'grab'
  }
  const onUp = (e) => {
    const was = drag; down = null; drag = false; canvas.style.cursor = 'grab'
    if (was) return
    const r = pick(e)
    if (r?.kind === 'n') { npcs.find((n) => n.id === r.id).waveUntil = S.t + 1.8; S.sel = null; h.onNpc(r.id) }
    else if (r?.kind === 'b') { S.sel = r.id; teleport(BUILDINGS.find((b) => b.id === r.id)); h.onBuilding(r.id) }
    else { S.sel = null; h.onClear() }
  }
  const onWheel = (e) => { if (S.disperse < 0.99) return; gsap.to(S, { d: Math.min(34, Math.max(9, S.d * (e.deltaY < 0 ? 0.9 : 1.1))), duration: 0.25, overwrite: 'auto' }) }
  const kd = (e) => { if (!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) keys.add(e.key.toLowerCase()) }, ku = (e) => keys.delete(e.key.toLowerCase())
  canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('wheel', onWheel, { passive: true })
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('resize', resize)
  gsap.ticker.add(tick)

  return {
    // intro: top-down satellite view; town: tilted 3D game camera
    setMode(m, done) {
      const t = m === 'town'; tl?.kill(); tl = gsap.timeline({ onComplete: done })
      tl.to(S, { disperse: t ? 1 : 0, sat: t ? 0 : 1, duration: 1.8, ease: 'power2.inOut' }, 0)
        .to(S, { d: t ? 22 : 42, duration: 2.6, ease: 'power3.inOut' }, 0)
        .to(S, { phi: t ? 0.95 : 0.03, duration: 2.2, ease: 'power2.inOut' }, 0.5)
        .to(tgt, { x: 13, z: 13, duration: 1.5, ease: 'power2.inOut' }, 0)
    },
    setSel(id) { S.sel = id },
    setRole(r) { S.role = r; bGroups.forEach((g, i) => { g.visible = !BUILDINGS[i].salesOnly || r === 'sales' }); if (S.sel && !bGroups.find((g) => g.userData.id === S.sel)?.visible) S.sel = null },
    pfp: (id) => npcs.find((n) => n.id === id)?.pfp,
    destroy() {
      gsap.ticker.remove(tick); tl?.kill(); tp?.kill(); gsap.killTweensOf(S)
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('wheel', onWheel)
      removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', resize)
      renderer.dispose(); renderer.forceContextLoss()
    },
  }
}
