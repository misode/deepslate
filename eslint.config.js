import stylistic from '@stylistic/eslint-plugin'
import tseslint from '@typescript-eslint/eslint-plugin'
import tsparser from '@typescript-eslint/parser'
import globals from 'globals'

export default [
	{
		ignores: ['**/dist', '**/lib', '**/node_modules', 'docs/.vitepress'],
	},
	{
		files: ['**/*.ts'],
		languageOptions: {
			parser: tsparser,
			parserOptions: {
				tsconfigRootDir: import.meta.dirname,
				project: './tsconfig-eslint.json',
			},
			globals: {
				...globals.es6,
				...globals.node,
			},
		},
		plugins: {
			'@typescript-eslint': tseslint,
			'@stylistic': stylistic,
		},
		rules: {
			'@typescript-eslint/consistent-type-imports': [
				'warn',
				{
					prefer: 'type-imports',
				},
			],
			'@typescript-eslint/prefer-readonly': 'warn',
			'@stylistic/quotes': [
				'warn',
				'single',
				{
					avoidEscape: true,
				},
			],
			'@stylistic/semi': [
				'warn',
				'never',
			],
			'@stylistic/indent': [
				'warn',
				'tab',
			],
			'@stylistic/member-delimiter-style': [
				'warn',
				{
					multiline: {
						delimiter: 'comma',
						requireLast: true,
					},
					singleline: {
						delimiter: 'comma',
						requireLast: false,
					},
					overrides: {
						interface: {
							multiline: {
								delimiter: undefined,
							},
						},
					},
				},
			],
			'comma-dangle': 'off',
			'@stylistic/comma-dangle': ['warn', 'always-multiline'],
			indent: 'off',
			'@stylistic/eol-last': 'warn',
			'no-fallthrough': 'warn',
			'prefer-const': 'warn',
			'prefer-object-spread': 'warn',
			'@stylistic/quote-props': [
				'warn',
				'as-needed',
			],
		},
	},
]
