import assert from 'node:assert/strict';
import { test } from 'node:test';
import { yearsAgo } from '../src/physics/age.ts';

test('a wave from nearby left a Hubble time times its redshift ago', () => {
	assert.ok(Math.abs(yearsAgo(0.001) - 0.01443) < 0.0001);
});

test('looking back to redshift 1 is 7.9 billion years, and to the start 13.8', () => {
	assert.ok(Math.abs(yearsAgo(1) - 7.94) < 0.05);
	assert.ok(yearsAgo(1000) < 14);
});
