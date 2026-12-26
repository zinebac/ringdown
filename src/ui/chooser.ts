import { CATALOG, type Entry } from '../catalog.ts';
import { loadEvent, type MergerEvent } from '../event.ts';

const PER_SUN = 0.35;
// Seconds of each wave, around its loudest moment.
const [FROM, TO] = [-0.2, 0.08];

// Both holes at the same scale for every merger.
function pair({ mass1, mass2 }: Entry): string {
	const [a, b] = [Math.max(1.2, mass1 * PER_SUN), Math.max(1.2, mass2 * PER_SUN)];
	const left = 100 - (a + b + 5) + a;
	return `<svg class="pair" viewBox="0 0 200 110" aria-hidden="true"><circle cx="${left}" cy="55" r="${a}"/><circle cx="${left + a + b + 10}" cy="55" r="${b}"/></svg>`;
}

export function listMergers(current: Entry): string {
	const item = (entry: Entry) => {
		const here = entry === current;
		const facts = `${entry.mass1} and ${entry.mass2} Suns, ${entry.date}`;
		return `<li><a href="${import.meta.env.BASE_URL}${entry.name}/"${here ? ' aria-current="page"' : ''}>${pair(entry)}`
			+ `<span><b>${entry.name}</b>${here ? '<i>Playing now</i>' : ''}<span>${entry.line}</span><small>${facts}</small></span>`
			+ `<svg class="wave" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path data-wave="${entry.name}"/></svg></a></li>`;
	};
	return CATALOG.map(item).join('');
}

// The predicted wave as the clearest detector hears it, each drawn as tall as the others.
export function traceWave({ detectors, before, rate }: Pick<MergerEvent, 'detectors' | 'before' | 'rate'>): string {
	const { model } = detectors.reduce((a, b) => (a.snr > b.snr ? a : b));
	const wave = model.slice(Math.round((before + FROM) * rate), Math.round((before + TO) * rate));
	const loudest = wave.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
	const points = wave.map((value, i) => `${((i / (wave.length - 1)) * 1000).toFixed(1)} ${(50 - (value / loudest) * 46).toFixed(1)}`);
	return `M${points.join('L')}`;
}

// The recordings are large, so the waves are only fetched for a visitor who opens the list.
export function drawWaves(list: HTMLElement): void {
	for (const path of list.querySelectorAll<SVGPathElement>('path[data-wave]:not([d])')) {
		loadEvent(path.dataset.wave!).then((event) => path.setAttribute('d', traceWave(event)), () => {});
	}
}
