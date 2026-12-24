import type { MergerEvent } from '../src/event.ts';
import { drawnDistance } from '../src/physics/orbit.ts';
import { ringing } from '../src/physics/remnant.ts';
import type { Wave } from './simulation.ts';

type Moment = MergerEvent['orbit']['moments'][number];

interface Options {
	rate: number;
	// Total mass in seconds, as the detectors see it.
	unit: number;
	nu: number;
	// Share of the mass that is left, and the final hole's spin.
	left: number;
	spin: number;
	// Seconds around the loudest moment.
	before: number;
	after: number;
}

// Phase, frequency, loudness and distance at each sample, read off the wave: it turns twice for
// each turn of the holes. Once it has nearly died out its phase is lost in rounding, so the final
// hole keeps the tone it is known to ring with.
export function followOrbit({ cosine, sine, peak, end }: Wave, { rate, unit, nu, left, spin, before, after }: Options): Moment[] {
	const loud = (i: number) => Math.hypot(cosine[i], sine[i]) / Math.hypot(cosine[peak], sine[peak]);
	// Angle between two samples of the wave.
	const turned = (i: number) => Math.abs(Math.atan2(
		sine[i + 1] * cosine[i] - cosine[i + 1] * sine[i],
		cosine[i + 1] * cosine[i] + sine[i + 1] * sine[i],
	));
	const ring = ringing(spin);
	const orbit: Moment[] = [];
	let phase = 0;
	let faded = 0;
	for (let i = peak - Math.round(before * rate); i < peak + after * rate; i++) {
		if (!faded && i > peak && (i >= end - 1 || loud(i) < 0.1)) faded = i;
		const turn = faded ? ring.omega / left / unit / rate : turned(i);
		phase += turn / 2;
		const wave = faded ? 0.1 * Math.exp(-(i - faded) / rate / unit / (ring.tau * left)) : loud(i);
		const frequency = (turn / 2) * rate * unit;
		orbit.push([phase, frequency, wave, drawnDistance((i - peak) / rate / unit, frequency, wave, nu)]);
	}
	return orbit;
}
