import type { MergerEvent } from '../event.ts';
import { createLight, type LightView } from './light.ts';
import { createRipples } from './ripples.ts';
import { paintSky } from './sky.ts';
import type { Stage, View } from './stage.ts';

export type ViewName = 'light' | 'ripples';

export interface Views {
	light: LightView;
	ripples: View;
}

export async function createViews({ gl, deep }: Stage, event: MergerEvent): Promise<Views> {
	const small = matchMedia('(pointer: coarse)').matches;
	const sky = await paintSky(gl, small ? 1536 : 2048, deep);
	return { light: createLight(gl, event, sky), ripples: createRipples(gl, event, sky) };
}
