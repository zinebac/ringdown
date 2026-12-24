import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SUN_SECONDS } from '../src/physics/constants.ts';
import { separation } from '../src/physics/orbit.ts';
import { finalSpin, ringing } from '../src/physics/remnant.ts';

const near = (value: number, expected: number, within: number) => assert.ok(Math.abs(value - expected) <= within, `${value} is not within ${within} of ${expected}`);

// Exact values for a spin of 0.7, close to what this merger leaves. The fit is good to about 1% there.
test('a spinning hole rings with its known tone', () => {
	const { omega, tau } = ringing(0.7);
	near(omega, 0.5326, 0.006);
	near(tau, 12.38, 0.15);
});

test('two equal holes leave one with the spin found by simulations', () => near(finalSpin(0.25), 0.6864, 0.005));

test('the final hole of GW150914 rings near 250 Hz', () => {
	const hertz = ringing(finalSpin(0.2486)).omega / (2 * Math.PI * 63.1 * 1.09 * SUN_SECONDS);
	near(hertz, 250, 8);
});

test('far apart, the orbit follows Kepler', () => near(separation(1e-6, 0.25) / 1e4, 1, 1e-3));
