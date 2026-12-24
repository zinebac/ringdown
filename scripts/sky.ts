// Prepares the sky: measured stars, turned to galactic directions, brightest first.
// Needs data/sky/hyg.csv from the HYG database. Usage: node scripts/sky.ts
import { readFileSync, writeFileSync } from 'node:fs';

const FAINTEST = 8.5;
const rad = Math.PI / 180;
// The north galactic pole, and the galactic longitude of the north celestial pole (J2000).
const [POLE_RA, POLE_DEC, NODE] = [192.85948 * rad, 27.12825 * rad, 122.93192 * rad];

const [head, ...lines] = readFileSync('data/sky/hyg.csv', 'utf8').trim().split('\n').map((line) => line.replaceAll('"', '').split(','));
const column = (name: string) => head.indexOf(name);
const [RA, DEC, MAG, CI] = ['rarad', 'decrad', 'mag', 'ci'].map(column);
const stars = lines.map((c) => ({ ra: Number(c[RA]), dec: Number(c[DEC]), mag: Number(c[MAG]), ci: Number(c[CI] || 0.5) }))
	// The Sun is not a star of the night sky.
	.filter(({ mag }) => mag > -2 && mag < FAINTEST)
	.sort((a, b) => a.mag - b.mag);

const out = Buffer.alloc(stars.length * 8);
stars.forEach(({ ra, dec, mag, ci }, i) => {
	const sinB = Math.sin(dec) * Math.sin(POLE_DEC) + Math.cos(dec) * Math.cos(POLE_DEC) * Math.cos(ra - POLE_RA);
	const b = Math.asin(sinB);
	const l = NODE - Math.atan2(Math.cos(dec) * Math.sin(ra - POLE_RA), Math.sin(dec) * Math.cos(POLE_DEC) - Math.cos(dec) * Math.sin(POLE_DEC) * Math.cos(ra - POLE_RA));
	// Up is the galactic pole; the centre of the Milky Way is straight ahead, along -z.
	[-Math.cos(b) * Math.sin(l), sinB, -Math.cos(b) * Math.cos(l)].forEach((v, k) => out.writeInt16LE(Math.round(v * 32767), i * 8 + k * 2));
	out.writeUInt8(Math.round(((mag + 2) / 11) * 255), i * 8 + 6);
	out.writeUInt8(Math.round(Math.min(1, Math.max(0, (ci + 0.4) / 2.4)) * 255), i * 8 + 7);
});
writeFileSync('public/sky/stars.bin', out);
console.log(stars.length, 'stars', out.length, 'bytes');
