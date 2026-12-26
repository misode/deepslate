import type { JsonValue } from '../../util/index.js'
import { Json } from '../../util/index.js'
import type { DataInput, DataOutput } from '../io/index.js'
import { NbtTag } from './NbtTag.js'
import { NbtType } from './NbtType.js'

export class NbtDouble extends NbtTag {
	private readonly value: number

	constructor(value: number) {
		super()
		this.value = value
	}

	public override getId() {
		return NbtType.Double
	}

	public override equals(other: NbtTag): boolean {
		return other.isDouble() && this.value === other.value
	}

	public override getAsNumber() {
		return this.value
	}

	public override toString() {
		const str = Number.isInteger(this.value) ? this.value.toFixed(1) : this.value.toString()
		// without a decimal point, exponential notation is only read back as a double with a suffix
		return str.includes('e') && !str.includes('.') ? str + 'd' : str
	}

	public override toPrettyString() {
		return this.toString()
	}

	public override toSimplifiedJson() {
		return this.value
	}

	public override toJson() {
		return this.value
	}

	public override toBytes(output: DataOutput) {
		output.writeDouble(this.value)
	}

	public static create() {
		return new NbtDouble(0)
	}

	public static fromJson(value: JsonValue) {
		return new NbtDouble(Json.readNumber(value) ?? 0)
	}

	public static fromBytes(input: DataInput) {
		const value = input.readDouble()
		return new NbtDouble(value)
	}
}

NbtTag.register(NbtType.Double, NbtDouble)
