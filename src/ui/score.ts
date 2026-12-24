import { momentAt, type MergerEvent } from '../event.ts';
import { audio, type Playing } from './sound.ts';

// The film starts on this tone. All others keep their ratio to it.
const FIRST_HZ = 55;
const TAIL_S = 2.4;
const POINTS = 600;

// A hall for the sound to die away in.
function hall(context: AudioContext): ConvolverNode {
	const length = context.sampleRate * TAIL_S;
	const buffer = context.createBuffer(2, length, context.sampleRate);
	for (const side of [0, 1]) {
		const samples = buffer.getChannelData(side);
		for (let i = 0; i < length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
	}
	return new ConvolverNode(context, { buffer });
}

// The predicted wave as sound, as slow as the picture: its tone and loudness at every moment, moved to where
// speakers can play them. The recording itself is far too short to follow a slowed picture.
export async function playScore(event: MergerEvent, slower: number): Promise<Playing> {
	const context = await audio();
	const [from, to] = event.range;
	const length = (to - from) * slower;
	const moments = Array.from({ length: POINTS }, (_, i) => momentAt(event, from + ((to - from) * i) / (POINTS - 1)));
	const start = context.currentTime + 0.05;
	const begun = performance.now() + 50;

	const loudness = new GainNode(context, { gain: 0 });
	// Fades in at the start and out at the end.
	const fade = (i: number) => Math.min(1, i / 40, (POINTS - 1 - i) / 20);
	loudness.gain.setValueCurveAtTime(Float32Array.from(moments, ({ wave }, i) => 0.42 * wave ** 1.4 * fade(i)), start, length);
	const master = new GainNode(context);
	master.connect(context.destination);
	loudness.connect(master);
	loudness.connect(hall(context)).connect(new GainNode(context, { gain: 0.5 })).connect(master);
	// Overtones, because small speakers cannot play the lowest tones.
	const voices = [[1, 0.6], [2, 0.3], [3, 0.12]].map(([overtone, share]) => {
		const voice = new OscillatorNode(context);
		const tones = Float32Array.from(moments, ({ hertz }) => (hertz / moments[0].hertz) * FIRST_HZ * overtone);
		voice.frequency.setValueCurveAtTime(tones, start, length);
		voice.connect(new GainNode(context, { gain: share })).connect(loudness);
		voice.start(start);
		voice.stop(start + length);
		return voice;
	});
	return {
		slowed: true,
		// The page's clock moves evenly from frame to frame, the sound card's in jumps.
		where() {
			const passed = Math.max(0, performance.now() - begun) / 1000;
			return passed >= length + TAIL_S * 0.6 ? null : { raised: false, time: Math.min(to, from + passed / slower) };
		},
		stop() {
			master.gain.setTargetAtTime(0, context.currentTime, 0.05);
			voices.forEach((voice) => voice.stop(context.currentTime + 0.4));
		},
	};
}
