import type { BlockPos } from './BlockPos.js'

export type ChunkPos = [number, number]

export namespace ChunkPos {
	export function create(x: number, z: number): ChunkPos {
		return [x, z]
	}

	export function fromBlockPos(blockPos: BlockPos): ChunkPos {
		return [blockPos[0] >> 4, blockPos[2] >> 4]
	}

	export function fromLong(long: bigint): ChunkPos {
		return [Number(BigInt.asIntN(32, long)), Number(BigInt.asIntN(32, long >> BigInt(32)))]
	}

	export function toLong(chunkPos: ChunkPos) {
		return asLong(chunkPos[0], chunkPos[1])
	}

	export function asLong(x: number, z: number) {
		return BigInt.asIntN(64, BigInt.asUintN(32, BigInt(x)) | BigInt(z) << BigInt(32))
	}

	export function minBlockX(chunkPos: ChunkPos) {
		return chunkPos[0] << 4
	}

	export function minBlockZ(chunkPos: ChunkPos) {
		return chunkPos[1] << 4
	}

	export function maxBlockX(chunkPos: ChunkPos) {
		return (chunkPos[0] << 4) + 15
	}

	export function maxBlockZ(chunkPos: ChunkPos) {
		return (chunkPos[1] << 4) + 15
	}
}
