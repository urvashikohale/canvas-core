import type { CameraState, Vec2 } from '../types'

/** World ↔ screen coordinate transforms for a given camera. */
export class Camera {
  static screenToWorld(screen: Vec2, camera: CameraState): Vec2 {
    return {
      x: screen.x / camera.zoom + camera.x,
      y: screen.y / camera.zoom + camera.y,
    }
  }

  static worldToScreen(world: Vec2, camera: CameraState): Vec2 {
    return {
      x: (world.x - camera.x) * camera.zoom,
      y: (world.y - camera.y) * camera.zoom,
    }
  }
}
