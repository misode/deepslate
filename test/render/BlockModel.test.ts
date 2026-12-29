import { describe, expect, it } from 'vitest'
import type { ModelVariant, TextureAtlasProvider, UV } from '../../src'
import { BlockModel, Cull } from '../../src'

describe('BlockModel', () => {
	const atlas: TextureAtlasProvider = {
		getTextureAtlas() { return new ImageData(0, 0) },
		getTextureUV() { return [0, 0, 1, 1] },
	}

	function createModel(uv?: UV, from: number[] = [0, 0, 0], to: number[] = [16, 16, 16], rotation?: 0 | 90 | 180 | 270) {
		const face = {
			texture: '#all',
			...(uv ? { uv } : {}),
			...(rotation ? { rotation } : {}),
		}
		return new BlockModel(undefined, { all: 'test:block' }, [{
			from,
			to,
			faces: {
				up: face,
				down: face,
				south: face,
				north: face,
				east: face,
				west: face,
			},
		}])
	}

	function getFaceUVs(model: BlockModel, variant?: ModelVariant) {
		const mesh = model.getMesh(atlas, Cull.none(), undefined, variant)
		return mesh.quads.map(q => ({
			texture: q.vertices().map(v => v.texture),
			limit: q.v1.textureLimit,
		}))
	}

	function uvlock(x: number, y: number, z = 0): ModelVariant {
		return { model: 'test:block', x, y, z, uvlock: true }
	}

	const FULL: UV = [0, 0, 16, 16]
	const DEFAULT = [[0, 1], [1, 1], [1, 0], [0, 0]]
	const CORNER_0 = [[0, 0], [0, 1], [1, 1], [1, 0]]
	const CORNER_1 = [[1, 1], [1, 0], [0, 0], [0, 1]]
	const FLIPPED = [[1, 0], [0, 0], [0, 1], [1, 1]]
	const FULL_LIMIT = [0, 0, 1, 1]

	it('keeps UVs when uvlock is disabled', () => {
		const model = createModel(FULL)
		const expected = [DEFAULT, DEFAULT, DEFAULT, DEFAULT, DEFAULT, DEFAULT].map(texture => ({ texture, limit: FULL_LIMIT }))
		expect(getFaceUVs(model)).toEqual(expected)
		expect(getFaceUVs(model, { model: 'test:block', x: 0, y: 90, uvlock: false })).toEqual(expected)
	})

	it('locks UVs on y rotation', () => {
		const model = createModel(FULL)
		expect(getFaceUVs(model, uvlock(0, 90))).toEqual([
			{ texture: CORNER_0, limit: FULL_LIMIT }, // up
			{ texture: CORNER_1, limit: FULL_LIMIT }, // down
			{ texture: DEFAULT, limit: FULL_LIMIT }, // south
			{ texture: DEFAULT, limit: FULL_LIMIT }, // north
			{ texture: DEFAULT, limit: FULL_LIMIT }, // east
			{ texture: DEFAULT, limit: FULL_LIMIT }, // west
		])
	})

	it('locks UVs on x rotation', () => {
		const model = createModel(FULL)
		expect(getFaceUVs(model, uvlock(90, 0))).toEqual([
			{ texture: FLIPPED, limit: FULL_LIMIT }, // up
			{ texture: DEFAULT, limit: FULL_LIMIT }, // down
			{ texture: DEFAULT, limit: FULL_LIMIT }, // south
			{ texture: FLIPPED, limit: FULL_LIMIT }, // north
			{ texture: CORNER_0, limit: FULL_LIMIT }, // east
			{ texture: CORNER_1, limit: FULL_LIMIT }, // west
		])
	})

	it('locks UVs on z rotation', () => {
		const model = createModel(FULL)
		expect(getFaceUVs(model, uvlock(0, 0, 90))).toEqual([
			{ texture: CORNER_0, limit: FULL_LIMIT }, // up
			{ texture: CORNER_0, limit: FULL_LIMIT }, // down
			{ texture: CORNER_0, limit: FULL_LIMIT }, // south
			{ texture: CORNER_1, limit: FULL_LIMIT }, // north
			{ texture: CORNER_0, limit: FULL_LIMIT }, // east
			{ texture: CORNER_0, limit: FULL_LIMIT }, // west
		])
	})

	it('locks UVs on combined rotations', () => {
		const model = createModel(FULL)
		expect(getFaceUVs(model, uvlock(180, 90))).toEqual([
			{ texture: CORNER_1, limit: FULL_LIMIT }, // up
			{ texture: CORNER_0, limit: FULL_LIMIT }, // down
			{ texture: FLIPPED, limit: FULL_LIMIT }, // south
			{ texture: FLIPPED, limit: FULL_LIMIT }, // north
			{ texture: FLIPPED, limit: FULL_LIMIT }, // east
			{ texture: FLIPPED, limit: FULL_LIMIT }, // west
		])
	})

	it('locks UVs for partial face rects', () => {
		const model = createModel([0, 0, 8, 8])
		expect(getFaceUVs(model, uvlock(0, 90))).toEqual([
			{
				texture: [[0.5, 0], [0.5, 0.5], [1, 0.5], [1, 0]],
				limit: [0.5, 0, 1, 0.5],
			},
			{
				texture: [[0.5, 1], [0.5, 0.5], [0, 0.5], [0, 1]],
				limit: [0, 0.5, 0.5, 1],
			},
			{
				texture: [[0, 0.5], [0.5, 0.5], [0.5, 0], [0, 0]],
				limit: [0, 0, 0.5, 0.5],
			},
			{
				texture: [[0, 0.5], [0.5, 0.5], [0.5, 0], [0, 0]],
				limit: [0, 0, 0.5, 0.5],
			},
			{
				texture: [[0, 0.5], [0.5, 0.5], [0.5, 0], [0, 0]],
				limit: [0, 0, 0.5, 0.5],
			},
			{
				texture: [[0, 0.5], [0.5, 0.5], [0.5, 0], [0, 0]],
				limit: [0, 0, 0.5, 0.5],
			},
		])
	})

	it('combines face rotation with uvlock', () => {
		const model = createModel(FULL, undefined, undefined, 90)
		const result = getFaceUVs(model, uvlock(0, 90))
		expect(result[0]).toEqual({ texture: DEFAULT, limit: FULL_LIMIT }) // up
		expect(result[1]).toEqual({ texture: FLIPPED, limit: FULL_LIMIT }) // down
	})

	it('rescales rotated elements based on their angle', () => {
		function upFaceWidth(angle: number, rescale: boolean) {
			const model = new BlockModel(undefined, { all: 'test:block' }, [{
				from: [0, 0, 0],
				to: [16, 16, 16],
				rotation: { origin: [8, 8, 8], axis: 'y', angle, rescale },
				faces: { up: { texture: '#all' } },
			}])
			const quad = model.getMesh(atlas, Cull.none()).quads[0]
			return quad.v1.pos.distance(quad.v2.pos)
		}

		const scale22_5 = 1 / Math.cos(22.5 * Math.PI / 180)
		expect(upFaceWidth(22.5, true)).toBeCloseTo(16 * scale22_5, 3)
		expect(upFaceWidth(22.5, false)).toBeCloseTo(16, 3)
		expect(upFaceWidth(45, true)).toBeCloseTo(16 * Math.SQRT2, 3)
		expect(upFaceWidth(0, true)).toBeCloseTo(16, 3)
	})

	it('uses default UVs', () => {
		const model = createModel(undefined, [2, 0, 4], [10, 12, 14])
		expect(getFaceUVs(model)).toEqual([
			{
				texture: [[0.125, 0.875], [0.625, 0.875], [0.625, 0.25], [0.125, 0.25]],
				limit: [0.125, 0.25, 0.625, 0.875],
			},
			{
				texture: [[0.125, 0.75], [0.625, 0.75], [0.625, 0.125], [0.125, 0.125]],
				limit: [0.125, 0.125, 0.625, 0.75],
			},
			{
				texture: [[0.125, 1], [0.625, 1], [0.625, 0.25], [0.125, 0.25]],
				limit: [0.125, 0.25, 0.625, 1],
			},
			{
				texture: [[0.375, 1], [0.875, 1], [0.875, 0.25], [0.375, 0.25]],
				limit: [0.375, 0.25, 0.875, 1],
			},
			{
				texture: [[0.125, 1], [0.75, 1], [0.75, 0.25], [0.125, 0.25]],
				limit: [0.125, 0.25, 0.75, 1],
			},
			{
				texture: [[0.25, 1], [0.875, 1], [0.875, 0.25], [0.25, 0.25]],
				limit: [0.25, 0.25, 0.875, 1],
			},
		])
	})
})
