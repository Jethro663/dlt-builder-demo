import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import Scene from './Scene'
import { Preview } from './Box'
import { PRESETS, COLORS, MAX_H, MIN_H } from './data'

const KEY = 'brick-town'
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const presetOf = (type) => PRESETS.find((p) => p.type === type) || PRESETS[0]

function Stepper({ label, value, onChange }) {
  return (
    <div className="stepper">
      <span>{label}</span>
      <button onClick={() => onChange(value - 1)} aria-label={`Fewer ${label}`}>−</button>
      <b>{value}</b>
      <button onClick={() => onChange(value + 1)} aria-label={`More ${label}`}>+</button>
    </div>
  )
}

function InfoBar({ sel, block, update, remove, close }) {
  const p = block && presetOf(block.type)
  return (
    <div className="bar-wrap">
      <motion.div
        className="bar"
        initial={{ y: 160, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 160, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      >
        <div className="avatar">{block ? <Preview color={block.color} h={block.h} size={88} /> : <span>⬜</span>}</div>
        {block ? (
          <>
            <div className="info">
              <input className="name" value={block.name} maxLength={22} onChange={(e) => update(block.id, { name: e.target.value })} />
              <div className="sub">{p.icon} {p.label} · Tile {sel.x + 1}, {sel.y + 1} · 1×1</div>
              <div className="meter-row">
                <span>Height</span>
                <div className="meter"><motion.div animate={{ width: `${(block.h / MAX_H) * 100}%` }} /></div>
                <b>{block.h}×</b>
              </div>
              <input className="note" placeholder="Add a note about this building…" value={block.note} onChange={(e) => update(block.id, { note: e.target.value })} />
            </div>
            <div className="controls">
              <div className="swatches">
                {COLORS.map((c) => (
                  <button key={c} className={c === block.color ? 'on' : ''} style={{ background: c }} onClick={() => update(block.id, { color: c })} aria-label={`Color ${c}`} />
                ))}
              </div>
              <label className="hrow">
                Height
                <input type="range" min={MIN_H} max={MAX_H} step={0.5} value={block.h} onChange={(e) => update(block.id, { h: +e.target.value })} />
              </label>
              <button className="danger" onClick={() => remove(block.id)}>Delete block</button>
            </div>
          </>
        ) : (
          <div className="info">
            <div className="name static">Empty tile</div>
            <div className="sub">Tile {sel.x + 1}, {sel.y + 1} · Drag a block from the right to build here.</div>
          </div>
        )}
        <button className="close" onClick={close} aria-label="Close">✕</button>
      </motion.div>
    </div>
  )
}

export default function Builder() {
  const saved = useRef(load()).current
  const [cols, setCols] = useState(saved?.cols ?? 8)
  const [rows, setRows] = useState(saved?.rows ?? 8)
  const [blocks, setBlocks] = useState(saved?.blocks ?? [])
  const [sel, setSel] = useState(null)
  const [locked, setLocked] = useState(false)
  const [drag, setDrag] = useState(null) // { preset, px, py, hover }
  const dragRef = useRef(null)
  const blocksRef = useRef(blocks)
  blocksRef.current = blocks

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify({ cols, rows, blocks })) }, [cols, rows, blocks])

  // ---- CRUD ----
  const place = (p, x, y) => {
    setBlocks((bs) =>
      bs.some((b) => b.x === x && b.y === y)
        ? bs
        : [...bs, { id: crypto.randomUUID(), x, y, type: p.type, name: p.label, color: p.color, h: p.h, note: '' }],
    )
    setSel({ x, y })
  }
  const update = (id, patch) => setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, ...patch } : b)))
  const remove = (id) => setBlocks((bs) => bs.filter((b) => b.id !== id))
  const resize = (c, r) => {
    c = clamp(c, 1, 16); r = clamp(r, 1, 16)
    setCols(c); setRows(r)
    setBlocks((bs) => bs.filter((b) => b.x < c && b.y < r))
    setSel((s) => (s && s.x < c && s.y < r ? s : null))
  }

  const block = sel && blocks.find((b) => b.x === sel.x && b.y === sel.y)

  // ---- Drag from palette → snap to the tile under the pointer ----
  const startDrag = (e, preset) => {
    e.preventDefault()
    dragRef.current = { preset, px: e.clientX, py: e.clientY, hover: null }
    setDrag(dragRef.current)
  }
  const dragging = !!drag
  useEffect(() => {
    if (!dragging) return
    const move = (e) => {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-tile]')
      let hover = null
      if (el) {
        const x = +el.dataset.x
        const y = +el.dataset.y
        hover = { x, y, ok: !blocksRef.current.some((b) => b.x === x && b.y === y) }
      }
      dragRef.current = { ...dragRef.current, px: e.clientX, py: e.clientY, hover }
      setDrag(dragRef.current)
    }
    const end = () => {
      const d = dragRef.current
      if (d?.hover?.ok) place(d.preset, d.hover.x, d.hover.y)
      dragRef.current = null
      setDrag(null)
    }
    const key = (e) => { if (e.key === 'Escape') { dragRef.current = null; setDrag(null) } }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('keydown', key)
    }
  }, [dragging])

  // ---- Keyboard: Delete removes, Esc deselects, L locks the view ----
  useEffect(() => {
    const onKey = (e) => {
      if (/INPUT|TEXTAREA/.test(e.target.tagName)) return
      if (e.key === 'Escape') setSel(null)
      if (e.key.toLowerCase() === 'l') setLocked((v) => !v)
      if ((e.key === 'Delete' || e.key === 'Backspace') && block) remove(block.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [block])

  return (
    <div className={`app${drag ? ' dragging' : ''}`}>
      <div className="main">
        <Scene
          cols={cols}
          rows={rows}
          blocks={blocks}
          sel={sel}
          onSelect={setSel}
          hover={drag?.hover}
          ghost={drag?.preset}
          locked={locked}
          dragging={dragging}
        />
        <div className="hint">Hover to orbit · Scroll to zoom · Drag blocks onto tiles · L locks the view</div>
        <AnimatePresence>
          {sel && <InfoBar key="bar" sel={sel} block={block} update={update} remove={remove} close={() => setSel(null)} />}
        </AnimatePresence>
      </div>

      <motion.aside className="panel" initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', damping: 24 }}>
        <h1>Brick Town</h1>
        <section>
          <h2>Baseplate</h2>
          <Stepper label="Columns" value={cols} onChange={(v) => resize(v, rows)} />
          <Stepper label="Rows" value={rows} onChange={(v) => resize(cols, v)} />
        </section>
        <section>
          <h2>Blocks</h2>
          <div className="palette">
            {PRESETS.map((p) => (
              <motion.div key={p.type} className="card" onPointerDown={(e) => startDrag(e, p)} whileHover={{ y: -4 }} whileTap={{ scale: 0.95 }}>
                <Preview color={p.color} h={p.h} size={70} />
                <b>{p.label}</b>
                <small>{p.h}× tall</small>
              </motion.div>
            ))}
          </div>
        </section>
        <section className="row">
          <button onClick={() => setLocked((v) => !v)}>{locked ? '🔒 View locked' : '🔓 Hover orbit'}</button>
          <button onClick={() => { setBlocks([]); setSel(null) }}>Clear ({blocks.length})</button>
        </section>
      </motion.aside>

      <AnimatePresence>
        {drag && (
          <motion.div className="ghost-card" style={{ left: drag.px, top: drag.py }} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}>
            <Preview color={drag.preset.color} h={drag.preset.h} size={80} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
