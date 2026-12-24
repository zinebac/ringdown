import type { Entry } from '../catalog.ts';
import type { MergerEvent, Moment } from '../event.ts';
import type { ViewName } from '../view/views.ts';

export const PLACES = { H1: 'Hanford, Washington', L1: 'Livingston, Louisiana' } as const;

export const LABELS: Record<ViewName, string> = {
	light: 'Two black holes bending the starlight behind them',
	ripples: 'Gravitational waves spreading from two black holes',
	detector: 'The hanging mirror and laser beam inside a gravitational-wave detector',
};

// What is not real in each view.
export const NOTES: Record<ViewName, string> = {
	light: 'The glowing gas is added: a pair like this most likely had none',
	ripples: 'Height shows how much space stretches, hugely exaggerated',
	detector: 'Modelled in 3D: the laser made visible, the swing hugely exaggerated',
};

// What is happening at this moment, in one sentence.
export function tell(view: ViewName, { pair }: Entry, { mass1, mass2, final, range }: MergerEvent, { merged }: Moment, time: number): string {
	const early = time < range[0] / 7;
	const late = time > range[1] / 6;
	if (view === 'ripples') {
		if (!merged) return early ? 'Space itself stretches (orange) and squeezes (blue), twice for each turn.' : 'The crests crowd together as the holes speed up.';
		return late ? 'The last ripples leave at the speed of light. Behind them, space is still.' : 'The strongest crest leaves the moment they touch.';
	}
	if (view === 'detector') {
		if (!merged) return early ? 'A 40 kg glass mirror hangs at the end of a 4 km arm. Mostly, it is noise that shakes it.' : 'A wave from another galaxy moves the mirror, and the laser measures it.';
		return late ? 'The wave has passed through the Earth. Only noise is left.' : 'The loudest moment. In reality, the mirror moves far less than a proton’s width.';
	}
	if (!merged) {
		if (!early) return 'Each turn is faster than the last, and they fall together.';
		return `${pair ?? `Two black holes, ${mass1} and ${mass2} times as heavy as the Sun, circle each other`}.`;
	}
	if (late) return `One black hole of ${final} Suns is left. It rings like a bell, then falls silent.`;
	return `They touch. ${(mass1 + mass2 - final).toFixed(1)} Suns’ worth of mass leaves as gravitational waves.`;
}
