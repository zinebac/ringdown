// Units: total mass = 1, for both distances and times.

// How far apart two holes are when they circle at this frequency: Kepler's law and its
// first correction from general relativity. `nu` is m1 m2 / (m1 + m2)^2.
export function separation(frequency: number, nu: number): number {
	const x = frequency ** (2 / 3);
	return 1 / x - 1 + nu / 3;
}

// The plunge takes about this long before the loudest moment.
const PLUNGE = 30;

// Distance to draw. During the plunge "distance" has no exact meaning any more, so this part is an
// illustration: the holes close in and touch, then the new hole wobbles as strongly as the wave.
export function drawnDistance(time: number, frequency: number, wave: number, nu: number): number {
	const progress = Math.min(1, Math.max(0, 1 + time / PLUNGE));
	const apart = Math.cos((progress * Math.PI) / 2) ** 2;
	return separation(frequency, nu) * apart + 0.5 * wave * (1 - apart);
}
