import type { MergerEvent, Moment } from '../event.ts';

// Position and mass of both holes. Each circles the point between them, the lighter one further out.
export function placeHoles({ mass1, mass2 }: MergerEvent, { phase, distance, mass }: Moment): number[] {
	const [first, second] = [(mass1 / (mass1 + mass2)) * mass, (mass2 / (mass1 + mass2)) * mass];
	const [x, z] = [Math.cos(phase) * distance, -Math.sin(phase) * distance];
	return [x * second, 0, z * second, first, -x * first, 0, -z * first, second];
}
