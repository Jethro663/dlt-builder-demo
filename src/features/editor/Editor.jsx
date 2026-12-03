import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { expandMap, getAssetFootprint, getPlacementError, movePlacement, paintLayerOne, tryResizeMap } from '../../engine/grid/model.js'
import { createEditorHistory, editHistory, redoHistory, undoHistory } from '../../engine/history/editorHistory.js'
import { inspectImageFile } from '../assets/importImage.js'
import { createDefaultProject } from '../town/data/defaultProject.js'
import { loadTownPayload, mockPutTownProject } from '../../services/mockBackend/projectStore.js'
import { parseTownBackup, serializeTownBackup } from '../../services/mockBackend/townBackup.js'
import TownCanvas from '../town/TownCanvas.jsx'
import './editor.css'

const CATEGORIES = ['all', 'tiles', 'roads', 'buildings', 'decoration', 'characters', 'custom']
const PANEL_TABS = [
  { id: 'build', label: 'Build', icon: '🧱', help: 'assets' },
  { id: 'layers', label: 'Layers', icon: '▤', help: 'layers' },
  { id: 'map', label: 'Map', icon: '⌗', help: 'expand' },
  { id: 'view', label: 'View', icon: '◉', help: 'zoom' },
  { id: 'file', label: 'Files', icon: '▣', help: 'save' },
]
const HELP = {
  layers: 'Layers work like clear sheets stacked on the map. Layer 1 is the baseplate, layer 2 sits above it, and layer 3 sits on top. “All layers” shows the finished town. Paint a ground tile while placing on Layer 1 to replace baseplate artwork.',
  assets: 'Choose a picture, then click free map tiles to place as many copies as you need. The selected picture stays ready until you right-click (MB2) the map or press Cancel. When not placing, drag an object to move it; drag empty map space to pan. Middle mouse or Space-drag pans anywhere.',
  import: 'Add an SVG or PNG. The preview shows its real pixel size and how many 64 px tiles it uses. Your picture is kept as-is; name, category, layer, display size, and placement can be adjusted.',
  expand: 'Add or remove one row or column at a time. New cells become grass. A map reduction pauses if it would cut off a building or decoration, so you can move or remove that item first.',
  tile: 'Choose a ground tile, then click any Layer 1 tile to replace it. Large ground pictures replace every tile in their footprint; uncovered parts are filled with grass.',
  zoom: 'Use plus and minus or your mouse wheel to zoom. Drag empty map space to pan, or hold Space and drag anywhere. Fit returns the whole map to the screen.',
  save: 'Brick Town saves changes on this browser automatically. Save town writes immediately. Download backup makes a portable copy, including your imported pictures; Restore backup replaces this browser’s town.',
  selection: 'Click a placed picture to select it, then drag it to another tile. The ghost turns red if the new spot is blocked. Delete or Backspace removes that copy; Ctrl/Cmd+Z undoes and Ctrl/Cmd+Shift+Z redoes. Drag empty map space to pan, or hold Space and drag anywhere. Baseplate pictures stay locked.',
}

function editorHistoryReducer(state, action) {
  if (action.type === 'hydrate') return createEditorHistory(action.project)
  if (action.type === 'edit' && state.present) return editHistory(state, action.recipe(state.present), { groupId: action.groupId })
  if (action.type === 'undo') return undoHistory(state)
  if (action.type === 'redo') return redoHistory(state)
  return state
}

function editableTarget(target) {
  return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
}

function HelpButton({ topic, onHelp }) {
  return <button type="button" className="bt-help" onClick={() => onHelp(topic)} aria-label="What does this do?">?</button>
}

function AssetThumbnail({ asset }) {
  return <div className="bt-asset-thumb"><img src={asset.src} alt="" /></div>
}

