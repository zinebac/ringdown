import { fft, noisePower, powerAt, transform, type Spectrum } from '../src/physics/signal.ts';
import type { Wave } from './simulation.ts';

// Hz between which the detectors hear anything at all.
const HEARD = [20, 1500];
// The published time is this close, in seconds.
const NEAR = 0.3;
// Seconds in each stretch of recording that its noise is measured from.
const STRETCH = 4;

export interface Match {
	// How far the signal stands above the noise.
	snr: number;
	// Seconds from the start of the recording to the loudest moment.
	time: number;
	// The predicted wave as this detector should have felt it.
	fitted: Float64Array;
}

const empty = (length: number): Spectrum => ({ re: new Float64Array(length), im: new Float64Array(length) });

// Lets a recording begin and end in silence, over half a second.
export function taper(strain: Float64Array, rate: number): Float64Array {
	const edge = rate / 2;
	return strain.map((v, i) => {
		const inside = Math.min(i, strain.length - 1 - i);
		return inside < edge ? v * (0.5 - 0.5 * Math.cos((Math.PI * inside) / edge)) : v;
	});
}

export function measureNoise(strain: Float64Array, rate: number): (hertz: number) => number {
	const power = noisePower(strain, rate, STRETCH * rate);
	return (hertz) => powerAt(power, 1 / STRETCH, hertz);
}

// Slides the predicted wave along the recording and finds where it fits best, near a known time.
// Only time, phase and loudness are free.
export function match(strain: Float64Array, rate: number, noise: (hertz: number) => number, { cosine, sine, peak }: Wave, near: number): Match {
	const length = strain.length;
	const resolution = rate / length;
	// Discrete sums stand for integrals over time (twice) and frequency (once).
	const weight = (4 * resolution) / rate ** 2;
	const [d, c, s] = [strain, cosine, sine].map(transform);
	const fit = empty(length);
	let norm = 0;
	for (let k = 1; k < length / 2; k++) {
		const hertz = k * resolution;
		if (hertz < HEARD[0] || hertz > HEARD[1]) continue;
		const share = weight / noise(hertz);
		norm += share * (c.re[k] ** 2 + c.im[k] ** 2);
		// How well the wave fits at each shift: its cosine half as the real part, its sine half as the imaginary one.
		const [cr, ci] = [d.re[k] * c.re[k] + d.im[k] * c.im[k], d.im[k] * c.re[k] - d.re[k] * c.im[k]];
		const [sr, si] = [d.re[k] * s.re[k] + d.im[k] * s.im[k], d.im[k] * s.re[k] - d.re[k] * s.im[k]];
		fit.re[k] = (share / 2) * (cr - si);
		fit.im[k] = (share / 2) * (ci + sr);
		fit.re[length - k] = (share / 2) * (cr + si);
		fit.im[length - k] = (share / 2) * (sr - ci);
	}
	fft(fit, true);
	let best = 0;
	let shift = 0;
	for (let i = 0; i < length; i++) {
		if (Math.abs(((i + peak) % length) / rate - near) > NEAR) continue;
		const strength = Math.hypot(fit.re[i], fit.im[i]) * length;
		if (strength > best) [best, shift] = [strength, i];
	}
	const angle = Math.atan2(fit.im[shift], fit.re[shift]);
	const scale = best / norm;
	const fitted = Float64Array.from({ length }, (_, i) => {
		const j = (i - shift + length) % length;
		return scale * (Math.cos(angle) * cosine[j] + Math.sin(angle) * sine[j]);
	});
	return { snr: best / Math.sqrt(norm), time: ((shift + peak) % length) / rate, fitted };
}

// Divides a signal by the noise at each frequency and keeps the band where it can be seen.
export function whiten(values: Float64Array, rate: number, noise: (hertz: number) => number, [low, high]: [number, number]): Float64Array {
	const length = values.length;
	const spectrum = transform(values);
	const clean = empty(length);
	for (let k = 1; k < length / 2; k++) {
		const hertz = (k * rate) / length;
		const pass = 1 / Math.sqrt((1 + (low / hertz) ** 8) * (1 + (hertz / high) ** 8));
		const gain = pass / Math.sqrt((noise(hertz) * rate) / 2);
		for (const j of [k, length - k]) {
			clean.re[j] = spectrum.re[j] * gain;
			clean.im[j] = spectrum.im[j] * gain;
		}
	}
	fft(clean, true);
	return clean.re;
}

// Agreement between recording and prediction around the merger, 1 being perfect.
export function likeness(data: Float64Array, model: Float64Array, rate: number, time: number): number {
	let [both, seen, predicted] = [0, 0, 0];
	for (let i = Math.round((time - 0.1) * rate); i < (time + 0.03) * rate; i++) {
		both += data[i] * model[i];
		seen += data[i] ** 2;
		predicted += model[i] ** 2;
	}
	return both / Math.sqrt(seen * predicted);
}
