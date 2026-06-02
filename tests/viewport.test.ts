import { describe, it, expect, beforeEach } from 'vitest'
import { Viewport } from '../src/viewport/Viewport'

describe('Viewport', () => {
  let container: HTMLDivElement
  let vp: Viewport

  beforeEach(() => {
    container = document.createElement('div')
    Object.defineProperty(container, 'offsetWidth', { value: 800, configurable: true })
    Object.defineProperty(container, 'offsetHeight', { value: 600, configurable: true })
    vp = new Viewport(container)
  })

  it('screen to world round trips', () => {
    const world = { x: 300, y: 200 }
    const screen = vp.worldToScreen(world)
    const back = vp.screenToWorld(screen)
    expect(back.x).toBeCloseTo(world.x)
    expect(back.y).toBeCloseTo(world.y)
  })

  it('zoom clamps to min/max', () => {
    vp.setZoom(999)
    expect(vp.getCamera().zoom).toBe(256)
    vp.setZoom(0.001)
    expect(vp.getCamera().zoom).toBe(0.02)
  })

  it('pan moves camera', () => {
    const before = vp.getCamera()
    vp.pan(100, 0)
    expect(vp.getCamera().x).not.toBe(before.x)
  })
})
