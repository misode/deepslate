import { mat4, vec3 } from 'gl-matrix'
import { describe, expect, it } from 'vitest'
import { BlockMath } from '../../src'

describe('BlockMath', () => {
	it('rotates around the block center in blockCenterToCorner', () => {
		const transform = mat4.rotateY(mat4.create(), mat4.create(), Math.PI)
		const point = vec3.transformMat4(vec3.create(), vec3.fromValues(0, 0, 0), BlockMath.blockCenterToCorner(transform))
		expect(point[0]).toBeCloseTo(16, 5)
		expect(point[1]).toBeCloseTo(0, 5)
		expect(point[2]).toBeCloseTo(16, 5)
	})

	it('rotates around the block corner in blockCornerToCenter', () => {
		const transform = mat4.rotateY(mat4.create(), mat4.create(), Math.PI)
		const point = vec3.transformMat4(vec3.create(), vec3.fromValues(8, 8, 8), BlockMath.blockCornerToCenter(transform))
		expect(point[0]).toBeCloseTo(-24, 5)
		expect(point[1]).toBeCloseTo(8, 5)
		expect(point[2]).toBeCloseTo(-24, 5)
	})

	it('blockCornerToCenter undoes blockCenterToCorner', () => {
		const transform = mat4.rotateY(mat4.create(), mat4.create(), Math.PI / 2)
		const roundtrip = BlockMath.blockCornerToCenter(BlockMath.blockCenterToCorner(transform))
		for (let i = 0; i < 16; i += 1) {
			expect(roundtrip[i]).toBeCloseTo(transform[i], 5)
		}
	})
})
