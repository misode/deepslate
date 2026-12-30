import { mat4 } from 'gl-matrix'
import type { Direction, ItemStack, NbtList, TextureAtlasProvider } from '../index.js'
import { Identifier, Json, NbtCompound, NbtType, SpecialRenderers } from '../index.js'
import { BlockMath } from './BlockMath.js'
import { Mesh } from './Mesh.js'

export interface SpecialModel {
	getMesh(item: ItemStack, resources: TextureAtlasProvider): Mesh
}

export namespace SpecialModel {
	export function fromJson(obj: unknown): SpecialModel {
		const root = Json.readObject(obj) ?? {}
		const type = Json.readString(root.type)?.replace(/^minecraft:/, '')
		switch (type) {
			case 'bed': return new Bed(
				Identifier.parse(Json.readString(root.texture) ?? ''),
			)
			case 'banner': return new Banner(
				Json.readString(root.color) ?? '',
			)
			case 'conduit': return new Conduit()
			case 'chest': return new Chest(
				Identifier.parse(Json.readString(root.texture) ?? ''),
				Json.readNumber(root.openness) ?? 0,
			)
			case 'head': return new Head(
				Json.readString(root.kind) ?? '',
				typeof root.texture === 'string' ? Identifier.parse(root.texture) : undefined,
				Json.readNumber(root.animation) ?? 0,
			)
			case 'player_head': return new Head(
				'player',
				undefined,
				0,
			)
			case 'shulker_box': return new ShulkerBox(
				Identifier.parse(Json.readString(root.texture) ?? ''),
				Json.readNumber(root.openness) ?? 0,
				(Json.readString(root.orientation) ?? 'up') as Direction,
			)
			case 'shield': return new Shield()
			case 'trident': return new Trident()
			case 'decorated_pot': return new DecoratedPot()
			case 'standing_sign': return new StandingSign(
				Json.readString(root.wood_type) ?? '',
				typeof root.texture === 'string' ? Identifier.parse(root.texture) : undefined,
			)
			case 'hanging_sign': return new HangingSign(
				Json.readString(root.wood_type) ?? '',
				typeof root.texture === 'string' ? Identifier.parse(root.texture) : undefined,
			)
			case 'copper_golem_statue': {
				const texturePath = Json.readString(root.texture) ?? ''
				const lastPart = texturePath.substring(texturePath.lastIndexOf('/') + 1)
				const textureId = lastPart.endsWith('.png') ? lastPart.slice(0, -4) : lastPart
				return new CopperGolemStatue(Identifier.parse(textureId))
			}
			default:
				console.warn(`[deepslate]: Unknown special model ${type}`)
				return { getMesh: () => new Mesh() }
		}
	}

	class Bed implements SpecialModel {
		private readonly renderer

		constructor(texture: Identifier) {
			this.renderer = SpecialRenderers.bedRenderer(texture)
		}

		public getMesh(item: ItemStack, resources: TextureAtlasProvider): Mesh {
			const headMesh = this.renderer('head', resources)
			const footMesh = this.renderer('foot', resources)
			const t = mat4.create()
			mat4.translate(t, t, [0, 0, -16])
			return headMesh.merge(footMesh.transform(t))
		}
	}

	class Banner implements SpecialModel {
		private readonly renderer

		constructor(color: string) {
			this.renderer = SpecialRenderers.bannerRenderer(color)
		}

		public getMesh(item: ItemStack, resources: TextureAtlasProvider): Mesh {
			const patterns = item.getComponent('banner_patterns', undefined)
			const patternList = patterns?.isList() && patterns.getType() === NbtType.Compound
				? (patterns as NbtList<NbtCompound>)
				: undefined
			const t = mat4.create()
			mat4.translate(t, t, [8, 24, 8])
			mat4.rotateY(t, t, Math.PI)
			mat4.scale(t, t, [2/3, 2/3, 2/3])
			mat4.translate(t, t, [-8, -24, -8])
			return this.renderer(resources, patternList).transform(t)
		}
	}

	class Conduit implements SpecialModel {
		public getMesh(item: ItemStack, resources: TextureAtlasProvider): Mesh {
			return SpecialRenderers.conduitRenderer(resources)
		}
	}

	class Chest implements SpecialModel {
		private readonly renderer

		constructor(
			texture: Identifier,
			openness: number,
		) {
			this.renderer = SpecialRenderers.chestRenderer(texture)
		}

		public getMesh(item: ItemStack, resources: TextureAtlasProvider): Mesh {
			const t = mat4.create()
			mat4.rotateY(t, t, Math.PI)
			return this.renderer(resources).transform(BlockMath.blockCenterToCorner(t))
		}
	}

	class Head implements SpecialModel {
		private readonly renderer

