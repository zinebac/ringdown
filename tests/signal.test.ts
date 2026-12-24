import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fft, transform } from '../src/physics/signal.ts';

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
