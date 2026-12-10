import { useEffect, useRef, useState } from 'react'
import { drawTown, hitTestAtScreen, hitTestPlacement, mapViewport } from '../../engine/renderer/drawTown.js'
import { panFromPointerDelta, screenToTile, viewportToWorld } from '../../engine/renderer/isometric.js'
import { getAssetFootprint, getPlacementError } from '../../engine/grid/model.js'
import { canvasPixelRatio, createRenderScheduler } from './canvasRendering.js'

const HALF_TILE = 32
const HALF_TILE_HEIGHT = 16

function isTypingTarget(target) {
  return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
}

export default function TownCanvas({ project, filter = 'all', showGrid = false, selectedId = null, armedAsset = null, previewOffset = { x: 0, y: 0 }, zoomFactor = 1, onZoomChange, onSelect, onPlace, onMove, onDeselect, resetCameraKey = 0, className = '' }) {
  const canvasRef = useRef(null)
  const renderSchedulerRef = useRef(null)
  const propsRef = useRef(null)
  const cameraRef = useRef({ pan: { x: 0, y: 0 }, zoomFactor })
  const previewRef = useRef(null)
  const dragPreviewRef = useRef(null)
  const dragRef = useRef(null)
  const suppressClickRef = useRef(false)
  const suppressClickTimeoutRef = useRef(null)
  const suppressClickUntilRef = useRef(0)
  const activeTouchPointersRef = useRef(new Map())
  const pinchRef = useRef(null)
  const ignoreTouchPointersRef = useRef(false)
  const isInteractingRef = useRef(false)
  const spaceHeldRef = useRef(false)
  const visibleLayers = filter === 'all' ? [1, 2, 3] : [Number(filter)]
  const [isInteracting, setIsInteracting] = useState(false)

  propsRef.current = { project, filter, visibleLayers, showGrid, selectedId, armedAsset, previewOffset, zoomFactor }

  useEffect(() => {
    cameraRef.current = { ...cameraRef.current, zoomFactor, pan: { x: 0, y: 0 } }
    renderSchedulerRef.current?.request()
  }, [resetCameraKey])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.code !== 'Space' || isTypingTarget(event.target)) return
      spaceHeldRef.current = true
      event.preventDefault()
    }
    const onKeyUp = (event) => { if (event.code === 'Space') spaceHeldRef.current = false }
    const onWindowBlur = () => { spaceHeldRef.current = false }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onWindowBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onWindowBlur)
    }
  }, [])

  useEffect(() => () => window.clearTimeout(suppressClickTimeoutRef.current), [])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    const render = () => {
      const props = propsRef.current
      if (!props) return
      if (!props.armedAsset || previewRef.current?.assetId !== props.armedAsset) previewRef.current = null
      else previewRef.current = { ...previewRef.current, offsetX: props.previewOffset.x, offsetY: props.previewOffset.y }
      const bounds = canvas.getBoundingClientRect()
      const dpr = canvasPixelRatio(window.devicePixelRatio || 1, isInteractingRef.current)
      const width = Math.max(1, Math.round(bounds.width * dpr))
      const height = Math.max(1, Math.round(bounds.height * dpr))
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawTown(context, props.project, {
        width: bounds.width,
        height: bounds.height,
        layers: props.visibleLayers,
        showGrid: props.showGrid,
        selectedId: props.selectedId,
        placementPreview: props.armedAsset ? previewRef.current : dragPreviewRef.current,
        zoomFactor: cameraRef.current.zoomFactor,
        pan: cameraRef.current.pan,
      })
    }
    const scheduler = createRenderScheduler(render, window.requestAnimationFrame.bind(window), window.cancelAnimationFrame.bind(window))
    renderSchedulerRef.current = scheduler
    const observer = new ResizeObserver(() => scheduler.request())
    observer.observe(canvas)
    window.addEventListener('brick-town-assets-ready', scheduler.request)
    scheduler.request()
    return () => {
      observer.disconnect()
      window.removeEventListener('brick-town-assets-ready', scheduler.request)
      scheduler.cancel()
      renderSchedulerRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!pinchRef.current) cameraRef.current = { ...cameraRef.current, zoomFactor }
    renderSchedulerRef.current?.request()
  }, [project, filter, showGrid, selectedId, armedAsset, previewOffset, zoomFactor])

  const setInteracting = (value) => {
    isInteractingRef.current = value
    setIsInteracting(value)
    renderSchedulerRef.current?.request()
  }

  const locate = (event) => {
    const canvas = canvasRef.current
    const bounds = canvas.getBoundingClientRect()
    const camera = cameraRef.current
    const { zoom, originX, originY } = mapViewport(project.map, bounds.width, bounds.height, camera.zoomFactor, visibleLayers.includes(1))
    const world = viewportToWorld(event.clientX, event.clientY, bounds, zoom, camera.pan)
    const point = screenToTile(world.x, world.y - 22, originX, originY)
    return { point, bounds, screen: { x: world.x, y: world.y - 22 }, originX, originY }
  }
  const hitPlacement = ({ point, screen, originX, originY }) => hitTestAtScreen(project, screen, originX, originY, visibleLayers) || hitTestPlacement(project, point, visibleLayers)
  const suppressNextClick = () => {
    suppressClickRef.current = true
    window.clearTimeout(suppressClickTimeoutRef.current)
    suppressClickTimeoutRef.current = window.setTimeout(() => { suppressClickRef.current = false }, 500)
  }
  const handleClick = (event) => {
    if (event.button !== 0) return
    if (pinchRef.current || ignoreTouchPointersRef.current || Date.now() < suppressClickUntilRef.current) return
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      window.clearTimeout(suppressClickTimeoutRef.current)
      return
    }
    const located = locate(event)
    if (armedAsset) {
      const asset = project.assets.find((item) => item.id === armedAsset)
      const footprint = getAssetFootprint(asset)
      if (located.point.x < 0 || located.point.y < 0 || located.point.x >= project.map.widthTiles || located.point.y >= project.map.heightTiles) return
      onPlace?.({ x: Math.min(located.point.x, project.map.widthTiles - footprint.columns), y: Math.min(located.point.y, project.map.heightTiles - footprint.rows) })
      return
    }
    onSelect?.(hitPlacement(located))
  }
  const handlePointerDown = (event) => {
    if (event.button === 2) {
      event.preventDefault()
      onDeselect?.()
      onSelect?.(null)
      return
    }
    if (event.button !== 0 && event.button !== 1) return
    if (event.button === 1) event.preventDefault()
    if (event.pointerType === 'touch') {
      const bounds = canvasRef.current.getBoundingClientRect()
      activeTouchPointersRef.current.set(event.pointerId, { x: event.clientX - bounds.left, y: event.clientY - bounds.top })
      if (!ignoreTouchPointersRef.current && !pinchRef.current && activeTouchPointersRef.current.size >= 2) {
        canvasRef.current.setPointerCapture(event.pointerId)
        const pointers = [...activeTouchPointersRef.current.entries()].slice(0, 2)
        const [[firstId, first], [secondId, second]] = pointers
        const startCenter = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 }
        pinchRef.current = {
          pointerIds: [firstId, secondId],
          startDistance: Math.max(1, Math.hypot(second.x - first.x, second.y - first.y)),
          startCenter,
          startZoomFactor: cameraRef.current.zoomFactor,
          startPan: cameraRef.current.pan,
        }
        dragRef.current = null
        previewRef.current = null
        dragPreviewRef.current = null
        setInteracting(true)
        return
      }
      if (ignoreTouchPointersRef.current || pinchRef.current) {
        canvasRef.current.setPointerCapture(event.pointerId)
        return
      }
    }
    const located = locate(event)
    const placement = !armedAsset && !spaceHeldRef.current ? hitPlacement(located) : null
    const canMove = placement && onMove && !placement.locked && placement.layer !== 1
    if (canMove && event.pointerType !== 'touch') onSelect?.(placement)
    dragRef.current = {
      pointerId: event.pointerId,
      mode: event.button === 1 || spaceHeldRef.current || !canMove ? 'pan' : 'move',
      startX: event.clientX,
      startY: event.clientY,
      startPan: cameraRef.current.pan,
      startScreen: located.screen,
      placement,
      candidate: placement ? { x: placement.x, y: placement.y } : null,
      moved: false,
      valid: true,
    }
    canvasRef.current.setPointerCapture(event.pointerId)
  }
  const handlePointerMove = (event) => {
    if (event.pointerType === 'touch' && activeTouchPointersRef.current.has(event.pointerId)) {
      const bounds = canvasRef.current.getBoundingClientRect()
      activeTouchPointersRef.current.set(event.pointerId, { x: event.clientX - bounds.left, y: event.clientY - bounds.top })
      const pinch = pinchRef.current
      if (pinch?.pointerIds.includes(event.pointerId)) {
        const first = activeTouchPointersRef.current.get(pinch.pointerIds[0])
        const second = activeTouchPointersRef.current.get(pinch.pointerIds[1])
        if (!first || !second) return
        const center = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 }
        const distance = Math.max(1, Math.hypot(second.x - first.x, second.y - first.y))
        const nextZoomFactor = Math.max(0.5, Math.min(2.5, pinch.startZoomFactor * distance / pinch.startDistance))
        const zoomRatio = nextZoomFactor / pinch.startZoomFactor
        cameraRef.current = {
          zoomFactor: nextZoomFactor,
          pan: {
            x: center.x - (pinch.startCenter.x - pinch.startPan.x) * zoomRatio,
            y: center.y - (pinch.startCenter.y - pinch.startPan.y) * zoomRatio,
          },
        }
        renderSchedulerRef.current?.request()
        return
      }
      if (ignoreTouchPointersRef.current || pinchRef.current) return
    }
    const drag = dragRef.current
    if (drag && drag.pointerId === event.pointerId) {
      const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY)
      if (distance > 3) {
        drag.moved = true
        if (!isInteractingRef.current) setInteracting(true)
        if (drag.mode === 'pan') {
          cameraRef.current = { ...cameraRef.current, pan: panFromPointerDelta(drag.startPan, { x: drag.startX, y: drag.startY }, { x: event.clientX, y: event.clientY }) }
          renderSchedulerRef.current?.request()
        } else {
          const { screen } = locate(event)
          const dx = screen.x - drag.startScreen.x
          const dy = screen.y - drag.startScreen.y
          const deltaX = Math.round((dx / HALF_TILE + dy / HALF_TILE_HEIGHT) / 2)
          const deltaY = Math.round((dy / HALF_TILE_HEIGHT - dx / HALF_TILE) / 2)
          const candidate = { ...drag.placement, x: drag.placement.x + deltaX, y: drag.placement.y + deltaY }
          const withoutCurrent = { ...project, placements: project.placements.filter((item) => item.id !== drag.placement.id) }
          drag.candidate = { x: candidate.x, y: candidate.y }
          drag.valid = getPlacementError(withoutCurrent, candidate) === null
          dragPreviewRef.current = { assetId: drag.placement.assetId, placementId: drag.placement.id, x: candidate.x, y: candidate.y, offsetX: candidate.offsetX || 0, offsetY: candidate.offsetY || 0, invalid: !drag.valid }
          renderSchedulerRef.current?.request()
        }
      }
      return
    }
    if (!armedAsset) return
    const { point } = locate(event)
    const asset = project.assets.find((item) => item.id === armedAsset)
    if (!asset) return
    const footprint = getAssetFootprint(asset)
    const maxX = Math.max(0, project.map.widthTiles - footprint.columns)
    const maxY = Math.max(0, project.map.heightTiles - footprint.rows)
    const x = Math.max(0, Math.min(maxX, point.x))
    const y = Math.max(0, Math.min(maxY, point.y))
    previewRef.current = { assetId: armedAsset, x, y, offsetX: previewOffset.x, offsetY: previewOffset.y }
    renderSchedulerRef.current?.request()
  }
  const finishPointer = (event, canceled = false) => {
    if (event.pointerType === 'touch') {
      activeTouchPointersRef.current.delete(event.pointerId)
      const pinch = pinchRef.current
      if (pinch?.pointerIds.includes(event.pointerId)) {
        pinchRef.current = null
        ignoreTouchPointersRef.current = true
        dragRef.current = null
        previewRef.current = null
        dragPreviewRef.current = null
        setInteracting(false)
        onZoomChange?.(cameraRef.current.zoomFactor)
        suppressClickUntilRef.current = Date.now() + 300
        if (activeTouchPointersRef.current.size === 0) ignoreTouchPointersRef.current = false
        return
      }
      if (activeTouchPointersRef.current.size === 0) {
        if (ignoreTouchPointersRef.current) suppressClickUntilRef.current = Date.now() + 300
        ignoreTouchPointersRef.current = false
      }
    }
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    if (drag.moved) suppressNextClick()
    if (!canceled && drag.moved && drag.mode === 'move' && drag.valid && drag.candidate) {
      onMove?.(drag.placement.id, drag.candidate)
      if (event.pointerType === 'touch') onSelect?.(drag.placement)
    }
    dragRef.current = null
    dragPreviewRef.current = null
    setInteracting(false)
    renderSchedulerRef.current?.request()
    if (canvasRef.current.hasPointerCapture(event.pointerId)) canvasRef.current.releasePointerCapture(event.pointerId)
  }
  const handleWheel = (event) => {
    if (!onZoomChange) return
    event.preventDefault()
    const increment = event.deltaY < 0 ? 0.1 : -0.1
    const nextZoomFactor = Math.max(0.5, Math.min(2.5, Math.round((cameraRef.current.zoomFactor + increment) * 10) / 10))
    cameraRef.current = { ...cameraRef.current, zoomFactor: nextZoomFactor }
    renderSchedulerRef.current?.request()
    onZoomChange(nextZoomFactor)
  }
  const modeClass = isInteracting ? (dragRef.current?.mode === 'move' ? 'is-moving' : 'is-panning') : ''
  return <canvas ref={canvasRef} className={`town-canvas ${armedAsset ? 'is-placing' : ''} ${modeClass} ${className}`} onClick={handleClick} onPointerDown={handlePointerDown} onPointerUp={finishPointer} onPointerCancel={(event) => finishPointer(event, true)} onPointerMove={handlePointerMove} onContextMenu={(event) => event.preventDefault()} onWheel={handleWheel} aria-label="Isometric town map" />
}
