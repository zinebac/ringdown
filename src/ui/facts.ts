import type { MergerEvent } from '../event.ts';
import { PLACES } from './story.ts';

const LIGHT_YEARS_PER_PARSEC = 3.2616;
const ARM_M = 4000;
const PROTON_M = 1.68e-15;

const power = (value: number) => {
	const [digits, exponent] = value.toExponential(1).split('e');
	return `${digits} × 10<sup>${exponent.replace('-', '−')}</sup>`;
};

// The numbers behind a merger, as rows of a table.
export function listFacts(event: MergerEvent): string {
	const { mass1, mass2, final, spin, distance, redshift, detectors, publishedSnr, fitted, band } = event;
	const strongest = detectors.reduce((a, b) => (a.strain > b.strain ? a : b));
	const change = strongest.strain * ARM_M;
	const snr = Math.hypot(...detectors.map((d) => d.snr));
	const rows: Array<[string, string]> = [
		['Before', `${mass1} and ${mass2} Suns`],
		['After', `${final} Suns, spinning at ${Math.round(spin * 100)}% of the limit`],
		['Turned into waves', `${(mass1 + mass2 - final).toFixed(1)} Suns of mass, by E = mc²`],
		['Distance', `${((distance * LIGHT_YEARS_PER_PARSEC) / 1000).toFixed(1)} billion light years`],
		['Stretched on the way', `${Math.round(redshift * 100)}%, by the expansion of the universe`],
		['Largest change in a 4 km arm', `${power(change)} m, 1/${Math.round(PROTON_M / change / 10) * 10} of a proton’s width`],
		['Signal above noise', `${snr.toFixed(1)} here, ${publishedSnr} published`],
		...detectors.map(({ name, likeness }): [string, string] => [`Prediction against ${PLACES[name].split(',')[0]}`, `${likeness.toFixed(2)}, 1 being perfect`]),
		['Tones kept', `${band[0]} to ${band[1]} Hz`],
	];
	if (fitted !== 1) rows.push(['Mass that fits best', `${((fitted - 1) * 100).toFixed(1).replace('-', '−')}% from the published value`]);
	return rows.map(([name, value]) => `<dt>${name}</dt><dd>${value}</dd>`).join('');
}
