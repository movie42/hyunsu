import type { ThemeRegistrationRaw } from 'shiki';

/** Token colors of VS Code's Light 2026 theme (MIT), which the owner's editor uses. */
const LIGHT_2026: ThemeRegistrationRaw['settings'] = [
	{ scope: ['comment', 'punctuation.definition.comment', 'string.comment'], settings: { foreground: '#00796b' } },
	{ scope: ['constant.other.placeholder', 'constant.character'], settings: { foreground: '#cf222e' } },
	{ scope: ['constant', 'entity.name.constant', 'variable.other.constant', 'variable.other.enummember', 'variable.language', 'entity'], settings: { foreground: '#0550ae' } },
	{ scope: ['entity.name', 'meta.export.default', 'meta.definition.variable'], settings: { foreground: '#953800' } },
	{ scope: ['variable.parameter.function', 'meta.jsx.children', 'meta.block', 'meta.tag.attributes', 'entity.name.constant', 'meta.object.member', 'meta.embedded.expression'], settings: { foreground: '#000000' } },
	{ scope: 'entity.name.function', settings: { foreground: '#8250df' } },
	{ scope: ['entity.name.tag', 'support.class.component'], settings: { foreground: '#116329' } },
	{ scope: 'keyword', settings: { foreground: '#cf222e' } },
	{ scope: ['storage', 'storage.type'], settings: { foreground: '#cf222e' } },
	{ scope: ['storage.modifier.package', 'storage.modifier.import', 'storage.type.java'], settings: { foreground: '#000000' } },
	{ scope: ['string', 'string punctuation.section.embedded source'], settings: { foreground: '#0a3069' } },
	{ scope: 'support', settings: { foreground: '#0550ae' } },
	{ scope: 'meta.property-name', settings: { foreground: '#0550ae' } },
	{ scope: 'variable', settings: { foreground: '#953800' } },
	{ scope: 'variable.other', settings: { foreground: '#000000' } },
	{ scope: 'invalid.broken', settings: { fontStyle: 'italic', foreground: '#82071e' } },
	{ scope: 'invalid.deprecated', settings: { fontStyle: 'italic', foreground: '#82071e' } },
	{ scope: 'invalid.illegal', settings: { fontStyle: 'italic', foreground: '#82071e' } },
	{ scope: 'invalid.unimplemented', settings: { fontStyle: 'italic', foreground: '#82071e' } },
	{ scope: 'carriage-return', settings: { fontStyle: 'italic underline', background: '#cf222e', foreground: '#f6f8fa' } },
	{ scope: 'message.error', settings: { foreground: '#82071e' } },
	{ scope: 'string variable', settings: { foreground: '#0550ae' } },
	{ scope: ['source.regexp', 'string.regexp'], settings: { foreground: '#0a3069' } },
	{ scope: ['string.regexp.character-class', 'string.regexp constant.character.escape', 'string.regexp source.ruby.embedded', 'string.regexp string.regexp.arbitrary-repitition'], settings: { foreground: '#0a3069' } },
	{ scope: 'string.regexp constant.character.escape', settings: { fontStyle: 'bold', foreground: '#116329' } },
	{ scope: 'support.constant', settings: { foreground: '#0550ae' } },
	{ scope: 'support.variable', settings: { foreground: '#0550ae' } },
	{ scope: 'support.type.property-name.json', settings: { foreground: '#116329' } },
	{ scope: 'meta.module-reference', settings: { foreground: '#0550ae' } },
	{ scope: 'punctuation.definition.list.begin.markdown', settings: { foreground: '#953800' } },
	{ scope: ['markup.heading', 'markup.heading entity.name'], settings: { fontStyle: 'bold', foreground: '#0550ae' } },
	{ scope: 'markup.quote', settings: { foreground: '#116329' } },
	{ scope: 'markup.italic', settings: { fontStyle: 'italic', foreground: '#000000' } },
	{ scope: 'markup.bold', settings: { fontStyle: 'bold', foreground: '#000000' } },
	{ scope: ['markup.underline'], settings: { fontStyle: 'underline' } },
	{ scope: ['markup.strikethrough'], settings: { fontStyle: 'strikethrough' } },
	{ scope: 'markup.inline.raw', settings: { foreground: '#0550ae' } },
	{ scope: ['markup.deleted', 'meta.diff.header.from-file', 'punctuation.definition.deleted'], settings: { background: '#ffebe9', foreground: '#82071e' } },
	{ scope: ['punctuation.section.embedded'], settings: { foreground: '#cf222e' } },
	{ scope: ['markup.inserted', 'meta.diff.header.to-file', 'punctuation.definition.inserted'], settings: { background: '#dafbe1', foreground: '#116329' } },
	{ scope: ['markup.changed', 'punctuation.definition.changed'], settings: { background: '#ffd8b5', foreground: '#953800' } },
	{ scope: ['markup.ignored', 'markup.untracked'], settings: { foreground: '#eaeef2', background: '#0550ae' } },
	{ scope: 'meta.diff.range', settings: { foreground: '#8250df', fontStyle: 'bold' } },
	{ scope: 'meta.diff.header', settings: { foreground: '#0550ae' } },
	{ scope: 'meta.separator', settings: { fontStyle: 'bold', foreground: '#0550ae' } },
	{ scope: 'meta.output', settings: { foreground: '#0550ae' } },
	{ scope: ['brackethighlighter.tag', 'brackethighlighter.curly', 'brackethighlighter.round', 'brackethighlighter.square', 'brackethighlighter.angle', 'brackethighlighter.quote'], settings: { foreground: '#57606a' } },
	{ scope: 'brackethighlighter.unmatched', settings: { foreground: '#82071e' } },
	{ scope: ['constant.other.reference.link', 'string.other.link'], settings: { foreground: '#0a3069' } }
];

/**
 * `editor.tokenColorCustomizations` of the owner's VS Code settings, except strings, which are gray there
 * and green here, as comments are teal: the owner wants no gray on the site. The narrower scopes are listed too,
 * because a narrower rule of the base theme would win over `variable` and turn most variables blue or black.
 */
const OWN_COLORS: ThemeRegistrationRaw['settings'] = [
	{
		scope: ['variable', 'variable.other', 'variable.other.constant', 'variable.other.readwrite', 'variable.other.object', 'variable.other.property', 'variable.parameter', 'variable.parameter.function'],
		settings: { foreground: '#ff9100' }
	},
	{ scope: ['entity.name.function', 'support.function'], settings: { foreground: '#ff0080' } },
	{ scope: ['entity.name.type', 'support.type.primitive'], settings: { foreground: '#760a76' } },
	{ scope: 'keyword', settings: { foreground: '#0000ff' } },
	{ scope: 'string', settings: { foreground: '#116329' } },
	{ scope: ['variable.object.property', 'meta.object-literal.key'], settings: { foreground: '#ffae00' } }
];

export const codeTheme: ThemeRegistrationRaw = {
	name: 'hyunsu-light-2026',
	type: 'light',
	colors: { 'editor.background': '#ffffff', 'editor.foreground': '#000000' },
	settings: [{ settings: { foreground: '#000000', background: '#ffffff' } }, ...LIGHT_2026, ...OWN_COLORS]
};
