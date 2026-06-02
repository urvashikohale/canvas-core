import { Canvas } from '../src/index'
import type { RGBA } from '../src/types'
import { generateShapes, randomColor } from './fixtures/generateShapes'

const container = document.getElementById('canvas-container')!
const canvas = new Canvas({
  container,
  settings: {
    renderMode: 'webgl',
    snapToGrid: true,
    gridSize: 8,
    showFPS: true,
  },
})

let activeTool: 'select' | 'rect' | 'ellipse' = 'select'

function setActiveTool(tool: typeof activeTool): void {
  activeTool = tool
  document.querySelectorAll('.tool').forEach((el) => el.classList.remove('active'))
  document.getElementById(`tool-${tool}`)?.classList.add('active')
}

document.getElementById('tool-rect')!.onclick = () => setActiveTool('rect')
document.getElementById('tool-ellipse')!.onclick = () => setActiveTool('ellipse')
document.getElementById('tool-select')!.onclick = () => setActiveTool('select')

container.addEventListener('click', (e) => {
  if (activeTool === 'select') return
  const rect = container.getBoundingClientRect()
  const world = canvas.screenToWorld({
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  })
  canvas.addNode({
    type: activeTool,
    x: world.x - 60,
    y: world.y - 40,
    width: 120,
    height: 80,
    fill: randomColor(),
    stroke: { r: 0, g: 0, b: 0, a: 0 },
    strokeWidth: 0,
    rotation: 0,
    visible: true,
    locked: false,
    opacity: 1,
    cornerRadius: 4,
    name: activeTool,
  })
  setActiveTool('select')
})

document.getElementById('toggle-renderer')!.onchange = (e) => {
  const checked = (e.target as HTMLInputElement).checked
  const mode = checked ? 'webgl' : 'canvas2d'
  canvas.setRenderMode(mode)
  document.getElementById('stat-renderer')!.textContent =
    mode === 'webgl' ? 'WebGL' : 'Canvas 2D'
}

function addStressShapes(count: number): void {
  for (const shape of generateShapes(count)) {
    canvas.addNode(shape)
  }
  canvas.zoomToFit()
}

document.getElementById('btn-stress')!.onclick = () => addStressShapes(1000)
document.getElementById('btn-stress-5k')!.onclick = () => addStressShapes(5000)

document.getElementById('btn-undo')!.onclick = () => canvas.undo()
document.getElementById('btn-redo')!.onclick = () => canvas.redo()
document.getElementById('btn-fit')!.onclick = () => canvas.zoomToFit()

document.getElementById('btn-export')!.onclick = () => {
  const json = canvas.exportJSON()
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  a.download = 'canvas-export.json'
  a.click()
}

window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return
  if (e.key === 'v' || e.key === 'V') setActiveTool('select')
  if (e.key === 'r' || e.key === 'R') setActiveTool('rect')
  if (e.key === 'e' || e.key === 'E') setActiveTool('ellipse')
})

setInterval(() => {
  const stats = canvas.getStats()
  document.getElementById('stat-fps')!.textContent = `${stats.fps} fps`
  document.getElementById('stat-nodes')!.textContent = `${stats.nodeCount} nodes`
  document.getElementById('stat-zoom')!.textContent = `${Math.round(stats.zoom * 100)}%`
}, 200)

void (function seedDemo() {
  for (let i = 0; i < 50; i++) {
    canvas.addNode({
      ...generateShapes(1)[0],
    })
  }
})()
