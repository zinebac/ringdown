import { fft, transform } from '../src/physics/signal.ts';

export interface Wave {
	cosine: Float64Array;
	sine: Float64Array;
	// Sample at which the wave is loudest, and the last sample of the simulation.
	peak: number;
	end: number;
}

// Reads a simulated wave (time and strain on each line) and works out its other half, the same wave
// a quarter turn later, which gives its phase and loudness at every moment.
export function readWave(text: string, rate: number, length: number): Wave {
	const rows = text.trim().split('\n').filter((line) => !line.startsWith('#')).map((line) => line.trim().split(/\s+/).map(Number));
	if (Math.abs((rows[1][0] - rows[0][0]) * rate - 1) > 1e-3) throw new Error('The simulation and the recording have different sample rates.');
	const cosine = new Float64Array(length);
	rows.forEach(([, strain], i) => (cosine[i] = strain));
	const w = transform(cosine);
	const turned = { re: new Float64Array(length), im: new Float64Array(length) };
	for (let k = 1; k < length / 2; k++) {
		[turned.re[k], turned.im[k]] = [w.im[k], -w.re[k]];
		[turned.re[length - k], turned.im[length - k]] = [-w.im[length - k], w.re[length - k]];
	}
	fft(turned, true);
	const sine = turned.re;
	let peak = 0;
	for (let i = 0; i < rows.length; i++) if (Math.hypot(cosine[i], sine[i]) > Math.hypot(cosine[peak], sine[peak])) peak = i;
	return { cosine, sine, peak, end: rows.length - 1 };
}

// The same wave from holes `factor` times as heavy: everything takes that much longer.
export function heavier(wave: Wave, factor: number): Wave {
	const length = wave.cosine.length;
	const stretched = (values: Float64Array) => Float64Array.from({ length }, (_, i) => {
		const at = i / factor;
		const k = Math.floor(at);
		if (k < 1 || k + 2 > wave.end) return 0;
		// A cubic through the four nearest samples.
		const [a, b, c, d] = [values[k - 1], values[k], values[k + 1], values[k + 2]];
		const t = at - k;
		return b + (t / 2) * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
	});
	return { cosine: stretched(wave.cosine), sine: stretched(wave.sine), peak: Math.round(wave.peak * factor), end: Math.floor((wave.end - 2) * factor) };
}
