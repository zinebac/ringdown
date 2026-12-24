import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const stars = readFileSync('public/sky/stars.bin');
const star = (i: number) => {
	const [x, y, z] = [0, 2, 4].map((k) => stars.readInt16LE(i * 8 + k) / 32767);
	const degrees = 180 / Math.PI;
	return { l: (Math.atan2(-x, -z) * degrees + 360) % 360, b: Math.asin(y) * degrees, magnitude: (stars[i * 8 + 6] / 255) * 11 - 2 };
};

// Galactic longitude and latitude, as published by SIMBAD.
test('the brightest stars are where they are in the sky', () => {
	for (const [i, l, b, magnitude] of [[0, 227.23, -8.89, -1.44], [1, 261.21, -25.29, -0.72], [4, 67.45, 19.24, 0.03]]) {
		const found = star(i);
		assert.ok(Math.abs(found.l - l) < 0.05 && Math.abs(found.b - b) < 0.05, `star ${i} is at ${found.l}, ${found.b}`);
		assert.ok(Math.abs(found.magnitude - magnitude) < 0.15, `star ${i} has magnitude ${found.magnitude}`);
	}
});

test('stars are listed from the brightest', () => {
	for (let i = 1; i < stars.length / 8; i++) assert.ok(stars[i * 8 + 6] >= stars[i * 8 - 2]);
});
