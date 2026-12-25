import { describe, expect, it } from 'vitest'
import { NbtString, RawDataInput, RawDataOutput } from '../../../src/nbt/index.js'

describe('NbtString', () => {
	it('toBytes', () => {
		const output = new RawDataOutput()
		new NbtString('foo').toBytes(output)
		expect(output.getData()).toEqual(new Uint8Array([0, 3, 102, 111, 111]))
	})

	it('fromBytes', () => {
		const input = new RawDataInput([0, 3, 102, 111, 111])
		const string = NbtString.fromBytes(input)
		expect(string).toEqual(new NbtString('foo'))
	})

	it.each([
		[32767, false],
		[32768, false],
		[65535, false],
		[32768, true],
		[65535, true],
	])('toBytes/fromBytes (length %i, little endian %s)', (length, littleEndian) => {
		const string = new NbtString('a'.repeat(length))
		const output = new RawDataOutput({ littleEndian })
		string.toBytes(output)
		const input = new RawDataInput(output.getData(), { littleEndian })
		expect(NbtString.fromBytes(input).getAsString()).toEqual(string.getAsString())
		expect(input.offset).toEqual(length + 2)
	})
})
