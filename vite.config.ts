import { defineConfig, type Plugin } from 'vite';
import { CATALOG, describePage } from './src/catalog.ts';

const find = (page: string, pattern: RegExp) => {
	const found = page.match(pattern)?.[1];
	if (!found) throw new Error(`index.html has nothing like ${pattern}`);
	return found;
};

// Writes a page for each merger, with its own title, description and address, and a sitemap of them
// all, for links and search engines.
const pages: Plugin = {
	name: 'merger-pages',
	enforce: 'post',
	apply: 'build',
	generateBundle(_, bundle) {
		const index = bundle['index.html'];
		if (index?.type !== 'asset') return;
		const home = String(index.source);
		const title = find(home, /<title>(.*?)<\/title>/);
		const description = find(home, /<meta name="description" content="([^"]*)/);
		const site = find(home, /<link rel="canonical" href="([^"]*)/);
		const write = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source });

		for (const entry of CATALOG) {
			write(`${entry.name}/index.html`, home
				.replaceAll(title, `${entry.name}, a real black hole merger`)
				.replaceAll(description, `${describePage(entry)} Watch and hear it, from the public recording.`)
				.replaceAll(`"${site}"`, `"${site}${entry.name}/"`));
		}
		const addresses = ['', ...CATALOG.map(({ name }) => `${name}/`)].map((path) => `\t<url><loc>${site}${path}</loc></url>\n`);
		write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${addresses.join('')}</urlset>\n`);
		write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site}sitemap.xml\n`);
	},
};

export default defineConfig({ plugins: [pages] });
