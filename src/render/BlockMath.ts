import type { ReadonlyVec3 } from 'gl-matrix'
import { mat3, mat4, vec3 } from 'gl-matrix'
import { Direction } from '../core/index.js'

export class BlockMath {
	private static readonly IDENTITY = mat3.create()
	private static readonly LOCAL_TO_GLOBAL: Record<Direction, mat3> = {
		[Direction.SOUTH]: mat3.fromValues(1, 0, 0, 0, 1, 0, 0, 0, 1),
		[Direction.EAST]: mat3.fromValues(0, 0, -1, 0, 1, 0, 1, 0, 0),
		[Direction.WEST]: mat3.fromValues(0, 0, 1, 0, 1, 0, -1, 0, 0),
		[Direction.NORTH]: mat3.fromValues(-1, 0, 0, 0, 1, 0, 0, 0, -1),
		[Direction.UP]: mat3.fromValues(1, 0, 0, 0, 0, -1, 0, 1, 0),
		[Direction.DOWN]: mat3.fromValues(1, 0, 0, 0, 0, 1, 0, -1, 0),
	}
	private static readonly GLOBAL_TO_LOCAL: Record<Direction, mat3> = {
		[Direction.SOUTH]: mat3.fromValues(1, 0, 0, 0, 1, 0, 0, 0, 1),
		[Direction.EAST]: mat3.fromValues(0, 0, 1, 0, 1, 0, -1, 0, 0),
		[Direction.WEST]: mat3.fromValues(0, 0, -1, 0, 1, 0, 1, 0, 0),
		[Direction.NORTH]: mat3.fromValues(-1, 0, 0, 0, 1, 0, 0, 0, -1),
		[Direction.UP]: mat3.fromValues(1, 0, 0, 0, 0, 1, 0, -1, 0),
		[Direction.DOWN]: mat3.fromValues(1, 0, 0, 0, 0, -1, 0, 1, 0),
	}

	public static blockCenterToCorner(transform: mat4): mat4 {
		const ret = mat4.create()
		mat4.translate(ret, ret, [8, 8, 8])
		mat4.multiply(ret, ret, transform)
		mat4.translate(ret, ret, [-8, -8, -8])
		return ret
	}

	public static blockCornerToCenter(transform: mat4): mat4 {
		const ret = mat4.create()
		mat4.translate(ret, ret, [-8, -8, -8])
		mat4.multiply(ret, ret, transform)
		mat4.translate(ret, ret, [8, 8, 8])
		return ret
	}

	public static getFaceTransformation(rotation: mat3, face: Direction): mat3 {
		if (mat3.exactEquals(rotation, BlockMath.IDENTITY)) {
			return rotation
		}
		const faceAction = mat3.multiply(mat3.create(), rotation, BlockMath.LOCAL_TO_GLOBAL[face])
		const normal = vec3.transformMat3(vec3.create(), vec3.fromValues(0, 0, 1), faceAction)
		const newSide = BlockMath.getDirectionFromNormal(normal)
		return mat3.multiply(mat3.create(), BlockMath.GLOBAL_TO_LOCAL[newSide], faceAction)
	}

	private static getDirectionFromNormal(normal: ReadonlyVec3): Direction {
		const [x, y, z] = normal
		const ax = Math.abs(x)
		const ay = Math.abs(y)
		const az = Math.abs(z)
		if (ax >= ay && ax >= az) {
			return x > 0 ? Direction.EAST : Direction.WEST
		}
		if (ay >= az) {
			return y > 0 ? Direction.UP : Direction.DOWN
		}
		return z > 0 ? Direction.SOUTH : Direction.NORTH
	}
}
