/** Reusable unit quad for batched rect draws. */
export const UNIT_QUAD = new Float32Array([
  0, 0, 1, 0, 0, 1,
  0, 1, 1, 0, 1, 1,
])

export class RenderBatch {
  private vertexCount = 0

  reset(): void {
    this.vertexCount = 0
  }

  addQuad(): void {
    this.vertexCount += 6
  }

  getVertexCount(): number {
    return this.vertexCount
  }
}
