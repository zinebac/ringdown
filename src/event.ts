import { SUN_KM, SUN_SECONDS } from './physics/constants.ts';
import { separation } from './physics/orbit.ts';

export type Station = 'H1' | 'L1';

export interface Detector {
	name: Station;
	snr: number;
	// When the loudest moment reached it, in GPS seconds.
	arrival: number;
	likeness: number;
	// The largest change in length it measured, as a share of its arms.
	strain: number;
	data: number[];
	model: number[];
}

// One merger, as written by scripts/prepare.ts. Masses are in Suns, distance in millions of parsecs.
export interface MergerEvent {
	name: string;
	mass1: number;
	mass2: number;
	final: number;
	redshift: number;
	distance: number;
	spin: number;
	// Mass that fits the recording best, as a factor of the published one.
	fitted: number;
	band: [number, number];
	// Seconds shown, from the loudest moment.
	range: [number, number];
	publishedSnr: number;
	source: string;
	rate: number;
	before: number;
	detectors: Detector[];
	// Total masses are the unit of its lengths and, for the frequency in radians, of its times.
	orbit: {
		rate: number;
		before: number;
		moments: Array<[phase: number, frequency: number, wave: number, distance: number]>;
	};
}

export interface Moment {
	phase: number;
	// Total masses.
	distance: number;
	// What is left of the total mass, 1 at the start. The loss is drawn over the short time when most of it happens.
	mass: number;
	wave: number;
	km: number;
	// Share of the speed of light, of one hole seen from the other.
	speed: number;
	hertz: number;
	merged: boolean;
}

export async function loadEvent(name: string): Promise<MergerEvent> {
	const response = await fetch(`${import.meta.env.BASE_URL}events/${name}.json`);
	if (!response.ok) throw new Error(`The recording of ${name} did not load.`);
	return response.json();
}

// `time` is in seconds from the loudest moment.
export function momentAt({ orbit, mass1, mass2, final, redshift, fitted, range }: MergerEvent, time: number): Moment {
	const at = Math.min(orbit.moments.length - 1.001, Math.max(0, (time + orbit.before) * orbit.rate));
	const [a, b] = [orbit.moments[Math.floor(at)], orbit.moments[Math.floor(at) + 1]];
	const [phase, frequency, wave, distance] = a.map((v, i) => v + (b[i] - v) * (at % 1));
	const total = mass1 + mass2;
	const lost = Math.min(1, Math.max(0, time / (range[1] / 3.5) + 0.5));
	return {
		phase, distance, wave,
		mass: 1 - (1 - final / total) * lost,
		km: separation(frequency, (mass1 * mass2) / total ** 2) * total * SUN_KM,
		speed: Math.cbrt(frequency),
		hertz: frequency / Math.PI / (total * (1 + redshift) * fitted * SUN_SECONDS),
		// Their horizons, each twice the mass of its hole in radius, touch.
		merged: distance < 2,
	};
}
