import type {
  CameraState,
  CanvasNode,
  CanvasSettings,
  Rect,
  SelectionState,
  SnapGuide,
} from '../types'
import { UNIT_QUAD } from './RenderBatch'
import { rgbaToCss, worldToClipMatrix } from './renderUtils'

const RECT_VERT = `
attribute vec2 a_position;
uniform mat3 u_matrix;
varying vec2 v_uv;
void main() {
  v_uv = a_position;
  vec3 pos = u_matrix * vec3(a_position, 1.0);
  gl_Position = vec4(pos.xy, 0.0, 1.0);
}
`

const RECT_FRAG = `
precision mediump float;
uniform vec4 u_color;
uniform float u_opacity;
varying vec2 v_uv;
void main() {
  gl_FragColor = vec4(u_color.rgb, u_color.a * u_opacity);
}
`

const CIRCLE_FRAG = `
precision mediump float;
uniform vec4 u_color;
uniform float u_opacity;
varying vec2 v_uv;
void main() {
  float dist = length(v_uv - vec2(0.5));
  float alpha = 1.0 - smoothstep(0.48, 0.50, dist);
  gl_FragColor = vec4(u_color.rgb, u_color.a * u_opacity * alpha);
}
`

export class WebGLRenderer {
  private gl: WebGLRenderingContext
  private canvas: HTMLCanvasElement
  private textCanvas: HTMLCanvasElement
  private textCtx: CanvasRenderingContext2D
  private programs = new Map<string, WebGLProgram>()
  private quadBuffer: WebGLBuffer
  private settings: CanvasSettings
  private resizeObserver: ResizeObserver | null = null
  private onResize = (): void => this.resize()

  constructor(
    private container: HTMLElement,
    settings: CanvasSettings,
  ) {
    this.settings = settings
    this.canvas = document.createElement('canvas')
    this.canvas.style.cssText =
      'position:absolute;top:0;left:0;width:100%;height:100%;touch-action:none;'
    this.container.appendChild(this.canvas)

    this.textCanvas = document.createElement('canvas')
    this.textCanvas.style.cssText =
      'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;'
    this.container.appendChild(this.textCanvas)
    const ctx = this.textCanvas.getContext('2d')
    if (!ctx) throw new Error('2D context not available for text overlay')
    this.textCtx = ctx

    const gl = this.canvas.getContext('webgl', {
      antialias: true,
      alpha: true,
      premultipliedAlpha: false,
    })
    if (!gl) throw new Error('WebGL not supported')
    this.gl = gl

    this.quadBuffer = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, UNIT_QUAD, gl.STATIC_DRAW)

