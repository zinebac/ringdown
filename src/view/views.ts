import type { MergerEvent } from '../event.ts';
import { createChamber } from './chamber.ts';
import { createLight, type LightView } from './light.ts';
import { createRipples } from './ripples.ts';
import { paintSky } from './sky.ts';
import type { Stage, View } from './stage.ts';

export type ViewName = 'light' | 'ripples' | 'detector';

export interface Views {
	light: LightView;
	load: (name: ViewName) => Promise<View>;
}

export async function createViews({ gl, deep }: Stage, event: MergerEvent): Promise<Views> {
	const small = matchMedia('(pointer: coarse)').matches;
	const sky = await paintSky(gl, small ? 1536 : 2048, deep);
	const light = createLight(gl, event, sky);
	const ripples = createRipples(gl, event, sky);
	let chamber: Promise<View> | undefined;
	return {
		light,
		async load(name) {
			if (name === 'light') return light;
			if (name === 'ripples') return ripples;
			// Its pictures are large, so they wait until somebody wants to see them.
			return (chamber ??= createChamber(gl, small));
		},
	};
}
