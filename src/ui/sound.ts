import type { Detector } from '../event.ts';
import { fft, transform } from '../physics/signal.ts';

// Most of the signal is too low for small speakers, so it is also played this much higher.
const RAISE_HZ = 400;
const SMOOTH = 8;

// The same recording with every tone moved up by `hertz`, and enough samples for a browser to play.
export function prepareSound(data: number[], rate: number, hertz: number): Float32Array<ArrayBuffer> {
	const length = 2 ** Math.ceil(Math.log2(data.length * 1.1));
	const fade = rate * 0.05;
	const spectrum = transform(Float64Array.from({ length }, (_, i) => (data[i] ?? 0) * Math.min(1, i / fade, Math.max(0, data.length - i) / fade)));
	const wide = { re: new Float64Array(length * SMOOTH), im: new Float64Array(length * SMOOTH) };
	// Positive frequencies only, so that moving them does not fold any back.
	for (let k = 1; k < length / 2; k++) {
		wide.re[k] = 2 * spectrum.re[k];
		wide.im[k] = 2 * spectrum.im[k];
	}
	fft(wide, true);
	const sound = Float32Array.from({ length: data.length * SMOOTH }, (_, i) => {
		const turn = (2 * Math.PI * hertz * i) / (rate * SMOOTH);
		return wide.re[i] * Math.cos(turn) - wide.im[i] * Math.sin(turn);
	});
	const loudest = sound.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
	return sound.map((v) => (v / loudest) * 0.9);
}

export interface Playing {
	// Which pass is heard and where it is, in seconds from the loudest moment. Null once it is over.
	where: () => { raised: boolean; time: number } | null;
	stop: () => void;
	// As slow as the picture, instead of at real speed.
	slowed?: boolean;
}

let context: AudioContext | null = null;

// Ready to play. Without a working sound card the picture goes on in silence.
export async function audio(): Promise<AudioContext> {
	context ??= new AudioContext();
	await Promise.race([context.resume(), new Promise((done) => setTimeout(done, 800))]);
	return context;
}

// Plays the recording at its real speed, first as it is, then higher.
export async function play({ data }: Detector, rate: number, before: number): Promise<Playing> {
	const context = await audio();
	const length = data.length / rate;
	const gap = 0.5;
	const start = context.currentTime + 0.1;
	const sources = [0, RAISE_HZ].map((hertz, pass) => {
		const samples = prepareSound(data, rate, hertz);
		const buffer = context.createBuffer(1, samples.length, rate * SMOOTH);
		buffer.copyToChannel(samples, 0);
		const source = new AudioBufferSourceNode(context, { buffer });
		source.connect(context.destination);
		source.start(start + pass * (length + gap));
		return source;
	});
	return {
		where() {
			const passed = context.currentTime - start;
			if (passed >= 2 * length + gap) return null;
			const raised = passed >= length + gap / 2;
			return { raised, time: Math.min(length, Math.max(0, passed - (raised ? length + gap : 0))) - before };
		},
		stop: () => sources.forEach((source) => source.stop()),
	};
}
