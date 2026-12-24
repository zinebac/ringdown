import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CATALOG, chosen } from '../src/catalog.ts';
import { momentAt, type MergerEvent } from '../src/event.ts';
import { drawnDistance } from '../src/physics/orbit.ts';
import { filtered } from '../src/ui/spectrogram.ts';
import { transform } from '../src/physics/signal.ts';

const load = (name: string): MergerEvent => JSON.parse(readFileSync(new URL(`../public/events/${name}.json`, import.meta.url), 'utf8'));

for (const entry of CATALOG) {
	const event = load(entry.name);
	const { orbit, range, rate, before, detectors } = event;

	test(`${entry.name}: the chooser shows the masses of the event`, () => assert.deepEqual([entry.mass1, entry.mass2], [event.mass1, event.mass2]));

	test(`${entry.name}: the signal is about as strong as the published one`, () => {
		const snr = Math.hypot(...detectors.map((d) => d.snr));
		assert.ok(Math.abs(snr / event.publishedSnr - 1) < 0.1, `${snr}`);
	});

	test(`${entry.name}: light can cross between the detectors in the time measured`, () => {
		const [h, l] = [detectors.find((d) => d.name === 'H1')!, detectors.find((d) => d.name === 'L1')!];
		assert.ok(Math.abs(h.arrival - l.arrival) < 0.0105);
	});

	test(`${entry.name}: the holes never turn back, and close in until they merge`, () => {
		const { moments } = orbit;
		for (let i = 1; i < moments.length; i++) assert.ok(moments[i][0] > moments[i - 1][0], `turned back at ${i}`);
		assert.ok(momentAt(event, range[0]).distance > momentAt(event, range[0] / 4).distance);
		assert.ok(!momentAt(event, range[0] / 7).merged);
		assert.ok(momentAt(event, 0).merged);
	});

	test(`${entry.name}: there is enough recording and orbit for what is shown`, () => {
		assert.ok(-range[0] < before && (range[1] + before) * rate < detectors[0].data.length);
		// The ripples look this far back: light crossing 320 total masses.
		const delay = 320 * (event.mass1 + event.mass2) * (1 + event.redshift) * 4.9255e-6;
		assert.ok(orbit.before + range[0] > delay * 0.99, `${orbit.before + range[0]} < ${delay}`);
		assert.ok(orbit.moments.length / orbit.rate - orbit.before >= range[1]);
	});
}

test('Livingston hears GW150914 6.9 ms before Hanford, as published', () => {
	const [h, l] = load('GW150914').detectors;
	const ms = (h.arrival - l.arrival) * 1000;
	assert.ok(ms > 6.4 && ms < 7.5, `${ms}`);
});

test('the prediction nearly equals the clearest recording', () => load('GW250114').detectors.forEach((d) => assert.ok(d.likeness > 0.97)));

test('an address opens its own merger, and any other the first', () => {
	assert.equal(chosen('/GW190814/').name, 'GW190814');
	assert.equal(chosen('/').name, CATALOG[0].name);
});

test('the drawn fall starts where the orbit ends', () => assert.ok(Math.abs(drawnDistance(-30, 0.04, 0.6, 0.25) - drawnDistance(-31, 0.04, 0.6, 0.25)) < 0.05));

test('the spectrogram is loudest at the tone that was played', () => {
	const spectrum = transform(Float64Array.from({ length: 4096 }, (_, i) => Math.sin((2 * Math.PI * 120 * i) / 4096)));
	const loud = (hertz: number) => filtered(spectrum, 4096, hertz)[2048] * Math.sqrt(hertz);
	assert.ok(loud(120) > 1.8 * loud(150) && loud(120) > 1.8 * loud(90));
});