    this.resize()
    window.addEventListener('resize', this.onResize)
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.onResize)
      this.resizeObserver.observe(container)
    }

    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
    })

    this.compileShaders()
  }

  private compileShaders(): void {
    this.programs.set('rect', this.createProgram(RECT_VERT, RECT_FRAG))
    this.programs.set('circle', this.createProgram(RECT_VERT, CIRCLE_FRAG))
  }

  render(
    nodes: CanvasNode[],
    camera: CameraState,
    selection: SelectionState,
    guides: SnapGuide[],
    rubberBand: Rect | null = null,
  ): void {
    const gl = this.gl
    this.resize()
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)

    const bg = this.settings.backgroundColor
    gl.clearColor(bg.r, bg.g, bg.b, bg.a)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

    if (this.settings.gridEnabled) {
      this.drawGrid(camera)
    }

    const sorted = [...nodes].sort((a, b) => a.zIndex - b.zIndex)
    for (const node of sorted) {
      if (!node.visible) continue
      if (node.type === 'text') continue
      this.drawNode(node, camera)
    }

    if (selection.boundingBox) {
      this.drawSelectionBox(selection.boundingBox, camera)
      this.drawResizeHandles(selection.boundingBox, camera)
    }

    if (rubberBand) {
      this.drawRubberBand(rubberBand, camera)
    }

    for (const guide of guides) {
      this.drawGuide(guide, camera)
    }

    this.drawTextOverlay(nodes, camera)
  }

  private drawNode(node: CanvasNode, camera: CameraState): void {
    const gl = this.gl
    const programKey = node.type === 'ellipse' ? 'circle' : 'rect'
    const program = this.programs.get(programKey)!
    gl.useProgram(program)

    const matrix = worldToClipMatrix(
      node.x,
      node.y,
      node.width,
      node.height,
      camera,
      this.canvas.width,
      this.canvas.height,
    )
    const uMatrix = gl.getUniformLocation(program, 'u_matrix')!
    gl.uniformMatrix3fv(uMatrix, false, matrix)

    const uColor = gl.getUniformLocation(program, 'u_color')!
    gl.uniform4f(uColor, node.fill.r, node.fill.g, node.fill.b, node.fill.a)

    const uOpacity = gl.getUniformLocation(program, 'u_opacity')!
    gl.uniform1f(uOpacity, node.opacity)

    const aPos = gl.getAttribLocation(program, 'a_position')
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer)
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    gl.drawArrays(gl.TRIANGLES, 0, 6)
  }

  private drawGrid(camera: CameraState): void {
    const gl = this.gl
    const program = this.programs.get('rect')!
    gl.useProgram(program)

    const gridSize = this.settings.gridSize
    const cw = this.canvas.width
    const ch = this.canvas.height
    const worldLeft = camera.x
    const worldTop = camera.y
    const worldRight = camera.x + cw / camera.zoom
    const worldBottom = camera.y + ch / camera.zoom

    const startX = Math.floor(worldLeft / gridSize) * gridSize
    const startY = Math.floor(worldTop / gridSize) * gridSize

    const uColor = gl.getUniformLocation(program, 'u_color')!
    const uOpacity = gl.getUniformLocation(program, 'u_opacity')!
    const uMatrix = gl.getUniformLocation(program, 'u_matrix')!
    gl.uniform4f(uColor, 1, 1, 1, 0.06)
    gl.uniform1f(uOpacity, 1)

    const lineW = 1 / camera.zoom
    const aPos = gl.getAttribLocation(program, 'a_position')
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer)
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    for (let x = startX; x <= worldRight; x += gridSize) {
      const matrix = worldToClipMatrix(x, worldTop, lineW, worldBottom - worldTop, camera, cw, ch)
      gl.uniformMatrix3fv(uMatrix, false, matrix)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
    }
    for (let y = startY; y <= worldBottom; y += gridSize) {
      const matrix = worldToClipMatrix(worldLeft, y, worldRight - worldLeft, lineW, camera, cw, ch)
      gl.uniformMatrix3fv(uMatrix, false, matrix)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
    }
  }

  private drawSelectionBox(box: Rect, camera: CameraState): void {
    const gl = this.gl
    const program = this.programs.get('rect')!
    gl.useProgram(program)
    const uMatrix = gl.getUniformLocation(program, 'u_matrix')!
    const uColor = gl.getUniformLocation(program, 'u_color')!
    const uOpacity = gl.getUniformLocation(program, 'u_opacity')!
    gl.uniform4f(uColor, 0.2, 0.5, 1, 0.9)
    gl.uniform1f(uOpacity, 1)

    const pad = 2 / camera.zoom
    const matrix = worldToClipMatrix(
      box.x - pad,
      box.y - pad,
      box.width + pad * 2,
      box.height + pad * 2,
      camera,
      this.canvas.width,
      this.canvas.height,
    )
    gl.uniformMatrix3fv(uMatrix, false, matrix)

    const aPos = gl.getAttribLocation(program, 'a_position')
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer)
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.LINE_LOOP, 0, 4)
    gl.drawArrays(gl.TRIANGLES, 0, 6)
  }

  private drawResizeHandles(box: Rect, camera: CameraState): void {
    const gl = this.gl
    const program = this.programs.get('rect')!
    gl.useProgram(program)
    const handleSize = 8 / camera.zoom
    const positions = [
      { x: box.x, y: box.y },
      { x: box.x + box.width / 2, y: box.y },
      { x: box.x + box.width, y: box.y },
      { x: box.x, y: box.y + box.height / 2 },
      { x: box.x + box.width, y: box.y + box.height / 2 },
      { x: box.x, y: box.y + box.height },
      { x: box.x + box.width / 2, y: box.y + box.height },
      { x: box.x + box.width, y: box.y + box.height },
    ]

    const uMatrix = gl.getUniformLocation(program, 'u_matrix')!
    const uColor = gl.getUniformLocation(program, 'u_color')!
    const uOpacity = gl.getUniformLocation(program, 'u_opacity')!
    gl.uniform4f(uColor, 1, 1, 1, 1)
    gl.uniform1f(uOpacity, 1)

    const aPos = gl.getAttribLocation(program, 'a_position')
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer)
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    for (const p of positions) {
      const matrix = worldToClipMatrix(
        p.x - handleSize / 2,
        p.y - handleSize / 2,
        handleSize,
        handleSize,
        camera,
        this.canvas.width,
        this.canvas.height,
      )
      gl.uniformMatrix3fv(uMatrix, false, matrix)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
    }
  }

  private drawRubberBand(rect: Rect, camera: CameraState): void {
    const gl = this.gl
    const program = this.programs.get('rect')!
    gl.useProgram(program)
    const uMatrix = gl.getUniformLocation(program, 'u_matrix')!
    const uColor = gl.getUniformLocation(program, 'u_color')!
    const uOpacity = gl.getUniformLocation(program, 'u_opacity')!
    gl.uniform4f(uColor, 0.2, 0.5, 1, 0.15)
    gl.uniform1f(uOpacity, 1)

    const matrix = worldToClipMatrix(
      rect.x,
      rect.y,
      rect.width,
      rect.height,
      camera,
      this.canvas.width,
      this.canvas.height,
    )
    gl.uniformMatrix3fv(uMatrix, false, matrix)

    const aPos = gl.getAttribLocation(program, 'a_position')
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer)
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.TRIANGLES, 0, 6)
  }

  private drawGuide(guide: SnapGuide, camera: CameraState): void {
    const gl = this.gl
    const program = this.programs.get('rect')!
    gl.useProgram(program)
    const cw = this.canvas.width
    const ch = this.canvas.height
    const thickness = 1 / camera.zoom
    const span = 100000

    let x: number
    let y: number
    let w: number
    let h: number

    if (guide.type === 'vertical') {
      x = guide.position
      y = camera.y - span
      w = thickness
      h = span * 2
    } else {
      x = camera.x - span
      y = guide.position
      w = span * 2
      h = thickness
    }

    const uMatrix = gl.getUniformLocation(program, 'u_matrix')!
    const uColor = gl.getUniformLocation(program, 'u_color')!
    const uOpacity = gl.getUniformLocation(program, 'u_opacity')!
    gl.uniform4f(uColor, 1, 0.3, 0.5, 0.9)
    gl.uniform1f(uOpacity, 1)

    const matrix = worldToClipMatrix(x, y, w, h, camera, cw, ch)
    gl.uniformMatrix3fv(uMatrix, false, matrix)

    const aPos = gl.getAttribLocation(program, 'a_position')
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer)
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.TRIANGLES, 0, 6)
  }

  private drawTextOverlay(nodes: CanvasNode[], camera: CameraState): void {
    const dpr = this.settings.pixelRatio || 1
    const w = this.textCanvas.offsetWidth
    const h = this.textCanvas.offsetHeight
    this.textCanvas.width = w * dpr
    this.textCanvas.height = h * dpr
    this.textCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.textCtx.clearRect(0, 0, w, h)

    for (const node of nodes) {
      if (!node.visible || node.type !== 'text') continue
      const sx = (node.x - camera.x) * camera.zoom
      const sy = (node.y - camera.y) * camera.zoom
      const t = node
      this.textCtx.font = `${t.fontWeight} ${t.fontSize * camera.zoom}px ${t.fontFamily}`
      this.textCtx.fillStyle = rgbaToCss(t.color)
      this.textCtx.textAlign = t.textAlign
      this.textCtx.globalAlpha = node.opacity
      this.textCtx.fillText(t.content, sx, sy + t.fontSize * camera.zoom)
    }
    this.textCtx.globalAlpha = 1
  }

  private createProgram(vertSrc: string, fragSrc: string): WebGLProgram {
    const gl = this.gl
    const vert = gl.createShader(gl.VERTEX_SHADER)!
    gl.shaderSource(vert, vertSrc)
    gl.compileShader(vert)
    if (!gl.getShaderParameter(vert, gl.COMPILE_STATUS)) {
      throw new Error('Vert shader error: ' + gl.getShaderInfoLog(vert))
    }
    const frag = gl.createShader(gl.FRAGMENT_SHADER)!
    gl.shaderSource(frag, fragSrc)
    gl.compileShader(frag)
    if (!gl.getShaderParameter(frag, gl.COMPILE_STATUS)) {
      throw new Error('Frag shader error: ' + gl.getShaderInfoLog(frag))
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, vert)
    gl.attachShader(prog, frag)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error('Program link error: ' + gl.getProgramInfoLog(prog))
    }
    return prog
  }

  private resize(): void {
    const dpr = this.settings.pixelRatio || window.devicePixelRatio || 1
    const w = this.container.clientWidth
    const h = this.container.clientHeight
    if (w === 0 || h === 0) return
    this.canvas.width = w * dpr
    this.canvas.height = h * dpr
    this.canvas.style.width = `${w}px`
    this.canvas.style.height = `${h}px`
    this.textCanvas.style.width = `${w}px`
    this.textCanvas.style.height = `${h}px`
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResize)
    this.resizeObserver?.disconnect()
    this.programs.forEach((p) => this.gl.deleteProgram(p))
    this.gl.deleteBuffer(this.quadBuffer)
    this.canvas.remove()
    this.textCanvas.remove()
  }
}
