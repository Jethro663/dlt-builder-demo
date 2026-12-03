import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { BUILDINGS } from './townData'

const THEME = {
  textbook: { f: 'Fredoka', bg: '#fff4e0', ink: '#5a2a1a', ac: '#d1495b', paper: '#fff' },
  sem: { f: 'Fredoka', bg: '#e8f6fd', ink: '#12385a', ac: '#2a6f97', paper: '#fff' },
  genyo: { f: 'Fredoka', bg: '#f3edff', ink: '#35235c', ac: '#6a4c93', paper: '#fff' },
  checkbox: { f: 'Fredoka', bg: '#e9f9ef', ink: '#143d2a', ac: '#2d6a4f', paper: '#fff' },
  training: { f: 'Fredoka', bg: '#fff0e3', ink: '#5a2410', ac: '#b5441b', paper: '#fff' },
  mind: { f: 'Fredoka', bg: '#ffeef3', ink: '#5c1030', ac: '#c9184a', paper: '#fff' },
  sales: { f: 'Fredoka', bg: '#fff7da', ink: '#47311f', ac: '#7f5539', paper: '#fff' },
}
const SYS = ['2025–2026', '2024–2025', '2023–2024']
const GRADES = ['Kinder', ...Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`)]
const SUBJECTS = ['English', 'Filipino', 'Math', 'Science', 'Araling Panlipunan']

// Mock content. Swap for API data later; the filters already match the real hierarchy.
const build = (id, sy, g, s) => ({
  textbook: ['Worksheet pack', 'Teacher’s guide supplement', 'Flashcard set', 'Practice test booklet'].map((t) => ({ t: `${s}: ${t}`, d: `${g} · SY ${sy}`, g: 'Print' })),
  sem: ['August', 'October', 'December', 'February'].map((m) => ({ t: `SEM ${s}: ${m} issue`, d: `${g} · SY ${sy}`, g: 'Issue' })),
  genyo: ['Getting started', 'Key ideas', 'Guided practice'].map((t) => ({ t: `${s}: ${t}`, d: `${g} sample tutorial`, g: 'Tutorial' })),
  checkbox: ['Quick check', 'Mixed practice', 'Challenge round'].map((t) => ({ t: `${s}: ${t}`, d: `${g} · assigned automatically`, g: 'Activity' })),
}[id])
const STATIC = {
  training: [{ t: 'Teaching with Diwa: first steps', d: 'Recorded webinar · 58 min', g: 'Webinar' }, { t: 'Using Checkbox in class', d: 'Recorded webinar · 45 min', g: 'Webinar' }, { t: 'Building games with Diwa Game Builder', d: 'Recorded webinar · 62 min', g: 'Webinar' }, { t: 'Q&A with the Diwa team', d: 'Recorded webinar · 40 min', g: 'Webinar' }],
  mind: [{ t: 'Number Riddles', d: 'Logic puzzles', g: 'Play' }, { t: 'Word Ladder', d: 'Vocabulary challenge', g: 'Play' }, { t: 'Pattern Match', d: 'Spot the rule', g: 'Play' }, { t: 'Memory Grid', d: 'Train short-term memory', g: 'Play' }],
  sales: [{ t: 'Diwa platform overview', d: 'Presentation deck', g: 'Deck' }, { t: 'Checkbox for schools', d: 'Presentation deck', g: 'Deck' }, { t: 'Genyo and Game Builder', d: 'Presentation deck', g: 'Deck' }, { t: 'Print and SEM bundle', d: 'Presentation deck', g: 'Deck' }],
}
const FILTERS = { textbook: ['sy', 'g', 's'], sem: ['sy', 'g', 's'], genyo: ['g', 's'], checkbox: ['g', 's'] }

export default function Visit({ id, back }) {
  const b = BUILDINGS.find((x) => x.id === id), t = THEME[id]
  const [f, setF] = useState({ sy: SYS[0], g: GRADES[3], s: SUBJECTS[2] })
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && back()
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [back])
  if (!b) return null
  const opts = { sy: ['School year', SYS], g: ['Grade level', GRADES], s: ['Subject', SUBJECTS] }
  const items = STATIC[id] || build(id, f.sy, f.g, f.s)
  const o = 'circle(0% at 85% 50%)', i = 'circle(150% at 85% 50%)'
  return (
    <motion.div className={`visit v-${id}`} style={{ '--bg': t.bg, '--ink': t.ink, '--ac': t.ac, '--paper': t.paper, '--f': t.f }} initial={{ clipPath: o }} animate={{ clipPath: i }} exit={{ clipPath: o }} transition={{ duration: 0.7, ease: [0.7, 0, 0.2, 1] }}>
      <button className="vback" onClick={back}>← Back to town</button>
      <header className="vhead">
        <motion.div className="vicon" animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 3 }}>{b.icon}</motion.div>
        <h1>{b.name}</h1>
        <p>{b.does}</p>
      </header>
      {FILTERS[id] && (
        <div className="vfilters">
          {FILTERS[id].map((k) => (
            <label key={k}>{opts[k][0]}<select value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}>{opts[k][1].map((v) => <option key={v}>{v}</option>)}</select></label>
          ))}
        </div>
      )}
      {id === 'genyo' && (
        <motion.div className="vcard vfeat" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }}>
          <span className="vtag">Featured Diwa Game Builder game</span>
          <h3>Fraction Frenzy</h3><p>A quick arcade game that turns fractions into a race. Made with Diwa Game Builder.</p>
          <button className="vplay">Play now</button>
        </motion.div>
      )}
      <h2 className="vsec">{FILTERS[id] ? `${f.g}${f.s ? ` · ${f.s}` : ''}` : 'Available now'}</h2>
      <div className="vgrid">
        {items.map((it, n) => (
          <motion.article key={it.t} className="vcard" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 + n * 0.08 }}>
            <span className="vtag">{it.g}</span><h3>{it.t}</h3><p>{it.d}</p>
          </motion.article>
        ))}
      </div>
    </motion.div>
  )
}
