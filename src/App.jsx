import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import Visit from './Visit.jsx'
import Landing from './Landing.jsx'
import Example from './Example.jsx'
import { BUILDINGS, NPCS } from './townData.js'
import { createDefaultProject } from './features/town/data/defaultProject.js'
import { loadTownPayload } from './services/mockBackend/projectStore.js'
import TownCanvas from './features/town/TownCanvas.jsx'
import Editor from './features/editor/Editor.jsx'
import './town.css'

function usePath() {
  const [path, setPath] = useState(location.pathname)
  useEffect(() => {
    const update = () => setPath(location.pathname)
    addEventListener('popstate', update)
    return () => removeEventListener('popstate', update)
  }, [])
  return [path, (to) => { history.pushState({}, '', to); setPath(to) }]
}

const LINES = ['Neo Diwa', 'Learning Town']

function Town({ path, go }) {
  const [project, setProject] = useState(null)
  const [selection, setSelection] = useState(null)
  const [role, setRole] = useState(() => localStorage.getItem('tw-role') || 'teacher')
  const [zoomFactor, setZoomFactor] = useState(1)
  const [cameraResetKey, setCameraResetKey] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const intro = path === '/welcome'
  const bid = path.startsWith('/town/') ? path.split('/')[2] : null

  useEffect(() => { loadTownPayload().then((saved) => setProject(saved || createDefaultProject())) }, [])
  useEffect(() => { localStorage.setItem('tw-role', role) }, [role])
  useEffect(() => { if (intro) setSelection(null); else setLeaving(false) }, [intro])
  useEffect(() => {
    const keydown = (event) => event.key === 'Escape' && !bid && setSelection(null)
    addEventListener('keydown', keydown)
    return () => removeEventListener('keydown', keydown)
  }, [bid])

  const selectedPlacement = project?.placements.find((item) => item.id === selection)
  const selectedBuilding = selectedPlacement?.metadata?.sourceType === 'building' ? BUILDINGS.find((item) => item.id === selectedPlacement.assetId) : null
  const selectedNpc = selectedPlacement?.metadata?.sourceType === 'npc' ? NPCS.find((item) => item.id === selectedPlacement.assetId) : null
  const currentNpcImage = project?.assets.find((asset) => asset.id === selectedNpc?.id)?.src
  const npcImage = (id) => project?.assets.find((asset) => asset.id === id)?.src
  const vb = BUILDINGS.find((item) => item.id === bid)
  const canVisit = vb && (!vb.salesOnly || role === 'sales')
  const start = () => { if (!leaving) { setLeaving(true); go('/town') } }

  if (!project) return <div className="tw-loading">Opening Neo Diwa Learning Town…</div>
  return <div className="tw">
    <TownCanvas project={project} filter="all" showGrid={false} zoomFactor={zoomFactor} resetCameraKey={cameraResetKey} onZoomChange={setZoomFactor} onSelect={(placement) => setSelection(placement?.id || null)} className="tw-canvas" />
    <AnimatePresence>
      {intro && !leaving && <motion.div className="tw-intro" onClick={start} initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }}>
        <motion.div className="tw-sign" animate={{ y: [0, -12, 0], rotate: [-1, 1, -1] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
          <p className="tw-hi">Welcome to</p><h1>{LINES.map((line) => <span className="tw-line" key={line}>{line}</span>)}</h1><p className="tw-go">click anywhere to start</p>
        </motion.div>
      </motion.div>}
    </AnimatePresence>
    {!intro && <div className="tw-top"><b>Neo Diwa Learning Town</b><button onClick={() => go('/welcome')}>Intro</button><button onClick={() => go('/build')}>🧱 Builder</button><button onClick={() => setRole((value) => value === 'sales' ? 'teacher' : 'sales')}>👤 {role === 'sales' ? 'Sales view' : 'Teacher view'}</button><span className="tw-zoom"><button aria-label="Zoom out" onClick={() => setZoomFactor((value) => Math.max(0.5, Math.round((value - 0.1) * 10) / 10))}>−</button><b>{Math.round(zoomFactor * 100)}%</b><button aria-label="Zoom in" onClick={() => setZoomFactor((value) => Math.min(2.5, Math.round((value + 0.1) * 10) / 10))}>+</button><button aria-label="Fit map" onClick={() => { setZoomFactor(1); setCameraResetKey((key) => key + 1) }}>Fit</button></span><span>Click a building to explore · drag to move · wheel to zoom</span></div>}
    <AnimatePresence>
      {!intro && selectedBuilding && !bid && <motion.aside key={selectedBuilding.id} className="tw-side" style={{ '--c': selectedBuilding.wall }} initial={{ x: 400, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 400, opacity: 0 }} transition={{ type: 'spring', stiffness: 240, damping: 26 }}>
        <button className="tw-x" onClick={() => setSelection(null)} aria-label="Close">✕</button><div className="tw-ava">{selectedBuilding.icon}</div><h2>{selectedBuilding.name}</h2><p className="tw-tag">{selectedBuilding.tag}</p><h4>What it does</h4><p>{selectedBuilding.does}</p><h4>How it is organized</h4><div className="tw-crumbs">{selectedBuilding.crumbs.map((crumb, index) => <span key={crumb}>{index > 0 && <em>›</em>}{crumb}</span>)}</div>
        {selectedBuilding.salesOnly && <p className="tw-lock">🔒 Visible to Diwa sales people only</p>}<button className="tw-visit" onClick={() => go(`/town/${selectedBuilding.id}`)}>Enter {selectedBuilding.name}</button>
      </motion.aside>}
    </AnimatePresence>
    <AnimatePresence>
      {!intro && selectedNpc && !bid && <motion.div key={selectedNpc.id} className="tw-npc" initial={{ x: 280, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 280, opacity: 0 }}>
        <button className="tw-x" onClick={() => setSelection(null)} aria-label="Close">✕</button><div className="tw-npc-head"><img src={currentNpcImage} alt="" /><div><h2>{selectedNpc.name}</h2><p>{selectedNpc.role}</p><small>👋 waves at you</small></div></div><h3>Friends <em>(experimental)</em></h3><div className="tw-friends">{selectedNpc.friends.map((friendId) => { const friend = NPCS.find((item) => item.id === friendId); return friend && <button key={friendId} onClick={() => setSelection(project.placements.find((item) => item.assetId === friendId)?.id || null)}><img src={npcImage(friendId)} alt="" />{friend.name.split(' ')[0]}</button> })}</div>
      </motion.div>}
    </AnimatePresence>
    <AnimatePresence>{bid && canVisit && <Visit key={bid} id={bid} back={() => go('/town')} />}</AnimatePresence>
  </div>
}

const Mark = () => <div className="tw-mark">Subject to change - all assets are AI generated</div>

export default function App() {
  const [path, go] = usePath()
  if (path === '/') return <><Landing go={go} /><Mark /></>
  if (path === '/example') return <><Example go={go} /><Mark /></>
  if (path.startsWith('/build')) return <Editor go={go} />
  return <><Town path={path} go={go} /><Mark /></>
}
