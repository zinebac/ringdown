import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CATALOG } from '../src/catalog.ts';
import { traceWave } from '../src/ui/chooser.ts';

for (const { name } of CATALOG) {
	test(`${name}: its wave fills the row and is loudest near the merger`, () => {
		const event = JSON.parse(readFileSync(new URL(`../public/events/${name}.json`, import.meta.url), 'utf8'));
		const points = traceWave(event).slice(1).split('L').map((point) => point.split(' ').map(Number));
		assert.deepEqual([points[0][0], points.at(-1)![0]], [0, 1000]);
		const [at, height] = points.reduce((a, b) => (Math.abs(b[1] - 50) > Math.abs(a[1] - 50) ? b : a));
		assert.equal(Math.abs(height - 50), 46);
		assert.ok(at > 690 && at < 790, `loudest at ${at}`);
	});
}
