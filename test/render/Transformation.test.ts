import { vec3 } from 'gl-matrix'
import { describe, expect, it } from 'vitest'
import { Transformation } from '../../src'

function apply(transformation: Transformation, point: [number, number, number]) {
	return vec3.transformMat4(vec3.create(), point, transformation.matrix)
}

describe('Transformation', () => {
	it('fromJson with transform and scale', () => {
		const transformation = Transformation.fromJson({ translation: [1, 2, 3], scale: [2, 2, 2] })
		const point = apply(transformation, [1, 0, 0])
		expect(point[0]).toBeCloseTo(18)
		expect(point[1]).toBeCloseTo(32)
		expect(point[2]).toBeCloseTo(48)
	})

	it('fromJson with scale and left_rotation', () => {
		const left = Transformation.fromJson({
			scale: [2, 1, 1],
			left_rotation: { angle: Math.PI / 2, axis: [0, 0, 1] },
		})
		const leftPoint = apply(left, [1, 0, 0])
		expect(leftPoint[0]).toBeCloseTo(0)
		expect(leftPoint[1]).toBeCloseTo(2)

		const right = Transformation.fromJson({
			scale: [2, 1, 1],
			right_rotation: { angle: Math.PI / 2, axis: [0, 0, 1] },
		})
		const rightPoint = apply(right, [1, 0, 0])
		expect(rightPoint[0]).toBeCloseTo(0)
		expect(rightPoint[1]).toBeCloseTo(1)

		const quaternion = Transformation.fromJson({
			left_rotation: [0, 0, Math.SQRT1_2, Math.SQRT1_2],
		})
		expect(apply(quaternion, [1, 0, 0])[1]).toBeCloseTo(1)
	})

	it('fromJson with matrix', () => {
		const transformation = Transformation.fromJson([
			2, 0, 0, 1,
			0, 2, 0, 2,
			0, 0, 2, 3,
			0, 0, 0, 1,
		])
		const point = apply(transformation, [1, 0, 0])
		expect(point[0]).toBeCloseTo(18)
		expect(point[1]).toBeCloseTo(32)
		expect(point[2]).toBeCloseTo(48)
	})

	it('compose', () => {
		const parent = Transformation.fromJson({ translation: [1, 0, 0] })
		const own = Transformation.fromJson({ translation: [0.5, 0, 0], scale: [2, 2, 2] })
		const combined = Transformation.compose(parent, own)
		expect(apply(combined, [0, 0, 0])[0]).toBeCloseTo(24)
		expect(apply(parent.compose(own), [0, 0, 0])[0]).toBeCloseTo(24)
	})
})