		constructor(kind: string, texture: Identifier | undefined, animation: number) {
			this.renderer = ({
				skeleton: () => SpecialRenderers.headRenderer(texture ?? Identifier.create('skeleton/skeleton'), 2),
				wither_skeleton: () => SpecialRenderers.headRenderer(texture ?? Identifier.create('skeleton/wither_skeleton'), 2),
				zombie: () => SpecialRenderers.headRenderer(texture ?? Identifier.create('zombie/zombie'), 1),
				creeper: () => SpecialRenderers.headRenderer(texture ?? Identifier.create('creeper/creeper'), 2),
				dragon: () => SpecialRenderers.dragonHeadRenderer(texture),
				piglin: () => SpecialRenderers.piglinHeadRenderer(texture),
				player: () => SpecialRenderers.headRenderer(texture ?? Identifier.create('player/wide/steve'), 1), // TODO: fix texture
			}[kind] ?? (() => () => new Mesh()))()
		}

		public getMesh(item: ItemStack, resources: TextureAtlasProvider): Mesh {
			return this.renderer(resources)
		}
	}

	class ShulkerBox implements SpecialModel {
		private readonly renderer

		constructor(texture: Identifier, openness: number, orientation: Direction) {
			this.renderer = SpecialRenderers.shulkerBoxRenderer(texture)
		}

		public getMesh(item: ItemStack, resources: TextureAtlasProvider): Mesh {
			return this.renderer(resources)
		}
	}

	class Shield implements SpecialModel {
		public getMesh(item: ItemStack, resources: TextureAtlasProvider): Mesh {
			const layers: { color: string, pattern: string }[] = []
			const bannerPatterns = item.getComponent('banner_patterns', undefined)
			const patternList = bannerPatterns?.isList() && bannerPatterns.getType() === NbtType.Compound
				? (bannerPatterns as NbtList<NbtCompound>)
				: undefined
			let baseColor = item.getComponent('base_color', undefined)?.getAsString()
			if (!baseColor && (patternList?.length ?? 0) > 0) {
				baseColor = 'white'
			}
			if (baseColor) {
				layers.push({
					color: baseColor,
					pattern: 'base',
				})
				patternList?.forEach((compound) => {
					layers.push({
						pattern: Identifier.parse(compound.getString('pattern')).path,
						color: compound.getString('color'),
					})
				})
			}
			const shieldMesh = SpecialRenderers.shieldRenderer(resources, layers)
			const t = mat4.create()
			mat4.translate(t, t, [-3, 1, 0])
			mat4.rotateX(t, t, -10 * Math.PI/180)
			mat4.rotateY(t, t, -10 * Math.PI/180)
			mat4.rotateZ(t, t, -5 * Math.PI/180)
			return shieldMesh.transform(t)
		}
	}

	class Trident implements SpecialModel {
		public getMesh(item: ItemStack, resources: TextureAtlasProvider): Mesh {
			return new Mesh() // TODO
		}
	}
	
	class DecoratedPot implements SpecialModel {
		public getMesh(item: ItemStack, resources: TextureAtlasProvider): Mesh {
			return SpecialRenderers.decoratedPotRenderer(resources)
		}
	}	

	class StandingSign implements SpecialModel {
		private readonly renderer

		constructor(wood_type: string, texture?: Identifier) {
			this.renderer = SpecialRenderers.signRenderer(texture ?? Identifier.create(wood_type))
		}

		public getMesh(item: ItemStack, resources: TextureAtlasProvider): Mesh {
			return this.renderer(resources)
		}
	}

	class HangingSign implements SpecialModel {
		private readonly renderer

		constructor(wood_type: string, texture?: Identifier) {
			this.renderer = SpecialRenderers.hangingSignRenderer(texture ?? Identifier.create(wood_type))
		}

		public getMesh(item: ItemStack, resources: TextureAtlasProvider): Mesh {
			return this.renderer(false, resources)
		}
	}

	class CopperGolemStatue implements SpecialModel {
		private readonly renderer

		constructor(texture: Identifier) {
			this.renderer = SpecialRenderers.copperGolemStatueRenderer(texture)
		}

		public getMesh(item: ItemStack, resources: TextureAtlasProvider): Mesh {
			const blockState = item.getComponent('block_state', undefined)
			let pose = 'standing'
			if (blockState instanceof NbtCompound) {
				pose = blockState.getString('copper_golem_pose') || pose
			}
			const t = mat4.create()
			mat4.translate(t, t, [8, 12, 8])
			mat4.rotateY(t, t, Math.PI)
			mat4.rotateZ(t, t, Math.PI)
			mat4.translate(t, t, [-8, -12, -8])
			return this.renderer(resources, pose).transform(t)
		}
	}
}
