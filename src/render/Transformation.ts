import { mat4, quat } from 'gl-matrix'
import { Json } from '../util/index.js'

const MODEL_SCALE = 16

export class Transformation {
	public static readonly IDENTITY = new Transformation(mat4.create())

	constructor(
		public readonly matrix: mat4,
	) {}

	public static compose(a: Transformation | undefined, b: Transformation | undefined): Transformation {
		if (!a) return b ?? Transformation.IDENTITY
		if (!b) return a ?? Transformation.IDENTITY
		return new Transformation(mat4.multiply(mat4.create(), a.matrix, b.matrix))
	}

	public compose(other: Transformation): Transformation {
		return new Transformation(mat4.multiply(mat4.create(), this.matrix, other.matrix))
	}

	private static readVec3(obj: unknown): [number, number, number] | undefined {
		const arr = Json.readArray(obj, Json.readNumber)
		if (!arr || arr.length !== 3 || arr.some(v => v === undefined)) {
			return undefined
		}
		return [arr[0]!, arr[1]!, arr[2]!]
	}

	private static parseRotation(obj: unknown): quat | undefined {
		const arr = Json.readArray(obj, Json.readNumber)
		if (arr) {
			if (arr.length !== 4 || arr.some(v => v === undefined)) {
				return undefined
			}
			const q = quat.fromValues(arr[0]!, arr[1]!, arr[2]!, arr[3]!)
			if (quat.length(q) === 0) {
				return undefined
			}
			return quat.normalize(q, q)
		}
		const root = Json.readObject(obj)
		if (!root) {
			return undefined
		}
		const angle = Json.readNumber(root.angle)
		const axis = Transformation.readVec3(root.axis)
		if (angle === undefined || !axis || (axis[0] === 0 && axis[1] === 0 && axis[2] === 0)) {
			return undefined
		}
		const q = quat.create()
		quat.setAxisAngle(q, axis, angle)
		if (quat.length(q) === 0) {
			return undefined
		}
		return quat.normalize(q, q)
	}

	public static fromJson(obj: unknown): Transformation {
		const values = Json.readArray(obj, Json.readNumber)
		if (values) {
			if (values.length !== 16 || values.some(v => v === undefined)) {
				return Transformation.IDENTITY
			}
			const m = mat4.create()
			for (let row = 0; row < 4; row++) {
				for (let col = 0; col < 4; col++) {
					m[col * 4 + row] = values[row * 4 + col]!
				}
			}
			m[12] *= MODEL_SCALE
			m[13] *= MODEL_SCALE
			m[14] *= MODEL_SCALE
			return new Transformation(m)
		}
		const root = Json.readObject(obj) ?? {}
		const translation = Transformation.readVec3(root.translation) ?? [0, 0, 0]
		const scale = Transformation.readVec3(root.scale) ?? [1, 1, 1]
		const left = Transformation.parseRotation(root.left_rotation)
		const right = Transformation.parseRotation(root.right_rotation)
		const m = mat4.create()
		mat4.translate(m, m, [
			translation[0] * MODEL_SCALE,
			translation[1] * MODEL_SCALE,
			translation[2] * MODEL_SCALE,
		])
		if (left) {
			mat4.multiply(m, m, mat4.fromQuat(mat4.create(), left))
		}
		mat4.scale(m, m, scale)
		if (right) {
			mat4.multiply(m, m, mat4.fromQuat(mat4.create(), right))
		}
		return new Transformation(m)
	}
}
