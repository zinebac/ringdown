import type { Recording } from './archive.ts';
import { match, measureNoise, taper } from './match.ts';
import { heavier, type Wave } from './simulation.ts';

// Light holes circle hundreds of times in the recording, so a mass rounded to three digits puts the
// wave out of step. This finds the mass, as a factor of the published one, that fits best.
export function fitMass(wave: Wave, recordings: Recording[], rate: number, gps: number, within: number): number {
	const ready = recordings.map(({ strain, start }) => ({
		strain: taper(strain, rate), noise: measureNoise(strain, rate), near: gps - start,
	}));
	const strength = (factor: number) => {
		const changed = heavier(wave, factor);
		return Math.hypot(...ready.map(({ strain, noise, near }) => match(strain, rate, noise, changed, near).snr));
	};
	let best = { factor: 1, snr: strength(1) };
	for (let step = 0.002, reach = within; step > 0.0002; reach = step, step /= 4) {
		const middle = best.factor;
		for (let factor = middle - reach; factor <= middle + reach + 1e-9; factor += step) {
			const snr = strength(factor);
			if (snr > best.snr) best = { factor, snr };
		}
	}
	return best.factor;
}
