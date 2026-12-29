import type { ReadonlyVec3 } from 'gl-matrix'
import { glMatrix, mat3, mat4, vec3 } from 'gl-matrix'
import { Direction, Identifier } from '../core/index.js'
import { Vector } from '../math/index.js'
import type { Color } from '../util/index.js'
import type { ModelVariant } from './BlockDefinition.js'
import { BlockMath } from './BlockMath.js'
import type { Cull } from './Cull.js'
import { Mesh } from './Mesh.js'
import { Quad } from './Quad.js'
import type { TextureAtlasProvider, UV } from './TextureAtlas.js'

type Axis = 'x' | 'y' | 'z'

export type Display = 'thirdperson_righthand' | 'thirdperson_lefthand' | 'firstperson_righthand' | 'firstperson_lefthand' | 'gui' | 'head' | 'ground' | 'fixed' | 'none'

type BlockModelFace = {
	texture: string,
	uv?: UV,
	cullface?: Direction,
	rotation?: 0 | 90 | 180 | 270,
	tintindex?: number,
}

export type BlockModelElement = {
	from: number[],
	to: number[],
	rotation?: {
		origin: [number, number, number],
		axis: Axis,
		angle: number,
		rescale?: boolean,
	},
	faces?: {
		[key in Direction]?: BlockModelFace
	},
}

type BlockModelDisplay = {
	[key in Display]?: {
		rotation?: [number, number, number],
		translation?: [number, number, number],
		scale?: [number, number, number],
	}
}

type BlockModelGuiLight = 'front' | 'side'

type UVLocks = Partial<Record<Direction, mat3>>

export interface BlockModelProvider {
	getBlockModel(id: Identifier): BlockModel | null
}

export class BlockModel {
	private static readonly BUILTIN_GENERATED = Identifier.create('builtin/generated')
	private static readonly GENERATED_LAYERS = ['layer0', 'layer1', 'layer2', 'layer3', 'layer4']
	private static readonly FACE_ROTATIONS = {
		0: [0, 3, 2, 3, 2, 1, 0, 1],
		90: [2, 3, 2, 1, 0, 1, 0, 3],
		180: [2, 1, 0, 1, 0, 3, 2, 3],
		270: [0, 1, 0, 3, 2, 3, 2, 1],
	}
	private static readonly AXES: {[key in Axis] : ReadonlyVec3} = {
		x: [1, 0, 0],
		y: [0, 1, 0],
		z: [0, 0, 1],
	}
	private static readonly IDENTITY_MAT3 = mat3.create()

	private generationMarker = false

	constructor(
		private parent: Identifier | undefined,
		private textures: { [key: string]: string | { sprite: string } } | undefined,
		private elements: BlockModelElement[] | undefined,
		private display?: BlockModelDisplay | undefined,
		private guiLight?: BlockModelGuiLight | undefined,
	) {}

	public getDisplayTransform(display: Display) {
		const transform = this.display?.[display]
		const t = mat4.create()
		if (transform?.translation) {
			mat4.translate(t, t, transform.translation)
		}
		if (transform?.rotation) {
			mat4.rotateX(t, t, transform.rotation[0] * Math.PI/180)
			mat4.rotateY(t, t, transform.rotation[1] * Math.PI/180)
			mat4.rotateZ(t, t, -transform.rotation[2] * Math.PI/180)
		}
		if (transform?.scale) {
			mat4.scale(t, t, transform.scale)
		}
		return BlockMath.blockCenterToCorner(t)
	}

	public getMesh(atlas: TextureAtlasProvider, cull: Cull, tint?: Color | ((index: number) => Color), variant?: ModelVariant) {
		const mesh = new Mesh()
		const getTint = (index?: number): Color => {
			if (tint === undefined) return [1, 1, 1]
			if (index === undefined || index < 0) return [1, 1, 1]
			if (typeof tint === 'function') return tint(index)
			return tint
		}
		const uvLocks = variant?.uvlock ? BlockModel.getUVLocks(variant.x ?? 0, variant.y ?? 0, variant.z ?? 0) : undefined
		for (const e of this.elements ?? []) {
			mesh.merge(this.getElementMesh(e, atlas, cull, getTint, uvLocks))
		}
		return mesh
	}

