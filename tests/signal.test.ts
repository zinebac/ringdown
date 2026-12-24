import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fft, transform } from '../src/physics/signal.ts';
import { likeness, match, measureNoise, taper, whiten } from '../scripts/match.ts';

const RATE = 4096;

// The same noise every time.
function noise(length: number): Float64Array {
	let seed = 7;
	const next = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
	return Float64Array.from({ length }, () => Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next()));
}

test('a transform and its inverse give the signal back', () => {
	const values = noise(1024);
	const spectrum = transform(values);
	fft(spectrum, true);
	values.forEach((v, i) => assert.ok(Math.abs(v - spectrum.re[i]) < 1e-9));
});

test('a signal hidden in noise is found at the right time and strength', () => {
	const length = 32 * RATE;
	const [cosine, sine] = [new Float64Array(length), new Float64Array(length)];
	const peak = 2000;
	for (let i = 0; i < 2 * peak; i++) {
		const t = (i - peak) / RATE;
		const loud = Math.exp(-((t / 0.03) ** 2));
		cosine[i] = loud * Math.cos(2 * Math.PI * 120 * t);
		sine[i] = loud * Math.sin(2 * Math.PI * 120 * t);
	}
	const at = 15.4;
	const strength = 2;
	const data = noise(length).map((v, i) => v + strength * (cosine[i - Math.round(at * RATE) + peak] ?? 0));
	const power = measureNoise(data, RATE);
	const quiet = taper(data, RATE);
	const found = match(quiet, RATE, power, { cosine, sine, peak, end: 2 * peak }, at);
	assert.ok(Math.abs(found.time - at) < 0.002, `found at ${found.time}`);
	const expected = strength * Math.sqrt(cosine.reduce((sum, v) => sum + v * v, 0));
	assert.ok(Math.abs(found.snr - expected) < 3, `strength ${found.snr}, expected ${expected}`);
	const [seen, predicted] = [quiet, found.fitted].map((values) => whiten(values, RATE, power, [35, 350]));
	assert.ok(likeness(seen, predicted, RATE, found.time) > 0.8);
});
