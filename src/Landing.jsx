import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import Tunnel from './Tunnel'
import './landing.css'

const TUNNELS = [{ id: 'student', name: 'Student', c: '#3a86ff' }, { id: 'teacher', name: 'Teacher', c: '#2ec4b6' }, { id: 'sales', name: 'Sales', c: '#f9a03f' }]
const L1 = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.'
const L2 = 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.'

export default function Landing({ go }) {
  const [pick, setPick] = useState(null)
  const [sent, setSent] = useState(false)
  const open = (id, e) => {
    if (id === 'sales') return go('/example')
    const r = e.currentTarget.getBoundingClientRect()
    setPick({ role: id, x: r.left + r.width / 2, y: r.top + r.height / 2 })
  }
  return (
    <div className="lp">
      <section className="lp-hero">
        <div className="lp-sun" />
        <div className="lp-rock" />
        <motion.div className="lp-sign" animate={{ y: [0, -8, 0], rotate: [-1, 1, -1] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
          <small>Welcome to</small><h1>Neo Diwa<br />Learning Town</h1>
        </motion.div>
        <div className="lp-tunnels">
          {TUNNELS.map((t) => (
            <motion.button key={t.id} className="lp-tun" style={{ '--c': t.c }} whileTap={{ scale: 0.97 }} onClick={(e) => open(t.id, e)} aria-label={`Enter the ${t.name} tunnel`}>
              <span className="lp-plaque">{t.name}</span><i className="lp-mouth" />
            </motion.button>
          ))}
        </div>
        <p className="lp-hint">Choose your tunnel</p>
        <div className="lp-scroll">Scroll ↓</div>
      </section>

      <main className="lp-main">
        <section><h2>About Neo Diwa Learning Town</h2><p>{L1}</p><p>{L2}</p></section>
        <section className="lp-cards">
          {[['📚', 'Lorem ipsum'], ['🧪', 'Dolor sit amet'], ['🎮', 'Consectetur']].map(([i, t]) => <article key={t}><div>{i}</div><h3>{t}</h3><p>{L1}</p></article>)}
        </section>
        <section className="lp-stats">{[['10K+', 'Lorem'], ['500+', 'Ipsum'], ['12', 'Dolor'], ['24/7', 'Amet']].map(([n, l]) => <div key={l}><b>{n}</b><span>{l}</span></div>)}</section>
        <section className="lp-cols">
          {['For students', 'For teachers', 'For sales'].map((t) => <div key={t}><h3>{t}</h3><p>{L2}</p></div>)}
        </section>
      </main>

      <footer className="lp-foot">
        <div><h3>Neo Diwa Learning Town</h3><p>{L1}</p><p>{L2}</p></div>
        <div><h3>Lorem</h3><p>Ipsum dolor<br />Sit amet<br />Consectetur<br />Adipiscing elit</p></div>
        <form onSubmit={(e) => { e.preventDefault(); setSent(true) }}>
          <h3>Contact us</h3>
          <input placeholder="Name" required /><input type="email" placeholder="Email" required /><textarea placeholder="Message" rows={3} />
          <button>{sent ? 'Message sent (simulation)' : 'Send message'}</button>
        </form>
      </footer>

      <AnimatePresence>{pick && <Tunnel key="t" {...pick} go={go} onClose={() => setPick(null)} />}</AnimatePresence>
    </div>
  )
}
