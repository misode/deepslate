import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Holder } from '../../src/core/Holder.js'
import { Identifier } from '../../src/core/Identifier.js'
import { CubicSpline, NormalNoise, Vector } from '../../src/math/index.js'
import { DensityFunction as DF, NoiseGeneratorSettings, NoiseRouter, WorldgenRegistries } from '../../src/worldgen/index.js'
import { RandomState } from '../../src/worldgen/RandomState.js'

describe('DensityFunction', () => {
	const ContextA = DF.context(1, 2, 3)
	const ContextB = DF.context(2, 3, 4)
	const ContextC = DF.context(12, -30, 1)

	const SHIFT = Holder.reference(WorldgenRegistries.NOISE, Identifier.create('offset'))
	const EROSION = Holder.reference(WorldgenRegistries.NOISE, Identifier.create('erosion'))

	const wrap = (fn: DF) => {
		const settings = NoiseGeneratorSettings.create({
			noise: { minY: -64, height: 384 },
			noiseRouter: NoiseRouter.create({
				finalDensity: fn,
			}),
		})
		const randomState = new RandomState(settings, BigInt(123))
		return randomState.router.finalDensity
	}

	const reference = (id: string) => new DF.HolderHolder(Holder.reference(WorldgenRegistries.DENSITY_FUNCTION, Identifier.create(id)))

	beforeEach(() => {
		WorldgenRegistries.NOISE.register(Identifier.create('offset'), new NormalNoise(0.9381732587751005, -3, 4, 'enabled', [1, 1, 1, 0]))
		WorldgenRegistries.NOISE.register(Identifier.create('erosion'), new NormalNoise(1.063180125160734, -9, 5, 'enabled', [1, 1, 0, 1, 1]))
	})

	afterEach(() => {
		WorldgenRegistries.NOISE.clear()
		WorldgenRegistries.DENSITY_FUNCTION.clear()
	})

	it('Constant', () => {
		const fn: DF = new DF.Constant(5)
		expect(fn.compute(ContextA)).toEqual(5)
		expect(fn.compute(ContextB)).toEqual(5)
	})

	it('Noise', () => {
		const fn = wrap(new DF.NoiseFunction(SHIFT, 1, 1, DF.Constant.ZERO, DF.Constant.ZERO,  DF.Constant.ZERO))
		expect(fn.compute(ContextA)).toBeCloseTo(0.3004295819443726)
		expect(fn.compute(ContextB)).toBeCloseTo(0.3085235014681946)
		expect(fn.compute(ContextC)).toBeCloseTo(-0.43773259014323784)
	})

	it('Clamp', () => {
		const fn = wrap(new DF.Clamp(new DF.Gradient('y', 'clamp_to_edge', 0, 128, 0, 128), 2, 5))
		expect(fn.compute(DF.context(0, 0, 0))).toEqual(2)
		expect(fn.compute(DF.context(0, 3, 0))).toEqual(3)
		expect(fn.compute(DF.context(0, 7, 0))).toEqual(5)
	})

	it('Abs', () => {
		const fn1 = wrap(new DF.Unary('abs', new DF.Constant(2)))
		expect(fn1.compute(ContextA)).toEqual(2)
		const fn2 = wrap(new DF.Unary('abs', new DF.Constant(-3)))
		expect(fn2.compute(ContextA)).toEqual(3)
	})

	it('Square', () => {
		const fn1 = wrap(new DF.Unary('square', new DF.Constant(2)))
		expect(fn1.compute(ContextA)).toEqual(4)
		const fn2 = wrap(new DF.Unary('square', new DF.Constant(-3)))
		expect(fn2.compute(ContextA)).toEqual(9)
	})

	it('Cube', () => {
		const fn1 = wrap(new DF.Unary('cube', new DF.Constant(2)))
		expect(fn1.compute(ContextA)).toEqual(8)
		const fn2 = wrap(new DF.Unary('cube', new DF.Constant(-3)))
		expect(fn2.compute(ContextA)).toEqual(-27)
	})

	it('Half negative', () => {
		const fn1 = wrap(new DF.Unary('half_negative', new DF.Constant(2)))
		expect(fn1.compute(ContextA)).toEqual(2)
		const fn2 = wrap(new DF.Unary('half_negative', new DF.Constant(-3)))
		expect(fn2.compute(ContextA)).toEqual(-1.5)
	})

	it('Quarter negative', () => {
		const fn1 = wrap(new DF.Unary('quarter_negative', new DF.Constant(2)))
		expect(fn1.compute(ContextA)).toEqual(2)
		const fn2 = wrap(new DF.Unary('quarter_negative', new DF.Constant(-3)))
		expect(fn2.compute(ContextA)).toEqual(-0.75)
	})

	it('Squeeze', () => {
		const fn1 = wrap(new DF.Unary('squeeze', new DF.Constant(2)))
		expect(fn1.compute(ContextA)).toEqual(0.4583333333333333)
		const fn2 = wrap(new DF.Unary('squeeze', new DF.Constant(0.5)))
		expect(fn2.compute(ContextA)).toEqual(0.24479166666666666)
		const fn3 = wrap(new DF.Unary('squeeze', new DF.Constant(-0.7)))
		expect(fn3.compute(ContextA)).toEqual(-0.33570833333333333)
	})

	it('Reciprocal', () => {
		const fn1 = wrap(new DF.Unary('reciprocal', new DF.Constant(2)))
		expect(fn1.compute(ContextA)).toEqual(0.5)
		const fn2 = wrap(new DF.Unary('reciprocal', new DF.Constant(0)))
		expect(fn2.compute(ContextA)).toEqual(Number.POSITIVE_INFINITY)
	})

	it('Add', () => {
		const fn1 = wrap(new DF.Binary('add', new DF.Constant(2), new DF.Constant(3)))
		expect(fn1.compute(ContextA)).toEqual(5)
		const fn2 = wrap(new DF.Binary('add', new DF.NoiseFunction(SHIFT, 16, 1, DF.Constant.ZERO, DF.Constant.ZERO,  DF.Constant.ZERO), new DF.Constant(2)))
		expect(fn2.compute(ContextA)).toEqual(1.9594976210617139)
		expect(fn2.compute(ContextB)).toEqual(1.9887069396954864)
		expect(fn2.compute(ContextC)).toEqual(1.6672203651115742)
	})

	it('Mul', () => {
		const fn1 = wrap(new DF.Binary('mul', new DF.Constant(2), new DF.Constant(3)))
		expect(fn1.compute(ContextA)).toEqual(6)
		const fn2 = wrap(new DF.Binary('mul', new DF.NoiseFunction(SHIFT, 16, 1, DF.Constant.ZERO, DF.Constant.ZERO,  DF.Constant.ZERO), new DF.Constant(20)))
		expect(fn2.compute(ContextA)).toBeCloseTo(-0.8100475787657212)
		expect(fn2.compute(ContextB)).toBeCloseTo(-0.2258612060902705)
		expect(fn2.compute(ContextC)).toBeCloseTo(-6.655592697768515)
		const fn3 = wrap(new DF.Binary('mul', DF.Constant.ZERO, new DF.Constant(3)))
		expect(fn3.compute(ContextA)).toEqual(0)
	})

	it('Mul 0*Infinity+5', () => {
		const fn = wrap(new DF.Binary('add', new DF.Binary('mul', DF.Constant.ZERO, new DF.Unary('reciprocal', DF.Constant.ZERO)), new DF.Constant(5)))
		expect(fn.compute(ContextA)).toEqual(Number.NaN)
	})

	it('Min', () => {
		const fn1 = wrap(new DF.Binary('min', new DF.Constant(2), new DF.Constant(3)))
		expect(fn1.compute(ContextA)).toEqual(2)
		const fn2 = wrap(new DF.Binary('min', new DF.NoiseFunction(SHIFT, 16, 1, DF.Constant.ZERO, DF.Constant.ZERO,  DF.Constant.ZERO), new DF.Constant(-0.3)))
		expect(fn2.compute(ContextA)).toEqual(-0.3)
		expect(fn2.compute(ContextB)).toEqual(-0.3)
		expect(fn2.compute(ContextC)).toBeCloseTo(-0.33277963488842577)
	})

	it('Min with a range choice', () => {
		const y = new DF.Gradient('y', 'clamp_to_edge', -64, 64, -64, 64)
		const choice = (fn: DF) => new DF.RangeChoice(y, 0, 64, fn, new DF.Constant(4096))
		const fn1 = wrap(new DF.Binary('min', new DF.Constant(10), choice(new DF.Unary('negate', y))))
		expect(fn1.compute(DF.context(0, 5, 0))).toEqual(-5)
		expect(fn1.compute(DF.context(0, -5, 0))).toEqual(10)
		const fn2 = wrap(new DF.Binary('min', new DF.Constant(10), choice(new DF.Unary('reciprocal', y))))
		expect(fn2.compute(DF.context(0, 5, 0))).toEqual(0.2)
		expect(fn2.compute(DF.context(0, -5, 0))).toEqual(10)
	})

	it('Max', () => {
		const fn1 = wrap(new DF.Binary('max', new DF.Constant(2), new DF.Constant(3)))
		expect(fn1.compute(ContextA)).toEqual(3)
		const fn2 = wrap(new DF.Binary('max', new DF.NoiseFunction(SHIFT, 16, 1, DF.Constant.ZERO, DF.Constant.ZERO,  DF.Constant.ZERO), new DF.Constant(-0.3)))
		expect(fn2.compute(ContextA)).toBeCloseTo(-0.04050237893828606)
		expect(fn2.compute(ContextB)).toBeCloseTo(-0.011293060304513524)
		expect(fn2.compute(ContextC)).toEqual(-0.3)
	})

	it('Spline', () => {
		const fn1 = wrap(new DF.Spline(new CubicSpline.Constant(0.8)))
		expect(fn1.compute(ContextA)).toEqual(0.8)
		const spline = new CubicSpline.MultiPoint(new DF.Gradient('y', 'clamp_to_edge', 0, 128, 0, 128))
			.addPoint(0, 1)
			.addPoint(5, 0.2)
			.addPoint(20, 0.7)
		const fn2 = wrap(new DF.Spline(spline))
		expect(fn2.compute(DF.context(0, 0, 0))).toBeCloseTo(1)
		expect(fn2.compute(DF.context(0, 3.2, 0))).toBeCloseTo(0.4363904)
		expect(fn2.compute(DF.context(0, 5, 0))).toBeCloseTo(0.2)
		expect(fn2.compute(DF.context(0, 11, 0))).toBeCloseTo(0.376)
		expect(fn2.compute(DF.context(0, 20, 0))).toBeCloseTo(0.7)
		expect(fn2.compute(DF.context(0, 25, 0))).toBeCloseTo(0.7)
	})

	it('Slice', () => {
		const fn1 = wrap(new DF.Slice('x', 20, new DF.Gradient('x', 'clamp_to_edge', 128, -128, 128, -128)))
		expect(fn1.compute(ContextA)).toEqual(20)
		const fn2 = wrap(new DF.Slice('y', 20, new DF.Gradient('y', 'clamp_to_edge', 128, -128, 128, -128)))
		expect(fn2.compute(ContextA)).toEqual(20)
		const fn3 = wrap(new DF.Slice('z', 20, new DF.Gradient('z', 'clamp_to_edge', 128, -128, 128, -128)))
		expect(fn3.compute(ContextA)).toEqual(20)
		const fn4 = wrap(new DF.Slice('x', 0, new DF.Gradient('y', 'clamp_to_edge', 128, -128, 128, -128)))
		expect(fn4.compute(ContextA)).toEqual(2)
		expect(fn4.compute(ContextB)).toEqual(3)
	})


	it('FindTopSurface', () => {
		const fn1 = wrap(new DF.FindTopSurface(new DF.Gradient('y', 'clamp_to_edge', 128, -128, -1, 1), new DF.Constant(128), -128, 1))
		expect(fn1.compute(ContextA)).toEqual(-1)
		const fn2 = wrap(new DF.FindTopSurface(new DF.Gradient('y', 'clamp_to_edge', 128, -128, -1, 1), new DF.Constant(-20), -128, 1))
		expect(fn2.compute(ContextA)).toEqual(-20)
		const fn3 = wrap(new DF.FindTopSurface(new DF.Gradient('y', 'clamp_to_edge', 128, -128, -1, 1), new DF.Constant(50), 128, 1))
		expect(fn3.compute(ContextA)).toEqual(128)
	})

	it('IntervalSelect', () => {
		const fn1 = wrap(new DF.IntervalSelect(new DF.Gradient('y', 'clamp_to_edge', 0, 128, 0, 128), [4, 7, 15], [new DF.Constant(-1), new DF.Constant(0), new DF.Constant(1), new DF.Constant(2)]))
		expect(fn1.compute(DF.context(0, 0, 0))).toEqual(-1)
		expect(fn1.compute(DF.context(0, 3, 0))).toEqual(-1)
		expect(fn1.compute(DF.context(0, 4, 0))).toEqual(0)
		expect(fn1.compute(DF.context(0, 6, 0))).toEqual(0)
		expect(fn1.compute(DF.context(0, 12, 0))).toEqual(1)
		expect(fn1.compute(DF.context(0, 18, 0))).toEqual(2)
		const fn2 = new DF.IntervalSelect(DF.Constant.ZERO, [], [])
		expect(fn2.compute(ContextA)).toEqual(0)
	})

	it('Gradient', () => {
		const fn1 = wrap(new DF.Gradient('y', 'clamp_to_edge', 0, 128, 0, 128))
		expect(fn1.compute(DF.context(0, -5, 0))).toEqual(0)
		expect(fn1.compute(DF.context(0, 0, 0))).toEqual(0)
		expect(fn1.compute(DF.context(0, 4, 0))).toEqual(4)
		expect(fn1.compute(DF.context(0, 127, 0))).toEqual(127)
		expect(fn1.compute(DF.context(0, 128, 0))).toEqual(128)
		expect(fn1.compute(DF.context(0, 129, 0))).toEqual(128)
		const fn2 = wrap(new DF.Gradient('y', 'clamp_to_edge', -64, 320, 1.5, -1.5))
		expect(fn2.compute(DF.context(0, -70, 0))).toEqual(1.5)
		expect(fn2.compute(DF.context(0, -25, 0))).toEqual(1.1953125)
		expect(fn2.compute(DF.context(0, 75, 0))).toEqual(0.4140625)
		expect(fn2.compute(DF.context(0, 137, 0))).toEqual(-0.0703125)
		expect(fn2.compute(DF.context(0, 256, 0))).toEqual(-1)
		expect(fn2.compute(DF.context(0, 335, 0))).toEqual(-1.5)
	})

	it('Gradient with vertical anchors', () => {
		const fn = wrap(DF.fromJson({
			type: 'minecraft:gradient',
			axis: 'y',
			from_coordinate: { above_bottom: 0 },
			to_coordinate: { below_top: 0 },
			from_value: 0,
			to_value: 1,
		}))
		expect(fn.compute(DF.context(0, -64, 0))).toEqual(0)
		expect(fn.compute(DF.context(0, 319, 0))).toEqual(1)
		expect(fn.compute(DF.context(0, 0, 0))).toBeCloseTo(64 / 383)
		const unresolved = DF.fromJson({
			type: 'minecraft:gradient',
			axis: 'y',
			from_coordinate: { above_bottom: 0 },
			to_coordinate: { below_top: 0 },
		})
		expect(() => unresolved.compute(DF.context(0, 0, 0))).not.toThrow()
		const numeric = wrap(DF.fromJson({
			type: 'minecraft:gradient',
			axis: 'y',
			tiling: 'clamp_to_edge',
			from_coordinate: 0,
			to_coordinate: 128,
			from_value: 0,
			to_value: 128,
		}))
		expect(numeric.compute(DF.context(0, 4, 0))).toEqual(4)
	})

	it('DomainWarp', () => {
		const input = new DF.DistanceToPoint(new Vector(0, 0, 0), 'manhattan')
		const fn = wrap(new DF.DomainWarp(input, new DF.Constant(2.9), new DF.Constant(-3.7), new DF.Constant(4.8)))
		expect(fn.compute(DF.context(10, 20, 30))).toEqual(12 + 17 + 34)
		expect(fn.range().min).toEqual(input.range().min)
		expect(fn.range().max).toEqual(input.range().max)
		const parsed = wrap(DF.fromJson({
			type: 'minecraft:domain_warp',
			input: {
				type: 'minecraft:gradient',
				axis: 'x',
				from_coordinate: 0,
				to_coordinate: 100,
				from_value: 0,
				to_value: 100,
			},
			offset_x: 2.9,
			offset_y: -10,
			offset_z: 20,
		}))
		expect(parsed.compute(DF.context(10, 20, 30))).toEqual(12)
	})

	it('Interpolated', () => {
		const fn = wrap(DF.fromJson({
			type: 'minecraft:interpolated',
			argument: {
				type: 'minecraft:gradient',
				axis: 'y',
				from_coordinate: -8,
				to_coordinate: 8,
				from_value: -8,
				to_value: 8,
			},
			cell_size_xz: 2,
			cell_size_y: 4,
		}))
		expect(fn.compute(DF.context(0, 2, 0))).toEqual(2)
		expect(fn.compute(DF.context(0, -2, 0))).toEqual(-2)
		expect(fn.compute(DF.context(0, -4, 0))).toEqual(-4)
	})

	it('Upscale', () => {
		const y = new DF.Gradient('y', 'clamp_to_edge', -100, 100, -100, 100)
		const input = new DF.Unary('square', y)
		const nearest = (cellSize = 1): DF.UpscaleAxis => ({ mode: 'nearest_neighbor', cellSize })
		const upscale = (mode: DF.UpscaleAxis['mode']) => wrap(new DF.Upscale(
			input,
			nearest(),
			{ mode, cellSize: 4 },
			nearest(),
		))
		expect(upscale('nearest_neighbor').compute(DF.context(0, 2, 0))).toEqual(0)
		expect(upscale('interpolate_linear').compute(DF.context(0, 2, 0))).toEqual(8)
		expect(upscale('interpolate_cosine').compute(DF.context(0, 2, 0))).toBeCloseTo(8)
		expect(upscale('interpolate_cubic').compute(DF.context(0, 2, 0))).toBeCloseTo(4)
		expect(upscale('b_spline_cubic').compute(DF.context(0, 2, 0))).toBeCloseTo(448 / 48)
		expect(upscale('interpolate_linear').compute(DF.context(0, -2, 0))).toEqual(8)
		const parsed = wrap(DF.fromJson({
			type: 'minecraft:upscale',
			input: { type: 'minecraft:constant', argument: 2 },
			x: { mode: 'nearest_neighbor', cell_size: 2 },
			y: { mode: 'interpolate_linear', cell_size: 4 },
			z: { mode: 'b_spline_cubic', cell_size: 2 },
		}))
		expect(parsed.compute(DF.context(1, 2, 3))).toBeCloseTo(2)
		const range = new DF.Upscale(DF.Constant.ONE, nearest(), { mode: 'interpolate_cubic', cellSize: 4 }, nearest()).range()
		expect(range.min).toBeCloseTo(1)
		expect(range.max).toBeCloseTo(1)
	})

	it('Cache', () => {
		const input = new DF.Unary('square', new DF.Gradient('y', 'clamp_to_edge', 0, 128, 0, 128))
		const compute = vi.spyOn(input, 'compute')
		const fn = new DF.Cache(input)

		expect(fn.compute(ContextA)).toEqual(4)
		expect(fn.compute(DF.context(1, 2, 3))).toEqual(4)
		expect(compute).toHaveBeenCalledTimes(1)

		expect(fn.compute(ContextB)).toEqual(9)
		expect(fn.compute(ContextB)).toEqual(9)
		expect(fn.compute(ContextA)).toEqual(4)
		expect(compute).toHaveBeenCalledTimes(3)
	})

	it('Shared references', () => {
		const shared = new DF.Cache(new DF.Gradient('y', 'clamp_to_edge', 0, 128, 0, 128))
		const nested = new DF.Lerp(new DF.Constant(0.5), reference('shared'), reference('shared'))
		const mapShared = vi.spyOn(shared, 'mapChildren')
		const mapNested = vi.spyOn(nested, 'mapChildren')
		WorldgenRegistries.DENSITY_FUNCTION.register(Identifier.create('shared'), shared)
		WorldgenRegistries.DENSITY_FUNCTION.register(Identifier.create('nested'), nested)

		const settings = NoiseGeneratorSettings.create({
			noiseRouter: NoiseRouter.create({
				continents: reference('shared'),
				finalDensity: new DF.HolderHolder(Holder.direct(new DF.Binary('sub', reference('nested'), reference('nested')))),
			}),
		})
		const { router } = new RandomState(settings, BigInt(123))

		const finalDensity = router.finalDensity as DF.Binary
		expect(finalDensity.left).toBe(finalDensity.right)
		const lerp = finalDensity.left as DF.Lerp
		expect(lerp.first).toBe(lerp.second)
		expect(lerp.first).toBe(router.continents)
		expect(mapShared).toHaveBeenCalledTimes(1)
		expect(mapNested).toHaveBeenCalledTimes(1)
		expect(lerp.compute(DF.context(0, 7, 0))).toEqual(7)
	})

	it('mapAll visits inside references', () => {
		WorldgenRegistries.DENSITY_FUNCTION.register(Identifier.create('two'), new DF.Unary('square', new DF.Constant(2)))
		const visitor: DF.Visitor = {
			apply: fn => fn instanceof DF.Constant ? new DF.Constant(fn.value + 1) : fn,
		}
		expect(reference('two').mapAll(visitor).compute(ContextA)).toEqual(9)
	})
})