function ImportDialog({ onClose, onAdd, onHelp }) {
  const [fileInfo, setFileInfo] = useState(null)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('decoration')
  const [layer, setLayer] = useState(2)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const handleFile = async (file) => {
    if (!file) return
    setBusy(true); setError('')
    try {
      const info = await inspectImageFile(file)
      setFileInfo({ ...info, fileName: file.name })
      setName(file.name.replace(/\.[^.]+$/, ''))
    } catch (issue) { setError(issue.message); setFileInfo(null) }
    finally { setBusy(false) }
  }
  const columns = fileInfo ? Math.ceil(fileInfo.widthPx / 64) : 0
  const rows = fileInfo ? Math.ceil(fileInfo.heightPx / 64) : 0
  return <div className="bt-modal-scrim" role="presentation"><section className="bt-modal bt-import" role="dialog" aria-modal="true" aria-labelledby="bt-import-title">
    <button className="bt-close" onClick={onClose} aria-label="Close">×</button>
    <p className="bt-eyebrow">ASSET LIBRARY</p><h2 id="bt-import-title">Add a picture</h2>
    <label className="bt-file-pick">{busy ? 'Reading file…' : fileInfo ? 'Choose a different file' : 'Choose SVG or PNG'}<input type="file" accept="image/svg+xml,image/png,.svg,.png" onChange={(e) => handleFile(e.target.files?.[0])} /></label>
    {error && <p className="bt-error" role="alert">{error}</p>}
    {fileInfo && <>
      <div className="bt-import-preview"><canvas ref={(canvas) => {
        if (!canvas || !fileInfo.src) return
        const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height)
        const img = new Image(); img.onload = () => { const ratio = Math.min(220 / fileInfo.widthPx, 160 / fileInfo.heightPx, 1); canvas.width = Math.max(1, Math.ceil(fileInfo.widthPx * ratio)); canvas.height = Math.max(1, Math.ceil(fileInfo.heightPx * ratio)); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0, canvas.width, canvas.height) }; img.src = fileInfo.src
      }} /></div>
      <div className="bt-dimensions"><b>{fileInfo.widthPx} × {fileInfo.heightPx} px</b><span>{columns} × {rows} tiles · {fileInfo.format}</span></div>
      <label>Asset name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <div className="bt-form-row"><label>Category<select value={category} onChange={(e) => setCategory(e.target.value)}>{['tiles', 'roads', 'buildings', 'decoration', 'characters'].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Suggested layer<select value={layer} onChange={(e) => setLayer(+e.target.value)}>{[1, 2, 3].map((item) => <option value={item} key={item}>Layer {item}</option>)}</select></label></div>
      <button className="bt-primary" disabled={!name.trim()} onClick={() => onAdd({ id: `custom-${crypto.randomUUID()}`, name: name.trim(), src: fileInfo.src, widthPx: fileInfo.widthPx, heightPx: fileInfo.heightPx, category, preferredLayer: layer, renderMode: category === 'tiles' || category === 'roads' ? 'ground' : 'sprite', locked: false, custom: true })}>Add to asset library</button>
    </>}
    <HelpButton topic="import" onHelp={onHelp} />
  </section></div>
}

