import { describe, expect, it } from 'vitest'
import { ChunkPos } from '../../src/core'

describe('ChunkPos', () => {
	it('long round trip', () => {
		for (const pos of [[0, 0], [3, 5], [3, -5], [-1, 5], [-100, -3], [-2147483648, 2147483647]] as ChunkPos[]) {
			expect(ChunkPos.fromLong(ChunkPos.toLong(pos))).toStrictEqual(pos)
		}
	})

	it('keeps z when x is negative', () => {
		expect(ChunkPos.asLong(-1, 5)).not.toEqual(ChunkPos.asLong(-1, 6))
		expect(ChunkPos.asLong(-1, 5)).toEqual(BigInt('25769803775'))
	})
})
