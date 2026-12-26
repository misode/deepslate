import { describe, expect, it } from 'vitest'
import { NbtDouble, NbtTag } from '../../../src/nbt/index.js'

describe('NbtDouble', () => {
	it('toString', () => {
		const str = new NbtDouble(4).toString()
		expect(str).toEqual('4.0')

		const str2 = new NbtDouble(2.35).toString()
		expect(str2).toEqual('2.35')
	})

	it('toString can be parsed back', () => {
		for (const value of [0, 1, -0.5, 1e-7, -2e-17, 1.5e-7, 1e21, 1.5e300]) {
			const tag = new NbtDouble(value)
			expect(NbtTag.fromString(tag.toString())).toStrictEqual(tag)
		}
	})
})