export default function Editor({ go }) {
  const [history, dispatchHistory] = useReducer(editorHistoryReducer, null, createEditorHistory)
  const project = history.present
  const [filter, setFilter] = useState('all')
  const [activePanel, setActivePanel] = useState('build')
  const [activeLayer, setActiveLayer] = useState(2)
  const [zoomFactor, setZoomFactor] = useState(1)
  const [cameraResetKey, setCameraResetKey] = useState(0)
  const [category, setCategory] = useState('all')
  const [armedAsset, setArmedAsset] = useState(null)
  const [selected, setSelected] = useState(null)
  const [assetSelection, setAssetSelection] = useState(null)
  const [showGrid, setShowGrid] = useState(false)
  const [dialog, setDialog] = useState('')
  const [helpTopic, setHelpTopic] = useState('')
  const [saveLabel, setSaveLabel] = useState('Saved on this device')
  const [toast, setToast] = useState('')
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [assetNameDraft, setAssetNameDraft] = useState('')
  const scaleGroupRef = useRef(null)
  const restoreInputRef = useRef(null)

  useEffect(() => { loadTownPayload().then((saved) => dispatchHistory({ type: 'hydrate', project: saved || createDefaultProject() })) }, [])
  useEffect(() => {
    if (!project) return
    setSaveLabel('Unsaved changes')
    const timer = setTimeout(async () => {
      setSaveLabel('Saving…')
      try { await mockPutTownProject(project); setSaveLabel('Saved on this device') }
      catch { setSaveLabel('Save failed'); setToast('Brick Town could not save in this browser. Download a backup before closing.') }
    }, 800)
    return () => clearTimeout(timer)
  }, [project])

  const assets = project?.assets ?? []
  const selectedPlacement = project?.placements.find((item) => item.id === selected)
  const selectedAsset = selectedPlacement ? assets.find((asset) => asset.id === selectedPlacement.assetId) : assets.find((asset) => asset.id === assetSelection)
  const filteredAssets = useMemo(() => assets.filter((asset) => category === 'all' || asset.category === category || (category === 'custom' && asset.custom)), [assets, category])
  const updateProject = (recipe, groupId = null) => dispatchHistory({ type: 'edit', recipe, groupId })
  const flash = (message) => { setToast(message); setTimeout(() => setToast(''), 2600) }

  useEffect(() => { setAssetNameDraft(selectedAsset?.name || '') }, [selectedAsset?.id, selectedAsset?.name])
  useEffect(() => {
    if (armedAsset && !assets.some((asset) => asset.id === armedAsset)) {
      setArmedAsset(null); setAssetSelection(null)
    }
  }, [assets, armedAsset])

  const placeAt = (point) => {
    if (!armedAsset || !project) return
    const asset = assets.find((item) => item.id === armedAsset)
    const candidate = { id: `placement-${crypto.randomUUID()}`, assetId: armedAsset, layer: activeLayer, x: point.x, y: point.y, offsetX: activeLayer === 1 ? 0 : offset.x, offsetY: activeLayer === 1 ? 0 : offset.y, locked: false, label: asset?.name }
    if (activeLayer === 1) {
      try {
        updateProject((current) => paintLayerOne(current, candidate))
        setSelected(null); setAssetSelection(asset.id); setOffset({ x: 0, y: 0 })
        flash('Layer 1 tile replaced.')
      } catch (error) {
        flash(error.message === 'layer-one-needs-ground-asset' ? 'Layer 1 accepts ground tile pictures only.' : 'That ground picture does not fit there.')
      }
      return
    }
    const error = getPlacementError(project, candidate)
    if (error) { flash(error === 'same-layer-overlap' ? 'That layer already has something in those tiles.' : error === 'out-of-bounds' ? 'This picture needs more map space.' : 'That picture cannot be placed there.'); return }
    updateProject((current) => ({ ...current, placements: [...current.placements, candidate] }))
    setSelected(null); setAssetSelection(asset?.id || null); setOffset({ x: 0, y: 0 })
  }
  const moveSelected = (dx, dy) => {
    if (!selectedPlacement || selectedPlacement.locked) return
    moveSelectedTo({ x: selectedPlacement.x + dx, y: selectedPlacement.y + dy })
  }
  const moveSelectedTo = (point) => {
    if (!selectedPlacement || selectedPlacement.locked) return
    try { updateProject((current) => movePlacement(current, selectedPlacement.id, point)) }
    catch (error) { flash(error.message === 'same-layer-overlap' ? 'That spot is already occupied on this layer.' : 'That picture does not fit there.') }
  }
  const adjustPreviewOffset = (dx, dy) => setOffset((current) => ({ x: Math.max(-32, Math.min(32, current.x + dx)), y: Math.max(-32, Math.min(32, current.y + dy)) }))
  const nudge = (dx, dy) => {
    if (!selectedPlacement || selectedPlacement.locked) return
    updateProject((current) => ({ ...current, placements: current.placements.map((item) => item.id === selected ? { ...item, offsetX: Math.max(-32, Math.min(32, (item.offsetX || 0) + dx)), offsetY: Math.max(-32, Math.min(32, (item.offsetY || 0) + dy)) } : item) }))
  }
  const deleteSelected = () => {
    if (!selectedPlacement || selectedPlacement.locked) return
    updateProject((current) => ({ ...current, placements: current.placements.filter((item) => item.id !== selected) }))
    setSelected(null)
  }
  const addAsset = (asset) => {
    updateProject((current) => ({ ...current, assets: [...current.assets, asset] }))
    setDialog(''); setCategory('custom'); setActiveLayer(asset.preferredLayer); setAssetSelection(asset.id); setArmedAsset(asset.id); flash('Picture added. Click a free tile to place it.')
  }
  const deleteAsset = (assetId) => {
    const asset = assets.find((item) => item.id === assetId)
    if (!asset || asset.locked || !asset.custom) return
    if (!confirm(`Delete “${asset.name}” and every copy placed in town?`)) return
    updateProject((current) => ({ ...current, assets: current.assets.filter((item) => item.id !== assetId), placements: current.placements.filter((item) => item.assetId !== assetId) }))
    setSelected(null)
  }
  const updateAsset = (patch, groupId = null) => {
    if (!selectedAsset || selectedAsset.locked) return
    const changedAsset = { ...selectedAsset, ...patch }
    const trial = {
      ...project,
      assets: project.assets.map((item) => item.id === changedAsset.id ? changedAsset : item),
      placements: patch.name ? project.placements.map((item) => item.assetId === changedAsset.id ? { ...item, label: patch.name } : item) : project.placements,
    }
    const instances = trial.placements.filter((item) => item.assetId === changedAsset.id)
    const conflict = instances.some((placement) => getPlacementError({ ...trial, placements: trial.placements.filter((item) => item.id !== placement.id) }, placement))
    if (conflict) { flash('That display size does not fit the current placements. Move or expand the map first.'); return }
    updateProject(() => trial, groupId)
  }
  const expand = (columns, rows) => updateProject((current) => {
    const next = expandMap(current, { addColumns: columns, addRows: rows })
    const oldWidth = current.map.widthTiles; const oldHeight = current.map.heightTiles
    const added = []
    for (let y = 0; y < next.map.heightTiles; y++) for (let x = 0; x < next.map.widthTiles; x++) {
      if (x < oldWidth && y < oldHeight) continue
      added.push({ id: `grass-${x}-${y}`, assetId: 'grass', layer: 1, x, y, offsetX: 0, offsetY: 0, locked: true })
    }
    return { ...next, placements: [...next.placements, ...added] }
  })
  const shrink = (columns, rows) => {
    const widthTiles = project.map.widthTiles - columns
    const heightTiles = project.map.heightTiles - rows
    if (widthTiles < 1 || heightTiles < 1) return
    const result = tryResizeMap(project, { widthTiles, heightTiles })
    if (result.error) {
      const clipped = result.clipped?.length ? ` Move first: ${result.clipped.join(', ')}.` : ''
      flash(result.error === 'placed-assets-outside-map' ? `Resize blocked. Move or remove the item beyond the new edge first.${clipped}` : 'The map could not be reduced that far.')
      return
    }
    updateProject(() => result.project)
    flash(`Map reduced to ${widthTiles} × ${heightTiles} tiles.`)
  }
  const changeZoom = (delta) => setZoomFactor((current) => Math.max(0.5, Math.min(2.5, Math.round((current + delta) * 10) / 10)))
  const save = async () => {
    setSaveLabel('Saving…')
    try { await mockPutTownProject(project); setSaveLabel('Saved on this device'); flash('Town saved in this browser.'); return true }
    catch { setSaveLabel('Save failed'); flash('Could not save locally. Download a backup before closing.'); return false }
  }
  const viewTown = async () => { if (await save()) go?.('/town') }
  const downloadBackup = () => {
    try {
      const blob = new Blob([serializeTownBackup(project)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `brick-town-backup-${new Date().toISOString().slice(0, 10)}.json`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      flash('Backup downloaded.')
    } catch { flash('The backup could not be created.') }
  }
  const restoreBackup = async (file) => {
    if (!file) return
    try {
      const restored = parseTownBackup(await file.text())
      if (!confirm('Restore this backup and replace the town saved in this browser?')) return
      updateProject(() => restored)
      setArmedAsset(null); setSelected(null); setAssetSelection(null); setOffset({ x: 0, y: 0 })
      flash('Backup restored. It will save on this device automatically.')
    } catch (error) { flash(error.message || 'This backup could not be restored.') }
    finally { if (restoreInputRef.current) restoreInputRef.current.value = '' }
  }
  const startScaleGroup = () => { scaleGroupRef.current ||= `scale-${crypto.randomUUID()}` }
  const endScaleGroup = () => { scaleGroupRef.current = null }

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (editableTarget(event.target)) return
      if (event.key === 'Escape') {
        if (helpTopic) setHelpTopic('')
        else if (dialog) setDialog('')
        else { setArmedAsset(null); setAssetSelection(null); setSelected(null); setOffset({ x: 0, y: 0 }) }
        return
      }
      if (helpTopic || dialog) return
      const key = event.key.toLowerCase()
      if ((event.metaKey || event.ctrlKey) && key === 'z') {
        event.preventDefault()
        dispatchHistory({ type: event.shiftKey ? 'redo' : 'undo' })
      } else if ((event.metaKey || event.ctrlKey) && key === 'y') {
        event.preventDefault(); dispatchHistory({ type: 'redo' })
      } else if ((event.key === 'Delete' || event.key === 'Backspace') && selectedPlacement) {
        event.preventDefault(); deleteSelected()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedPlacement, helpTopic, dialog, selected, armedAsset, deleteSelected])

  if (!project) return <main className="bt-loading">Opening your town…</main>
  const panelInfo = PANEL_TABS.find((item) => item.id === activePanel)
  const togglePanel = (id) => setActivePanel((current) => current === id ? null : id)
  return <main className="bt-editor">
    <header className="bt-header"><div className="bt-brand"><span className="bt-brand-mark">B</span><div><strong>Brick Town</strong><small>Map editor · {project.map.widthTiles} × {project.map.heightTiles} tiles</small></div></div>
      <div className="bt-actions"><span className={`bt-saved ${saveLabel === 'Save failed' ? 'has-error' : ''}`}><i />{saveLabel}</span><button className="bt-secondary" onClick={save}>Save town</button><button className="bt-primary bt-town-link" onClick={viewTown}>View town ↗</button></div></header>
    <section className="bt-toolbar"><div className="bt-history-tools" aria-label="Undo and redo"><button aria-label="Undo" title="Undo (Ctrl/Cmd+Z)" disabled={!history.past.length} onClick={() => dispatchHistory({ type: 'undo' })}>↶ Undo</button><button aria-label="Redo" title="Redo (Ctrl/Cmd+Shift+Z)" disabled={!history.future.length} onClick={() => dispatchHistory({ type: 'redo' })}>↷ Redo</button></div><span className="bt-mode-status">{armedAsset ? <>Placing <b>{assets.find((item) => item.id === armedAsset)?.name}</b> · click tiles · right-click to finish</> : 'Drag an object to move it · empty space pans · hold Space to pan anywhere'}</span><span className="bt-layer-chip">Layer {activeLayer}</span></section>
    <div className={`bt-workspace ${activePanel ? 'panel-open' : ''} ${selectedAsset ? 'inspector-open' : ''}`}>
      <section className="bt-stage" aria-label="Town workspace">
        <TownCanvas project={project} filter={filter} showGrid={showGrid} selectedId={selected} armedAsset={armedAsset} previewOffset={offset} zoomFactor={zoomFactor} resetCameraKey={cameraResetKey} onZoomChange={setZoomFactor} onSelect={(placement) => { setAssetSelection(null); setSelected(placement?.id || null) }} onDeselect={() => { setArmedAsset(null); setAssetSelection(null); setSelected(null); setOffset({ x: 0, y: 0 }) }} onPlace={placeAt} onMove={(placementId, point) => { try { updateProject((current) => movePlacement(current, placementId, point)) } catch { flash('That spot is occupied or outside the map. The picture stayed in place.') } }} />
        {armedAsset && <div className="bt-placement-nudge"><strong>{activeLayer === 1 ? 'Paint Layer 1' : 'Fine tune'}</strong>{activeLayer !== 1 && <><button onClick={() => adjustPreviewOffset(-1, 0)}>← 1 px</button><button onClick={() => adjustPreviewOffset(1, 0)}>1 px →</button><button onClick={() => adjustPreviewOffset(0, -1)}>↑ 1 px</button><button onClick={() => adjustPreviewOffset(0, 1)}>↓ 1 px</button></>}<button onClick={() => { setArmedAsset(null); setAssetSelection(null); setOffset({ x: 0, y: 0 }) }}>Cancel</button></div>}
      </section>
      <nav className="bt-dock-rail" aria-label="Editor tools">{PANEL_TABS.map((item) => <button key={item.id} type="button" className={activePanel === item.id ? 'active' : ''} aria-expanded={activePanel === item.id} aria-label={item.label} title={item.label} onClick={() => togglePanel(item.id)}><span aria-hidden="true">{item.icon}</span><small>{item.label}</small></button>)}</nav>
      {panelInfo && <aside key={panelInfo.id} className="bt-library bt-dock-panel is-open" aria-label={`${panelInfo.label} tools`}>
        <div className="bt-panel-heading"><div><p className="bt-eyebrow">TOWN TOOLS</p><h2>{panelInfo.label}</h2></div><HelpButton topic={panelInfo.help} onHelp={setHelpTopic} /><button type="button" className="bt-panel-close" aria-label={`Close ${panelInfo.label} panel`} onClick={() => setActivePanel(null)}>×</button></div>
        {activePanel === 'build' && <>
          <p className="bt-panel-lead">Choose art, then click the map to place it.</p>
          <nav className="bt-categories" aria-label="Asset categories">{CATEGORIES.map((item) => <button key={item} className={category === item ? 'selected' : ''} onClick={() => setCategory(item)}>{item === 'all' ? 'All' : item[0].toUpperCase() + item.slice(1)}</button>)}</nav>
          <div className="bt-asset-list">{filteredAssets.map((asset) => <div key={asset.id} className={`bt-asset-card-wrap ${armedAsset === asset.id ? 'armed' : ''}`}>
            <button className="bt-asset-card" onClick={() => { setSelected(null); setAssetSelection(asset.id); if (asset.locked && !(asset.preferredLayer === 1 && asset.renderMode === 'ground')) { setArmedAsset(null); flash('This fixed asset cannot be placed here.'); return } setArmedAsset(asset.id); setActiveLayer(asset.preferredLayer); setOffset({ x: 0, y: 0 }) }}>
              <AssetThumbnail asset={asset} /><span className="bt-asset-name">{asset.name}</span><small>{asset.widthPx} × {asset.heightPx} px · L{asset.preferredLayer}{asset.locked ? ' · fixed' : ''}</small>
            </button>{asset.custom && <button className="bt-asset-delete" aria-label={`Delete ${asset.name}`} title="Delete imported asset" onClick={() => deleteAsset(asset.id)}>×</button>}
          </div>)}</div>
          <button className="bt-add-asset" onClick={() => setDialog('import')}>＋ Add SVG or PNG</button>
        </>}
        {activePanel === 'layers' && <>
          <p className="bt-panel-lead">Choose which layer you see and where new art goes.</p>
          <strong className="bt-panel-label">Show on map</strong><div className="bt-segments bt-layer-segments">{['all', '1', '2', '3'].map((value) => <button key={value} className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>{value === 'all' ? 'All' : `Layer ${value}`}</button>)}</div>
          <label className="bt-active-layer">Place on <select value={activeLayer} onChange={(event) => setActiveLayer(+event.target.value)}><option value={1}>Layer 1 · baseplate</option><option value={2}>Layer 2 · objects</option><option value={3}>Layer 3 · top</option></select></label>
          <p className="bt-hint">Higher-numbered layers appear above lower-numbered layers. Ground tiles can replace artwork on Layer 1.</p>
          {activeLayer === 1 && <HelpButton topic="tile" onHelp={setHelpTopic} />}
        </>}
        {activePanel === 'map' && <>
          <p className="bt-panel-lead">The map is {project.map.widthTiles} columns by {project.map.heightTiles} rows.</p>
          <section className="bt-map-size"><div className="bt-panel-heading"><div><h3>Map size</h3><p>New tiles become grass</p></div><HelpButton topic="expand" onHelp={setHelpTopic} /></div><div className="bt-grow-actions"><button onClick={() => expand(1, 0)}>＋ Column</button><button onClick={() => expand(0, 1)}>＋ Row</button><button disabled={project.map.widthTiles <= 1} onClick={() => shrink(1, 0)}>− Column</button><button disabled={project.map.heightTiles <= 1} onClick={() => shrink(0, 1)}>− Row</button></div></section>
        </>}
        {activePanel === 'view' && <>
          <p className="bt-panel-lead">Adjust the camera and map guides.</p>
          <strong className="bt-panel-label">Zoom</strong><div className="bt-zoom-controls bt-panel-zoom" aria-label="Map zoom"><button aria-label="Zoom out" disabled={zoomFactor <= 0.5} onClick={() => changeZoom(-0.1)}>−</button><output>{Math.round(zoomFactor * 100)}%</output><button aria-label="Zoom in" disabled={zoomFactor >= 2.5} onClick={() => changeZoom(0.1)}>+</button><button onClick={() => { setZoomFactor(1); setCameraResetKey((key) => key + 1) }}>Fit</button></div>
          <label className="bt-grid-check bt-panel-grid"><input type="checkbox" checked={showGrid} onChange={(event) => setShowGrid(event.target.checked)} /> Show tile grid</label>
          <p className="bt-hint">Drag empty space to move the camera. Hold Space and drag, or use the middle mouse button, to pan over artwork.</p>
        </>}
        {activePanel === 'file' && <>
          <p className="bt-panel-lead">Your town saves on this browser. It does not sync to other devices.</p>
          <div className="bt-file-actions"><button onClick={downloadBackup}>Download backup</button><button onClick={() => restoreInputRef.current?.click()}>Restore backup</button><input ref={restoreInputRef} className="bt-hidden-file" type="file" accept="application/json,.json" aria-label="Choose Brick Town backup" onChange={(event) => restoreBackup(event.target.files?.[0])} /></div>
          <p className="bt-hint">A backup includes your map and imported SVG/PNG art. Restoring replaces the town on this device.</p>
          <button className="bt-secondary bt-save-panel" onClick={save}>Save town now</button>
        </>}
      </aside>}
      {selectedAsset && <aside className="bt-inspector bt-inspector-window is-open" aria-label="Selected asset details"><div className="bt-panel-heading"><div><p className="bt-eyebrow">DETAILS</p><h2>{selectedAsset.name}</h2></div><HelpButton topic="selection" onHelp={setHelpTopic} /><button type="button" className="bt-panel-close" aria-label="Close details" onClick={() => { setSelected(null); setAssetSelection(null) }}>×</button></div>
      {selectedAsset ? <>
        <div className="bt-inspector-preview"><img src={selectedAsset.src} alt="" /></div>
        <p className="bt-detail-line">{selectedAsset.widthPx} × {selectedAsset.heightPx} px · {getAssetFootprint(selectedAsset).columns} × {getAssetFootprint(selectedAsset).rows} tiles</p>
        {selectedPlacement ? <p className="bt-detail-line">Layer {selectedPlacement.layer} · tile {selectedPlacement.x + 1}, {selectedPlacement.y + 1}</p> : <p className="bt-detail-line">Asset library · suggested layer {selectedAsset.preferredLayer}</p>}
        {selectedPlacement?.locked || selectedAsset.locked ? <p className="bt-locked-note">This source artwork stays {selectedAsset.widthPx} × {selectedAsset.heightPx} px. Choose it from the library to paint it over Layer 1.</p> : <>
          <section className="bt-inspector-section"><h3>Adjust picture</h3><label>Asset name<input value={assetNameDraft} onChange={(event) => setAssetNameDraft(event.target.value)} onBlur={() => { const name = assetNameDraft.trim(); if (name && name !== selectedAsset.name) updateAsset({ name }) }} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur() }} /></label>
            <label>Category<select value={selectedAsset.category} onChange={(event) => updateAsset({ category: event.target.value, custom: selectedAsset.custom || event.target.value === 'custom' })}>{['tiles', 'roads', 'buildings', 'decoration', 'characters', 'custom'].map((item) => <option key={item} value={item}>{item[0].toUpperCase() + item.slice(1)}</option>)}</select></label>
            <label>Suggested layer<select value={selectedAsset.preferredLayer} onChange={(event) => updateAsset({ preferredLayer: +event.target.value })}>{[1, 2, 3].map((item) => <option value={item} key={item}>Layer {item}</option>)}</select></label>
            <label>Display scale <span>{Math.round((selectedAsset.scale || 1) * 100)}%</span><input type="range" min="0.5" max="2" step="0.05" value={selectedAsset.scale || 1} onPointerDown={startScaleGroup} onPointerUp={endScaleGroup} onPointerCancel={endScaleGroup} onKeyDown={startScaleGroup} onKeyUp={endScaleGroup} onBlur={endScaleGroup} onChange={(event) => updateAsset({ scale: +event.target.value }, scaleGroupRef.current)} /></label></section>
          {selectedPlacement && <><section className="bt-inspector-section"><h3>Move by tile</h3><p className="bt-shortcut-note">Drag the picture on the map, or use the arrows. Delete key removes it.</p><div className="bt-arrows"><button aria-label="Move up one tile" onClick={() => moveSelected(0, -1)}>↑</button><button aria-label="Move left one tile" onClick={() => moveSelected(-1, 0)}>←</button><button aria-label="Move right one tile" onClick={() => moveSelected(1, 0)}>→</button><button aria-label="Move down one tile" onClick={() => moveSelected(0, 1)}>↓</button></div><div className="bt-arrows"><button onClick={() => nudge(-1, 0)}>− 1 px X</button><button onClick={() => nudge(1, 0)}>＋ 1 px X</button><button onClick={() => nudge(0, -1)}>− 1 px Y</button><button onClick={() => nudge(0, 1)}>＋ 1 px Y</button></div></section><button className="bt-danger" onClick={deleteSelected}>Delete placement</button></>}
        </>}
        {selectedAsset.custom && <button className="bt-danger bt-delete-asset" onClick={() => deleteAsset(selectedAsset.id)}>Delete imported asset…</button>}
      </> : null}
      </aside>}
    </div>
    {toast && <div className="bt-toast" role="status">{toast}</div>}
    {dialog === 'import' && <ImportDialog onClose={() => setDialog('')} onAdd={addAsset} onHelp={(topic) => { setDialog(''); setHelpTopic(topic) }} />}
    {helpTopic && <div className="bt-modal-scrim" onClick={() => setHelpTopic('')} role="presentation"><section className="bt-modal bt-help-modal" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}><button className="bt-close" onClick={() => setHelpTopic('')} aria-label="Close">×</button><span className="bt-help-big">?</span><h2>{helpTopic === 'layers' ? 'Layers' : helpTopic === 'assets' ? 'Asset library' : helpTopic === 'import' ? 'Add a picture' : helpTopic === 'expand' ? 'Grow the map' : helpTopic === 'save' ? 'Save your town' : 'Select and adjust'}</h2><p>{HELP[helpTopic]}</p><button className="bt-primary" onClick={() => setHelpTopic('')}>Got it</button></section></div>}
  </main>
}
