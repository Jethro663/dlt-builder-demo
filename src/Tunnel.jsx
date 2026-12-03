import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import gsap from 'gsap'

const PAL = ['#e5516b', '#f9a03f', '#3a86ff', '#2ec4b6', '#9b5de5', '#ff9f68', '#ffd166']

// ---- pixelated cliff overlook with the town far below (drawn at 180px tall, scaled up) ----
function outdoor(ctx, W, H, t) {
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h) }
  const P = (pts, c) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.fill() }
  ;['#6ec2ff', '#86cdff', '#a0d9ff', '#bce5ff', '#d6f1ff'].forEach((c, i) => R(0, i * 22, W, 23, c))
  for (let i = 0; i < 5; i++) { const x = ((i * 97 + t * (4 + i * 2)) % (W + 80)) - 40, y = 12 + i * 15; R(x, y, 26, 5, '#fff'); R(x + 4, y - 3, 14, 4, '#fff'); R(x + 2, y + 5, 22, 2, '#dbeaff') }
  const mt = [[0, 110]]; for (let i = 0; i <= W / 16; i++) mt.push([i * 16, 96 - Math.abs(Math.sin(i * 0.9)) * 22 - Math.sin(i * 0.37) * 8]); mt.push([W, 110]); P(mt, '#9db8e0')
  const hl = [[0, 112]]; for (let i = 0; i <= W / 20; i++) hl.push([i * 20, 104 - Math.sin(i * 0.7 + 1) * 6]); hl.push([W, 112]); P(hl, '#7fc27a')
  R(0, 108, W, H - 108, '#8ed15c')
  for (let i = 0; i < W / 50; i++) R(i * 50 - 10, 113 + (i % 3) * 9, 36, 6, i % 2 ? '#9be066' : '#7fc650')
  const cx = W / 2
  R(cx - 46, 134, 92, 2, '#cfc8b8'); R(cx - 1, 118, 2, 20, '#cfc8b8')
  for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) {
    if (c === 3) continue
    const bx = cx - 45 + c * 13 + (r % 2) * 3, by = 124 + r * 7, h = 5 + ((c * 7 + r * 3) % 4)
    R(bx, by - h, 8, h, PAL[(c + r * 2) % 7]); R(bx - 1, by - h - 2, 10, 2, '#6b3b3b')
    if ((c * 5 + r + Math.floor(t * 1.5)) % 4 === 0) R(bx + 3, by - h + 2, 2, 2, '#fff3b8')
  }
  for (let i = 0; i < 9; i++) { const x = cx - 52 + i * 12 + (i % 2) * 3; R(x, 138 + (i % 3), 3, 4, '#2f9e44'); R(x + 1, 142 + (i % 3), 1, 2, '#6b4423') }
  for (let i = 0; i < 3; i++) R(cx - 20 + Math.sin(t + i) * 2, 112 - ((t * 6 + i * 4) % 14), 2, 2, 'rgba(255,255,255,.7)')
  P([[0, H], [0, 116], [W * 0.1, 126], [W * 0.18, 144], [W * 0.26, H]], '#6b4f3a'); P([[0, H], [0, 126], [W * 0.08, 138], [W * 0.14, H]], '#5a402e')
  P([[W, H], [W, 116], [W * 0.9, 126], [W * 0.82, 144], [W * 0.74, H]], '#6b4f3a'); P([[W, H], [W, 126], [W * 0.92, 138], [W * 0.86, H]], '#5a402e')
  R(0, 158, W, H - 158, '#7a5a40'); R(W * 0.2, 156, W * 0.6, 4, '#5fae45'); R(W / 2 - 44, 160, 88, H - 160, '#c9a77a')
  for (let i = 0; i < 14; i++) R(W / 2 - 40 + ((i * 37) % 80), 162 + ((i * 13) % 16), 2, 1, '#a58a62')
}

function Register({ role, done, cancel }) {
  return (
    <motion.div className="rg-back" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.form className="rg" initial={{ y: 40, scale: 0.95 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40, opacity: 0 }} onSubmit={(e) => { e.preventDefault(); done() }}>
        <h2>Create your {role} account</h2>
        <p>Demo form. Nothing is saved.</p>
        <label>Full name<input placeholder="Juan Dela Cruz" /></label>
        <label>Email<input type="email" placeholder="you@school.edu" /></label>
        {role === 'teacher' && <label>School<input placeholder="Lorem Ipsum National High School" /></label>}
        <label>Password<input type="password" placeholder="••••••••" /></label>
        <div className="rg-row"><button type="button" onClick={cancel}>Cancel</button><button className="go">Register</button></div>
      </motion.form>
    </motion.div>
  )
}