	public getElementMesh(e: BlockModelElement, atlas: TextureAtlasProvider, cull: Cull, getTint: (index?: number) => Color, uvLocks?: UVLocks) {
		const mesh = new Mesh()
		const [x0, y0, z0] = e.from
		const [x1, y1, z1] = e.to

		const addFace = (face: BlockModelFace, direction: Direction, uv: UV, pos: number[]) => {
			const quad = Quad.fromPoints(
				new Vector(pos[0], pos[1], pos[2]),
				new Vector(pos[3], pos[4], pos[5]),
				new Vector(pos[6], pos[7], pos[8]),
				new Vector(pos[9], pos[10], pos[11]))

			const tint = getTint(face.tintindex)
			quad.setColor(tint)

			const [u0, v0, u1, v1] = atlas.getTextureUV(this.getTexture(face.texture))
			const rawUv: UV = [
				(face.uv?.[0] ?? uv[0]) / 16,
				(face.uv?.[1] ?? uv[1]) / 16,
				(face.uv?.[2] ?? uv[2]) / 16,
				(face.uv?.[3] ?? uv[3]) / 16,
			]
			const r = BlockModel.FACE_ROTATIONS[face.rotation ?? 0]
			const uvLock = uvLocks?.[direction]
			const texture: number[] = []
			const uValues: number[] = []
			const vValues: number[] = []
			for (let i = 0; i < 4; i += 1) {
				let u = rawUv[r[i * 2]]
				let v = rawUv[r[i * 2 + 1]]
				if (uvLock) {
					const uvPoint = vec3.fromValues(u - 0.5, v - 0.5, 0)
					vec3.transformMat3(uvPoint, uvPoint, uvLock)
					u = uvPoint[0] + 0.5
					v = uvPoint[1] + 0.5
				}
				const atlasU = u0 + (u1 - u0) * u
				const atlasV = v0 + (v1 - v0) * v
				texture.push(atlasU, atlasV)
				uValues.push(atlasU)
				vValues.push(atlasV)
			}
			quad.setTexture(texture, [
				Math.min(...uValues),
				Math.min(...vValues),
				Math.max(...uValues),
				Math.max(...vValues),
			])
			mesh.quads.push(quad)
		}
	
		if (e.faces?.up?.texture && (!e.faces.up.cullface || !cull[e.faces.up.cullface])) {
			addFace(e.faces.up, Direction.UP, [x0, z0, x1, z1],
				[x0, y1, z1,  x1, y1, z1,  x1, y1, z0,  x0, y1, z0])
		}
		if (e.faces?.down?.texture && (!e.faces.down.cullface || !cull[e.faces.down.cullface])) {
			addFace(e.faces.down, Direction.DOWN, [x0, 16 - z1, x1, 16 - z0],
				[x0, y0, z0,  x1, y0, z0,  x1, y0, z1,  x0, y0, z1])
		}
		if (e.faces?.south?.texture && (!e.faces.south.cullface || !cull[e.faces.south.cullface])) {
			addFace(e.faces.south, Direction.SOUTH, [x0, 16 - y1, x1, 16 - y0], 
				[x0, y0, z1,  x1, y0, z1,  x1, y1, z1,  x0, y1, z1])
		}
		if (e.faces?.north?.texture && (!e.faces.north.cullface || !cull[e.faces.north.cullface])) {
			addFace(e.faces.north, Direction.NORTH, [16 - x1, 16 - y1, 16 - x0, 16 - y0], 
				[x1, y0, z0,  x0, y0, z0,  x0, y1, z0,  x1, y1, z0])
		}
		if (e.faces?.east?.texture && (!e.faces.east.cullface || !cull[e.faces.east.cullface])) {
			addFace(e.faces.east, Direction.EAST, [16 - z1, 16 - y1, 16 - z0, 16 - y0], 
				[x1, y0, z1,  x1, y0, z0,  x1, y1, z0,  x1, y1, z1])
		}
		if (e.faces?.west?.texture && (!e.faces.west.cullface || !cull[e.faces.west.cullface])) {
			addFace(e.faces.west, Direction.WEST, [z0, 16 - y1, z1, 16 - y0], 
				[x0, y0, z0,  x0, y0, z1,  x0, y1, z1,  x0, y1, z0])
		}
	
		const t = mat4.create()
		if (e.rotation) {
			const origin = vec3.fromValues(...e.rotation.origin)
			mat4.translate(t, t, origin)
			mat4.rotate(t, t, glMatrix.toRadian(e.rotation.angle), BlockModel.AXES[e.rotation.axis])
			if (e.rotation.rescale) {
				const scale = BlockModel.computeRescale(e.rotation.axis, e.rotation.angle)
				if (scale) {
					mat4.scale(t, t, scale)
				}
			}
			vec3.negate(origin, origin)
			mat4.translate(t, t, origin)
		}
		return mesh.transform(t)
	}

	private getTexture(textureRef: string) {
		textureRef = textureRef.startsWith('#') ? textureRef.slice(1) : textureRef
		textureRef = this.resolveTextureRef(textureRef)
		while (textureRef.startsWith('#')) {
			textureRef = this.resolveTextureRef(textureRef.slice(1))
		}
		return Identifier.parse(textureRef)
	}

	private resolveTextureRef(ref: string) {
		const sprite = this.textures?.[ref]
		return typeof sprite === 'object' && sprite !== null ? sprite.sprite : sprite ?? ''
	}

