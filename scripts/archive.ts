import { execFile } from 'node:child_process';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { gunzipSync } from 'node:zlib';
import type { Station } from '../src/event.ts';

const ARCHIVE = 'https://gwosc.org/eventapi/json';
const SECONDS = 32;

// What the archive says about an event, as far as it is used here.
export interface Published {
	GPS: number;
	mass_1_source: number;
	mass_2_source: number;
	final_mass_source: number;
	redshift: number;
	luminosity_distance: number;
	chi_eff: number;
	network_matched_filter_snr: number;
	reference: string;
	strain: Array<{ detector: string; sampling_rate: number; duration: number; format: string; GPSstart: number; url: string }>;
}

export interface Recording {
	detector: Station;
	// GPS time of its first sample.
	start: number;
	strain: Float64Array;
}

// Reads a file from data/, fetching it the first time.
export async function kept(name: string, url: string): Promise<Buffer> {
	const path = `data/${name}`;
	try {
		return await readFile(path);
	} catch {
		const response = await fetch(url);
		if (!response.ok) throw new Error(`${url} answered ${response.status}`);
		const bytes = Buffer.from(await response.arrayBuffer());
		await mkdir('data', { recursive: true });
		await writeFile(path, bytes);
		return bytes;
	}
}

// Reads a file that one of the Python scripts writes, running it the first time.
async function made(path: string, script: string, ...options: Array<string | number>): Promise<string> {
	try {
		await access(path);
	} catch {
		await mkdir('data', { recursive: true });
		await promisify(execFile)('uv', ['run', script, ...options.map(String), path]);
	}
	return readFile(path, 'utf8');
}

export async function published(name: string, catalog: string): Promise<Published> {
	const answer = JSON.parse((await kept(`${name}.json`, `${ARCHIVE}/${catalog}/`)).toString()) as { events: Record<string, Published> };
	return Object.values(answer.events)[0];
}

const numbers = (text: string) => Float64Array.from(text.split('\n').filter((line) => line && !line.startsWith('#')), Number);

// The 32 s around an event from the two LIGO detectors. Older events have files that short;
// newer ones are cut out of an hour.
export async function recordings(name: string, { strain, GPS }: Published, rate: number): Promise<Recording[]> {
	const files = strain.filter((file) => ['H1', 'L1'].includes(file.detector) && file.sampling_rate === rate);
	const short = files.filter(({ duration, format }) => duration === SECONDS && format === 'txt');
	if (short.length) {
		return Promise.all(short.map(async ({ detector, GPSstart, url }) => {
			const text = gunzipSync(await kept(url.split('/').pop()!, url)).toString();
			return { detector: detector as Station, start: GPSstart, strain: numbers(text) };
		}));
	}
	const start = Math.floor(GPS) - SECONDS / 2;
	return Promise.all(files.filter(({ format }) => format === 'hdf5').map(async ({ detector, url }) => {
		const text = await made(`data/${name}-${detector}.txt`, 'scripts/recording.py', url, start, SECONDS);
		return { detector: detector as Station, start, strain: numbers(text) };
	}));
}

// The wave of two holes, masses as the detectors see them, both with the same spin along the orbit.
export function madeWave(name: string, mass1: number, mass2: number, spin: number, from: number, rate: number): Promise<string> {
	return made(`data/${name}-wave.txt`, 'scripts/waveform.py', mass1, mass2, spin, from, rate);
}
