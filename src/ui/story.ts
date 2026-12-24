import type { Entry } from '../catalog.ts';
import type { MergerEvent, Moment } from '../event.ts';

export const PLACES = { H1: 'Hanford, Washington', L1: 'Livingston, Louisiana' } as const;

// What is happening at this moment, in one sentence.
export function tell({ pair }: Entry, { mass1, mass2, final, range }: MergerEvent, { merged }: Moment, time: number): string {
	const early = time < range[0] / 7;
	const late = time > range[1] / 6;
	if (!merged) {
		if (!early) return 'Each turn is faster than the last, and they fall together.';
		return `${pair ?? `Two black holes, ${mass1} and ${mass2} times as heavy as the Sun, circle each other`}.`;
	}
	if (late) return `One black hole of ${final} Suns is left. It rings like a bell, then falls silent.`;
	return `They touch. ${(mass1 + mass2 - final).toFixed(1)} Suns’ worth of mass leaves as gravitational waves.`;
}
