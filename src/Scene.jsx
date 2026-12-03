import { useEffect, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { Box } from './Box'
import { S, U } from './data'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

function BlockView({ b, selected, onSelect }) {
  const drop = useRef()
  useLayoutEffect(() => {
    const el = drop.current
    gsap.from(el, { z: 260, duration: 0.8, ease: 'bounce.out' })
    return () => gsap.killTweensOf(el)
  }, [])
  return (
    <div
      className="blk"
      data-tile
      data-x={b.x}
      data-y={b.y}
      style={{ left: b.x * S, top: b.y * S, width: S, height: S, transform: `translateZ(${U}px)` }}
      onClick={(e) => { e.stopPropagation(); onSelect({ x: b.x, y: b.y }) }}
    >
      <div ref={drop} className={`drop${selected ? ' sel' : ''}`}>
        <Box w={S - 8} d={S - 8} h={b.h * U} color={b.color} stud style={{ left: 4, top: 4 }} />
      </div>
    </div>
  )
}

export default function Scene({ cols, rows, blocks, sel, onSelect, hover, ghost, locked, dragging }) {
  const tilt = useRef()
  const spin = useRef()
  const q = useRef({})
  const zoom = useRef(1)
  const W = cols * S
  const H = rows * S

  useEffect(() => {
    const t = tilt.current
    const s = spin.current
    gsap.set(t, { rotationX: 52 })
    gsap.set(s, { rotation: 30 })
    q.current = {
      spin: gsap.quickTo(s, 'rotation', { duration: 1.1, ease: 'power3.out' }),
      tilt: gsap.quickTo(t, 'rotationX', { duration: 1.1, ease: 'power3.out' }),
      zoom: gsap.quickTo(t, 'scale', { duration: 0.6, ease: 'power2.out' }),
    }
    gsap.from(s, { rotation: -150, duration: 1.8, ease: 'power3.out' })
    gsap.from(t, { scale: 0.4, duration: 1.4, ease: 'back.out(1.3)' })
    return () => gsap.killTweensOf([t, s])
  }, [])

  // Hover orbit: mouse X sweeps a full 360°, mouse Y tilts from top-down to a low angle.
  const onMove = (e) => {
    if (locked || dragging) return
    const r = e.currentTarget.getBoundingClientRect()
    q.current.spin?.(((e.clientX - r.left) / r.width) * 360)
    q.current.tilt?.(25 + ((e.clientY - r.top) / r.height) * 45)
  }
  const onWheel = (e) => {
    zoom.current = clamp(zoom.current * (e.deltaY < 0 ? 1.1 : 0.9), 0.5, 2.2)
    q.current.zoom?.(zoom.current)
  }

  const tiles = Array.from({ length: cols * rows }, (_, i) => {
    const x = i % cols
    const y = Math.floor(i / cols)
    const isSel = sel && sel.x === x && sel.y === y
    const hv = hover && hover.x === x && hover.y === y ? (hover.ok ? 'ok' : 'bad') : ''
    return (
      <div
        key={i}
        data-tile
        data-x={x}
        data-y={y}
        className={`tile ${isSel ? 'sel' : ''} ${hv}`}
        onClick={() => onSelect({ x, y })}
      />
    )
  })

  return (
    <div
      className="stage"
      onPointerMove={onMove}
      onWheel={onWheel}
      onClick={(e) => e.target === e.currentTarget && onSelect(null)}
    >
      <div className="tilt" ref={tilt}>
        <div className="spin" ref={spin}>
          <div className="board" style={{ width: W, height: H, left: -W / 2, top: -H / 2 }}>
            <div className="shadow" />
            <Box w={W} d={H} h={U} color="#2fa84f" stud className="plate" style={{ left: 0, top: 0, '--s': `${S}px ${S}px` }} />
            <div
              className="tiles"
              style={{ gridTemplateColumns: `repeat(${cols}, ${S}px)`, gridAutoRows: `${S}px`, transform: `translateZ(${U + 0.6}px)` }}
            >
              {tiles}
            </div>
            {blocks.map((b) => (
              <BlockView key={b.id} b={b} selected={sel && sel.x === b.x && sel.y === b.y} onSelect={onSelect} />
            ))}
            {ghost && hover && (
              <div
                className="blk ghost"
                style={{ left: hover.x * S, top: hover.y * S, width: S, height: S, transform: `translateZ(${U}px)` }}
              >
                <Box w={S - 8} d={S - 8} h={ghost.h * U} color={hover.ok ? ghost.color : '#ff4d4d'} stud style={{ left: 4, top: 4 }} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
