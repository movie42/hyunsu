import { expect, test } from 'bun:test';
import { codeToTokens } from 'shiki';
import { codeTheme } from './codeTheme';

const CODE = `const count: Total = getTotal(items);
let next = count;
function add(first, second) { return items.map(first); }
const box = { size: second.width };
setTimeout(add, next);`;

test("variables, functions, types and keys use the colors of the owner's editor settings", async () => {
	const { tokens } = await codeToTokens(CODE, { lang: 'ts', theme: codeTheme });
	const getColors = (word: string) => [...new Set(tokens.flat().filter(({ content }) => content.trim() === word).map(({ color }) => color?.toLowerCase()))];
	for (const variable of ['count', 'items', 'next', 'first', 'second', 'box', 'width']) expect([variable, getColors(variable)]).toEqual([variable, ['#ff9100']]);
	for (const name of ['getTotal', 'map', 'setTimeout']) expect([name, getColors(name)]).toEqual([name, ['#ff0080']]);
	expect(getColors('Total')).toEqual(['#760a76']);
	expect(getColors('size:')).toEqual(['#ffae00']);
	expect(getColors('return')).toEqual(['#0000ff']);
});

test('no token is gray', async () => {
	const { tokens } = await codeToTokens(`// a note\nconst name = 'text'; /* more */`, { lang: 'ts', theme: codeTheme });
	const isGray = (color = '') => {
		const parts = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
		return Math.max(...parts) - Math.min(...parts) < 40 && Math.max(...parts) > 60;
	};
	expect(tokens.flat().filter(({ color }) => isGray(color)).map(({ content }) => content)).toEqual([]);
});
