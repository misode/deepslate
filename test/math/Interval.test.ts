import { describe, expect, it } from 'vitest'
import { Interval } from '../../src/math/index.js'

describe('Interval', () => {
	it('sub', () => {
		expect(Interval.sub(Interval.of(1, 5), Interval.of(2, 3))).toEqual(Interval.of(-2, 3))
		expect(Interval.sub(Interval.ofExact(0), Interval.of(2, 3))).toEqual(Interval.of(-3, -2))
		expect(Interval.sub(Interval.INFINITE, Interval.INFINITE)).toEqual(Interval.INFINITE)
	})

	it('min', () => {
		expect(Interval.min(Interval.of(0, 5), Interval.of(-2, 3))).toEqual(Interval.of(-2, 3))
		expect(Interval.min(Interval.of(-2, 3), Interval.of(0, 5))).toEqual(Interval.of(-2, 3))
		expect(Interval.min(Interval.of(4, 5), Interval.of(1, 2))).toEqual(Interval.of(1, 2))
	})

	it('max', () => {
		expect(Interval.max(Interval.of(-2, 3), Interval.of(0, 5))).toEqual(Interval.of(0, 5))
		expect(Interval.max(Interval.of(0, 5), Interval.of(-2, 3))).toEqual(Interval.of(0, 5))
		expect(Interval.max(Interval.of(1, 2), Interval.of(4, 5))).toEqual(Interval.of(4, 5))
	})

	it('reciprocal', () => {
		expect(Interval.reciprocal(Interval.of(2, 4))).toEqual(Interval.of(0.25, 0.5))
		expect(Interval.reciprocal(Interval.of(-4, -2))).toEqual(Interval.of(-0.5, -0.25))
		expect(Interval.reciprocal(Interval.of(-1, 1))).toEqual(Interval.INFINITE)
		expect(Interval.reciprocal(Interval.of(0, 4))).toEqual(Interval.of(0.25, Infinity))
		expect(Interval.reciprocal(Interval.of(-4, 0))).toEqual(Interval.of(-Infinity, -0.25))
		expect(Interval.reciprocal(Interval.ofExact(0))).toEqual(Interval.NaI)
	})

	it('log', () => {
		expect(Interval.log(Interval.of(-1, 1))).toEqual(Interval.of(-Infinity, 0))
	})
})
