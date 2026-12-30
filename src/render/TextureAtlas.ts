import type { Identifier } from '../core/index.js'
import { isPowerOfTwo, upperPowerOfTwo } from '../math/index.js'

export type UV = [number, number, number, number]

export interface TextureAtlasProvider {
	getTextureAtlas(): ImageData
	getTextureUV(texture: Identifier): UV
	getPixelSize?(): number;
}

export class TextureAtlas implements TextureAtlasProvider {
	private static readonly INVALID_SIZE = 16

	private readonly pixelSize: number

	constructor(
		private readonly img: ImageData,
		private readonly idMap: Record<string, UV>,
	) {
		if (!isPowerOfTwo(img.width) || !isPowerOfTwo(img.height)) {
			throw new Error(`Expected texture atlas dimensions to be powers of two, got ${img.width}x${img.height}.`)
		}
		this.pixelSize = 1 / img.width
	}

	public getTextureAtlas() {
		return this.img
	}

	public getTextureUV(id: Identifier) {
		return this.idMap[id.toString()]
			?? [0, 0, this.pixelSize * TextureAtlas.INVALID_SIZE, this.pixelSize * TextureAtlas.INVALID_SIZE]
	}

	public getPixelSize() {
		return this.pixelSize
	}

	public static async fromBlobs(textures: { [id: string]: Blob }): Promise<TextureAtlas> {
		const entries = await Promise.all(Object.keys(textures).map(async (id) => {
			const img = await createImageBitmap(textures[id])
			// Only keep first frame of animation
			const size = Math.min(img.width, img.height)
			return { id, img, size }
		}))
		const width = upperPowerOfTwo(Math.sqrt(entries.length + 1))
		const cellWidth = Math.max(16, ...entries.map(e => e.size))
		const pixelWidth = upperPowerOfTwo(width * cellWidth)
		const cellSize = pixelWidth / width

		const canvas = document.createElement('canvas')
		canvas.width = pixelWidth
		canvas.height = pixelWidth
		const ctx = canvas.getContext('2d')!
		this.drawInvalidTexture(ctx)

		const idMap: Record<string, UV> = {}
		entries.forEach(({ id, img, size }, i) => {
			const index = i + 1
			const x = (index % width) * cellSize
			const y = Math.floor(index / width) * cellSize
			idMap[id] = [x / pixelWidth, y / pixelWidth, (x + size) / pixelWidth, (y + size) / pixelWidth]
			ctx.drawImage(img, 0, 0, size, size, x, y, size, size)
			img.close()
		})

		return new TextureAtlas(ctx.getImageData(0, 0, pixelWidth, pixelWidth), idMap)
	}

	public static empty() {
		const canvas = document.createElement('canvas')
		canvas.width = TextureAtlas.INVALID_SIZE
		canvas.height = TextureAtlas.INVALID_SIZE
		const ctx = canvas.getContext('2d')!
		TextureAtlas.drawInvalidTexture(ctx)
		return new TextureAtlas(ctx.getImageData(0, 0, TextureAtlas.INVALID_SIZE, TextureAtlas.INVALID_SIZE), {})
	}

	private static drawInvalidTexture(ctx: CanvasRenderingContext2D) {
		const size = TextureAtlas.INVALID_SIZE
		ctx.fillStyle = 'black'
		ctx.fillRect(0, 0, size, size)
		ctx.fillStyle = 'magenta'
		ctx.fillRect(0, 0, size / 2, size / 2)
		ctx.fillRect(size / 2, size / 2, size / 2, size / 2)
	}
}
