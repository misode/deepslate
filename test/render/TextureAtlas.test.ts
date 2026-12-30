import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Identifier } from '../../src'
import { TextureAtlas } from '../../src'

describe('TextureAtlas', () => {
	const drawCalls: unknown[][] = []
	const sizes = new Map<Blob, [number, number]>()

	beforeEach(() => {
		drawCalls.length = 0
		sizes.clear()
		const ctx = {
			fillStyle: '',
			fillRect() { /* noop */ },
			drawImage(...args: unknown[]) { drawCalls.push(args) },
			getImageData(_x: number, _y: number, w: number, h: number) {
				return { width: w, height: h }
			},
		}
		globalThis.document = {
			createElement: () => ({ width: 0, height: 0, getContext: () => ctx }),
		} as unknown as Document
		globalThis.createImageBitmap = async (blob: Blob) => {
			const [width, height] = sizes.get(blob) ?? [16, 16]
			return { width, height, close() { /* noop */ } } as unknown as ImageBitmap
		}
	})

	afterEach(() => {
		delete (globalThis as { document?: Document }).document
		delete (globalThis as { createImageBitmap?: unknown }).createImageBitmap
	})

	function blob(width: number, height: number): Blob {
		const result = { width, height } as unknown as Blob
		sizes.set(result, [width, height])
		return result
	}

	it('packs textures larger than 16px at native resolution', async () => {
		const atlas = await TextureAtlas.fromBlobs({
			'minecraft:small': blob(16, 16),
			'minecraft:large': blob(32, 32),
			'minecraft:animated': blob(16, 112),
		})
		// 3 textures -> 2x2 grid, largest frame is 32px -> 64x64 atlas with 32px cells
		expect(atlas.getTextureAtlas()).toMatchObject({ width: 64, height: 64 })
		expect(atlas.getTextureUV(Identifier.parse('minecraft:small'))).toEqual([0.5, 0, 0.75, 0.25])
		expect(atlas.getTextureUV(Identifier.parse('minecraft:large'))).toEqual([0, 0.5, 0.5, 1])
		// animation strips only use their first frame
		expect(atlas.getTextureUV(Identifier.parse('minecraft:animated'))).toEqual([0.5, 0.5, 0.75, 0.75])
		expect(drawCalls).toContainEqual([expect.anything(), 0, 0, 32, 32, 0, 32, 32, 32])
		expect(drawCalls).toContainEqual([expect.anything(), 0, 0, 16, 16, 32, 32, 16, 16])
	})
})
