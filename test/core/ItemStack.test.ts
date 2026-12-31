import { describe, expect, it } from 'vitest'
import { Identifier, ItemStack } from '../../src/core/index.js'
import { NbtCompound, NbtInt, NbtString } from '../../src/nbt/index.js'

describe('ItemStack', () => {
	it('fromNbt (removed components)', () => {
		const item = ItemStack.fromNbt(new NbtCompound()
			.set('id', new NbtString('minecraft:diamond_sword'))
			.set('components', new NbtCompound()
				.set('!minecraft:max_damage', new NbtCompound())
				.set('!damage', new NbtCompound())))
		const baseComponents = {
			getItemComponents: () => new Map([['minecraft:max_damage', new NbtInt(1561)], ['minecraft:damage', new NbtInt(0)]]),
		}

		expect([...item.components.keys()]).toEqual(['!minecraft:max_damage', '!minecraft:damage'])
		expect(item.hasComponent('max_damage', baseComponents)).toEqual(false)
		expect(item.getComponent('damage', baseComponents)).toBeUndefined()
	})

	it('toNbt and fromNbt (roundtrip)', () => {
		const item = new ItemStack(Identifier.create('diamond_sword'), 2, new Map([
			['minecraft:damage', new NbtInt(5)],
			['!minecraft:max_damage', new NbtCompound()],
		]))

		expect(ItemStack.fromNbt(item.toNbt()).toString()).toEqual(item.toString())
	})
})