	public flatten(accessor: BlockModelProvider) {
		if (!this.parent) {
			return
		}
		if (this.parent.equals(BlockModel.BUILTIN_GENERATED)) {
			this.generationMarker = true
			return
		}
		const parent = this.getParent(accessor)
		if (!parent) {
			console.warn(`parent ${this.parent} does not exist!`)
			this.parent = undefined
			return
		}
		parent.flatten(accessor)
		if (!this.elements) {
			this.elements = parent.elements
		}
		if (!this.textures) {
			this.textures = {}
		}
		Object.keys(parent.textures ?? {}).forEach(t => {
			if (!this.textures![t]) {
				this.textures![t] = parent.textures![t]
			}
		})
		if (!this.display) {
			this.display = {}
		}
		Object.keys(parent.display ?? {}).forEach(k => {
			const l = k as Display
			if (!this.display![l]) {
				this.display![l] = parent.display![l]
			} else {
				Object.keys(parent.display![l] ?? {}).forEach(m => {
					const n = m as 'rotation' | 'translation' | 'scale'
					if (!this.display![l]![n]) {
						this.display![l]![n] = parent.display![l]![n]
					}
				})
			}
		})
		if (!this.guiLight) {
			this.guiLight = parent.guiLight
		}
		if (parent.generationMarker) {
			this.generationMarker = true
		}

		if (this.generationMarker && (this.elements?.length ?? 0) === 0) {
			for (let i = 0; i < BlockModel.GENERATED_LAYERS.length; i += 1) {
				const layer = BlockModel.GENERATED_LAYERS[i]
				if (!Object.hasOwn(this.textures, layer)) {
					break
				}
				if (!this.elements) {
					this.elements = []
				}
				this.elements.push({
					from: [0, 0, 0],
					to: [16, 16, 0],
					faces: { south: { texture: `#${layer}`, tintindex: i }},
				})
			}
		}

		this.parent = undefined
	}

	private getParent(accessor: BlockModelProvider) {
		if (!this.parent) return null
		return accessor.getBlockModel(this.parent)
	}

	private static computeRescale(axis: Axis, angle: number): ReadonlyVec3 | undefined {
		if (angle === 0) {
			return undefined
		}
		const rotation = mat4.rotate(mat4.create(), mat4.create(), glMatrix.toRadian(angle), BlockModel.AXES[axis])
		const scale = vec3.create()
		const axes: Axis[] = ['x', 'y', 'z']
		for (let i = 0; i < axes.length; i += 1) {
			const transformed = vec3.transformMat4(vec3.create(), BlockModel.AXES[axes[i]], rotation)
			const max = Math.max(Math.abs(transformed[0]), Math.abs(transformed[1]), Math.abs(transformed[2]))
			scale[i] = 1 / max
		}
		return scale
	}

	private static getAxisRotation(axis: Axis, degrees: number): mat3 {
		const quadrant = ((degrees % 360) + 360) % 360
		if (quadrant % 90 !== 0) {
			return mat3.create()
		}
		const radians = -quadrant * Math.PI / 180
		// Round so quarter turns produce exact integer entries
		const cos = Math.round(Math.cos(radians))
		const sin = Math.round(Math.sin(radians))
		switch (axis) {
			case 'x': return mat3.fromValues(1, 0, 0, 0, cos, sin, 0, -sin, cos)
			case 'y': return mat3.fromValues(cos, 0, -sin, 0, 1, 0, sin, 0, cos)
			case 'z': return mat3.fromValues(cos, sin, 0, -sin, cos, 0, 0, 0, 1)
		}
	}

	private static getRotationMatrix(x: number, y: number, z: number): mat3 {
		const rotation = mat3.multiply(mat3.create(), BlockModel.getAxisRotation('y', y), BlockModel.getAxisRotation('x', x))
		return mat3.multiply(rotation, BlockModel.getAxisRotation('z', z), rotation)
	}

	private static getUVLocks(x: number, y: number, z: number): UVLocks | undefined {
		const rotation = BlockModel.getRotationMatrix(x, y, z)
		if (mat3.exactEquals(rotation, BlockModel.IDENTITY_MAT3)) {
			return undefined
		}
		const uvLocks: UVLocks = {}
		for (const face of Direction.ALL) {
			const inverse = mat3.invert(mat3.create(), BlockMath.getFaceTransformation(rotation, face))
			if (!mat3.exactEquals(inverse, BlockModel.IDENTITY_MAT3)) {
				uvLocks[face] = inverse
			}
		}
		return uvLocks
	}

	public static fromJson(data: any) {
		const parent = data.parent === undefined ? undefined : Identifier.parse(data.parent)
		return new BlockModel(parent, data.textures, data.elements, data.display)
	}
}