export default function Tunnel({ role, x, y, onClose, go }) {
  const cv = useRef()
  const [arrived, setArrived] = useState(false)
  const [reg, setReg] = useState(false)

  useEffect(() => {
    const c = cv.current, ctx = c.getContext('2d'), tc = document.createElement('canvas'), t = tc.getContext('2d'), H = 180
    const st = { p: 0 }; let W = 0, time = 0
    const fit = () => { W = Math.round((H * innerWidth) / innerHeight); c.width = tc.width = W; c.height = tc.height = H }
    fit(); addEventListener('resize', fit)
    const arch = (cx, cy, w, h) => { t.beginPath(); t.moveTo(cx - w / 2, cy + h / 2); t.lineTo(cx - w / 2, cy - h / 2 + w / 2); t.arc(cx, cy - h / 2 + w / 2, w / 2, Math.PI, 0); t.lineTo(cx + w / 2, cy + h / 2); t.closePath() }
    const tw = gsap.timeline({ delay: 0.6 }).to(st, { p: 1, duration: 4.6, ease: 'power2.inOut' }).call(() => setArrived(true), null, 3.6)
    const frame = (_, ms) => {
      time += ms / 1000
      const p = st.p, cc = p * 5.75, k = Math.sin(p * Math.PI), sway = Math.sin(cc * 16) * 1.2 * k, bob = Math.abs(Math.sin(cc * 16)) * 1.6 * k, zoom = 1.06 + 0.1 * p
      ctx.imageSmoothingEnabled = false
      ctx.save(); ctx.translate(W / 2 + sway, H * 0.62 + bob); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H * 0.62); outdoor(ctx, W, H, time); ctx.restore()
      // tunnel: nested arches drawn near -> far, exit hole punched out last
      t.globalCompositeOperation = 'source-over'; t.fillStyle = '#14141b'; t.fillRect(0, 0, W, H)
      const base = H * 0.62, cx = W / 2 + sway, cy = H * 0.56 + bob
      for (let i = 0; i < 7; i++) {
        const z = (i + 1) * 0.8; if (z - cc < 0.22) continue
        const s = 1 / (z - cc), a = 26 + i * 9
        arch(cx, cy, base * 1.15 * s, base * 1.35 * s); t.fillStyle = `rgb(${a},${a},${a + 12})`; t.fill(); t.strokeStyle = '#5d5d70'; t.lineWidth = 1 + s; t.stroke()
      }
      const se = 1 / (6 - cc), g = t.createRadialGradient(cx, cy, 1, cx, cy, base * se * 1.3)
      g.addColorStop(0, 'rgba(255,245,200,.5)'); g.addColorStop(1, 'rgba(255,245,200,0)')
      t.globalCompositeOperation = 'source-atop'; t.fillStyle = g; t.fillRect(0, 0, W, H)
      t.globalCompositeOperation = 'destination-out'; arch(cx, cy, base * 1.15 * se, base * 1.35 * se); t.fill()
      ctx.drawImage(tc, 0, 0)
    }
    gsap.ticker.add(frame)
    return () => { tw.kill(); gsap.ticker.remove(frame); removeEventListener('resize', fit) }
  }, [])

  const spring = (d) => ({ opacity: { delay: d }, x: { delay: d }, rotate: { delay: d, duration: 4, repeat: Infinity, ease: 'easeInOut' } })
  return (
    <motion.div className="tn" initial={{ clipPath: `circle(0px at ${x}px ${y}px)` }} animate={{ clipPath: `circle(150% at ${x}px ${y}px)` }} exit={{ clipPath: `circle(0px at ${x}px ${y}px)` }} transition={{ duration: 0.8, ease: [0.7, 0, 0.2, 1] }}>
      <canvas ref={cv} className="tn-cv" />
      <button className="tn-back" onClick={onClose}>← Back</button>
      <AnimatePresence>
        {!arrived && <motion.div className="tn-say" exit={{ opacity: 0 }}>Walking in…</motion.div>}
      </AnimatePresence>
      {arrived && (
        <div className="sp">
          <motion.div className="sp-title" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>{role === 'student' ? 'Student' : 'Teacher'} entrance · where to?</motion.div>
          <motion.div className="sp-post" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ type: 'spring', stiffness: 110, damping: 13 }} />
          <motion.button className="sp-board l" initial={{ rotate: -40, opacity: 0, x: -30 }} animate={{ rotate: [-2, 1, -2], opacity: 1, x: 0 }} transition={spring(0.5)} whileHover={{ scale: 1.08 }} onClick={() => go('/welcome')}>◀ Login</motion.button>
          <motion.button className="sp-board r" initial={{ rotate: 40, opacity: 0, x: 30 }} animate={{ rotate: [2, -1, 2], opacity: 1, x: 0 }} transition={spring(0.7)} whileHover={{ scale: 1.08 }} onClick={() => setReg(true)}>Register ▶</motion.button>
        </div>
      )}
      <AnimatePresence>{reg && <Register role={role} done={() => go('/welcome')} cancel={() => setReg(false)} />}</AnimatePresence>
    </motion.div>
  )
}
