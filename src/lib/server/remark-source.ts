import type { Root } from 'mdast';
import { toString } from 'mdast-util-to-string';
import { visit } from 'unist-util-visit';
import { readSource } from '@/lib/garden/source';

/** A paragraph that is only one address shows the video, image, file or page it points to. */
export function remarkSource() {
	return (tree: Root) => {
		visit(tree, 'paragraph', (node, index, parent) => {
			const only = node.children.length === 1 ? node.children[0] : undefined;
			const address = only?.type === 'link' ? only.url : only?.type === 'text' ? only.value.trim() : '';
			if (!parent || index === undefined || !only || toString(only).trim() !== address || !readSource(address)) return;
			node.data = { hName: 'gardensource', hProperties: { address } };
			node.children = [];
		});
	};
}
