import { motion } from 'motion/react'

// A 3D box built from five CSS faces. w/d/h are in px; the base sits on z = 0.
export function Box({ w, d, h, color, stud = false, className = '', style, ...rest }) {
  return (
    <div className={`box ${className}`} style={{ width: w, height: d, '--c': color, ...style }} {...rest}>
      <i className={`f top${stud ? ' stud' : ''}`} style={{ transform: `translateZ(${h}px)` }} />
      <i className="f front" style={{ left: 0, top: d, width: w, height: h }} />
      <i className="f back" style={{ left: 0, top: 0, width: w, height: h }} />
      <i className="f left" style={{ left: 0, top: 0, width: h, height: d }} />
      <i className="f right" style={{ left: w, top: 0, width: h, height: d }} />
    </div>
  )
}

// Small spinning preview used in the palette, drag ghost and info bar.
export function Preview({ color, h, size = 64 }) {
  const cube = size * 0.4
  const u = cube / 3.5
  return (
    <div className="pv" style={{ width: size, height: size }}>
      <div className="pv-tilt">
        <motion.div
          className="pv-spin"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 9, ease: 'linear' }}
        >
          <Box w={cube} d={cube} h={h * u} color={color} stud style={{ left: -cube / 2, top: -cube / 2 }} />
        </motion.div>
      </div>
    </div>
  )
}
