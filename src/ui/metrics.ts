import type { MergerEvent, Moment } from '../event.ts';

// Three live figures: the orbit until the holes merge, then the hole that is left.
export function listMetrics({ final, spin }: MergerEvent, { merged, km, speed, hertz }: Moment): string {
	const figures: Array<[label: string, value: number, unit: string]> = merged
		? [['Final mass', final, 'Suns'], ['Spin', Math.round(spin * 100), '% of the limit']]
		: [['Distance apart', Math.round(km / 5) * 5, 'km'], ['Speed', Math.round(speed * 100), '% of light']];
	figures.push(['Wave', Math.round(hertz), 'Hz']);
	return figures.map(([label, value, unit]) => `<div><dt>${label}</dt><dd>${value}<small>${unit.startsWith('%') ? '' : ' '}${unit}</small></dd></div>`).join('');
}
