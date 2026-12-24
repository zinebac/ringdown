// Turns the public recordings of an event into the small file the site plays.
// Usage: node scripts/prepare.ts GW150914
import { writeFile } from 'node:fs/promises';
import type { Detector, MergerEvent } from '../src/event.ts';
import { SUN_SECONDS } from '../src/physics/constants.ts';
import { finalSpin } from '../src/physics/remnant.ts';
import { kept, madeWave, published, recordings, type Recording } from './archive.ts';
import { EVENTS } from './events.ts';
import { fitMass } from './fit.ts';
import { likeness, match, measureNoise, taper, whiten } from './match.ts';
import { followOrbit } from './orbit.ts';
import { heavier, readWave } from './simulation.ts';

const RATE = 4096;
// Seconds of recording kept around the loudest moment.
const BEFORE = 1;
const AFTER = 0.3;
// GW150914 is shown from 0.35 s before to 0.07 s after. Heavier holes are slower, lighter ones faster.
const WINDOW = [0.35, 0.07];
const REFERENCE = 66.2 * 1.09;
// The ripples view reaches 320 total masses out, where the wave is that much older.
const REACH = 330;

const round = (v: number, digits: number) => Number(v.toFixed(digits));

const name = process.argv[2] ?? 'GW150914';
if (!EVENTS[name]) throw new Error(`${name} is not described in scripts/events.ts.`);
const { catalog, simulation, band, fit, from } = EVENTS[name];
const about = await published(name, catalog);
const { mass_1_source: mass1, mass_2_source: mass2, final_mass_source: final, redshift, GPS } = about;
const total = mass1 + mass2;
const nu = (mass1 * mass2) / total ** 2;
// The expansion of the universe stretches the wave, so the detectors see heavier, slower holes.
const stretch = 1 + redshift;
const unit = total * stretch * SUN_SECONDS;
const scale = Math.min(1.5, (total * stretch) / REFERENCE);
const range: [number, number] = [round(-WINDOW[0] * scale, 4), round(WINDOW[1] * scale, 4)];

const text = simulation
	? (await kept(simulation.split('/').pop()!, simulation)).toString()
	: await madeWave(name, mass1 * stretch, mass2 * stretch, about.chi_eff, from, RATE);
const spin = Number(text.match(/final spin (\S+)/)?.[1] ?? finalSpin(nu));
const heard = await recordings(name, about, RATE);
const simulated = readWave(text, RATE, heard[0].strain.length);
const factor = fit ? fitMass(simulated, heard, RATE, GPS, fit) : 1;
const wave = factor === 1 ? simulated : heavier(simulated, factor);

// What one detector recorded beside what it should have, both without the noise that hides them.
function compare({ detector, start, strain }: Recording): Detector {
	const noise = measureNoise(strain, RATE);
	const quiet = taper(strain, RATE);
	const { snr, time, fitted } = match(quiet, RATE, noise, wave, GPS - start);
	const [data, model] = [quiet, fitted].map((values) => whiten(values, RATE, noise, band));
	const first = Math.round((time - BEFORE) * RATE);
	const cut = (values: Float64Array) => Array.from(values.slice(first, first + (BEFORE + AFTER) * RATE), (v) => round(v, 2));
	return {
		name: detector,
		snr: round(snr, 1),
		arrival: start + time,
		likeness: round(likeness(data, model, RATE, time), 3),
		strain: Number(fitted.reduce((most, v) => Math.max(most, Math.abs(v)), 0).toPrecision(3)),
		data: cut(data),
		model: cut(model),
	};
}

const lead = round(-range[0] + REACH * unit, 4);
const orbit = followOrbit(wave, { rate: RATE, unit: unit * factor, nu, left: final / total, spin, before: lead, after: range[1] + 0.01 });
// Slow orbits need fewer samples.
const every = scale > 0.6 ? 4 : 1;

const event: MergerEvent = {
	name, mass1, mass2, final, redshift,
	distance: about.luminosity_distance,
	spin: round(spin, 2),
	fitted: round(factor, 4),
	band, range,
	publishedSnr: about.network_matched_filter_snr,
	source: new URL(about.reference, 'https://gwosc.org').href,
	rate: RATE,
	before: BEFORE,
	detectors: heard.map(compare),
	orbit: {
		rate: RATE / every,
		before: lead,
		moments: orbit.filter((_, i) => i % every === 0).map(([p, f, w, d]) => [round(p, 3), round(f, 4), round(w, 3), round(d, 3)]),
	},
};
await writeFile(`public/events/${name}.json`, JSON.stringify(event));

for (const { name: detector, snr, likeness, strain } of event.detectors) console.log(`${detector}: ${snr} above noise, likeness ${likeness}, strain ${strain}`);
console.log(`${name}: published ${event.publishedSnr} above noise, final spin ${event.spin}, mass factor ${event.fitted}`);
