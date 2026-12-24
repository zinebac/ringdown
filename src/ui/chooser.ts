import { CATALOG, type Entry } from '../catalog.ts';

const PER_SUN = 0.27;

// Both holes at the same scale for every merger.
function pair({ mass1, mass2 }: Entry): string {
	const [a, b] = [Math.max(1, mass1 * PER_SUN), Math.max(1, mass2 * PER_SUN)];
	const left = 72 - (a + b + 4) + a;
	return `<svg viewBox="0 0 144 82" aria-hidden="true"><circle cx="${left}" cy="41" r="${a}"/><circle cx="${left + a + b + 8}" cy="41" r="${b}"/></svg>`;
}

export function listMergers(current: Entry): string {
	const item = (entry: Entry) => {
		const here = entry === current ? ' aria-current="page"' : '';
		const facts = `${entry.mass1} and ${entry.mass2} Suns, ${entry.date}`;
		return `<li><a href="${import.meta.env.BASE_URL}${entry.name}/"${here}>${pair(entry)}<span><b>${entry.name}</b>${entry.line}<small>${facts}</small></span></a></li>`;
	};
	return CATALOG.map(item).join('');
}
