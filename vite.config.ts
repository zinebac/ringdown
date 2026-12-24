import { defineConfig, type Plugin } from 'vite';
import { CATALOG, describePage } from './src/catalog.ts';

// Writes a page for each merger, with its own title and description, for links and search engines.
const pages: Plugin = {
	name: 'merger-pages',
	enforce: 'post',
	apply: 'build',
	generateBundle(_, bundle) {
		const index = bundle['index.html'];
		if (index?.type !== 'asset') return;
		for (const entry of CATALOG) {
			const source = String(index.source)
				.replace(/<title>.*?<\/title>/, `<title>${entry.name}, a real black hole merger</title>`)
				.replace(/(<meta name="description" content=")[^"]*/, `$1${describePage(entry)} Watch and hear it, from the public recording.`);
			this.emitFile({ type: 'asset', fileName: `${entry.name}/index.html`, source });
		}
	},
};

export default defineConfig({ plugins: [pages] });
