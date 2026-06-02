import { describe, it, expect } from 'vitest'
import { SnapEngine } from '../src/interaction/SnapEngine'
import { SceneGraph } from '../src/scene/SceneGraph'
import { DEFAULT_SETTINGS } from '../src/types'

describe('SnapEngine', () => {
  it('snaps to grid', () => {
    const scene = new SceneGraph()
    const snap = new SnapEngine(scene, { ...DEFAULT_SETTINGS, snapToObjects: false })
    const result = snap.snapPoint({ x: 13, y: 27 }, [])
    expect(result.x).toBe(16)
    expect(result.y).toBe(24)
  })

  it('snaps to nearby node edges', () => {
    const scene = new SceneGraph()
    scene.add({
      id: 'a',
      type: 'rect',
      x: 100,
      y: 100,
      width: 50,
      height: 50,
      rotation: 0,
      zIndex: 1,
      visible: true,
      locked: false,
      name: 'a',
      fill: { r: 1, g: 0, b: 0, a: 1 },
      stroke: { r: 0, g: 0, b: 0, a: 0 },
      strokeWidth: 0,
      cornerRadius: 0,
      opacity: 1,
    })
    const snap = new SnapEngine(scene, {
      ...DEFAULT_SETTINGS,
      snapToGrid: false,
      snapToObjects: true,
      snapThreshold: 8,
    })
    const result = snap.snapPoint({ x: 103, y: 200 }, [])
    expect(result.x).toBe(100)
    expect(snap.getGuides().some((g) => g.type === 'vertical')).toBe(true)
  })
})
