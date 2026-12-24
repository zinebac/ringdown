import { momentAt, type Detector, type MergerEvent } from '../event.ts';
import { drawSpectrogram, type Picture } from './spectrogram.ts';

export interface Timeline {
	draw: (time: number) => void;
	show: (detector: Detector) => void;
	// Shows tones over time instead of the signal itself.
	tones: boolean;
	// The recording at this moment, 1 being its loudest.
	recorded: (time: number) => number;
}

// How far each key moves, as a share of the whole.
const KEYS: Record<string, number> = { ArrowLeft: -0.005, ArrowRight: 0.005, PageDown: -0.05, PageUp: 0.05, Home: -1, End: 1 };

// The recorded signal is the timeline: dragging along it moves the black holes.
export function createTimeline(canvas: HTMLCanvasElement, event: MergerEvent, onSeek: (time: number) => void): Timeline {
	const { rate, before, range, band } = event;
	const pen = canvas.getContext('2d')!;
	const span = range[1] - range[0];
	const pictures = new Map<string, Picture>();
	const [first, last] = range.map((time) => (time + before) * rate);
	const loudest = new Map(event.detectors.map(({ name, data }) => [name, Math.max(...data.slice(first, last).map(Math.abs))]));
	let detector = event.detectors[0];
	let now = range[0];
	let [width, height] = [0, 0];
	const place = (time: number) => ((time - range[0]) / span) * width;

	function line(values: number[], colour: string, thickness: number, until: number) {
		pen.beginPath();
		const tall = (height * 0.47) / loudest.get(detector.name)!;
		for (let i = Math.floor(first); i <= (until + before) * rate; i++) pen.lineTo(place(i / rate - before), height / 2 - values[i] * tall);
		pen.strokeStyle = colour;
		pen.lineWidth = thickness;
		pen.stroke();
	}

	function signal() {
		line(detector.data, 'rgb(158 180 214 / .38)', 1, range[1]);
		line(detector.model, 'rgb(255 190 120 / .28)', 1.5, range[1]);
		line(detector.model, 'rgb(255 176 92)', 3, now);
		line(detector.data, 'rgb(214 227 250)', 1.25, now);
	}

	function spectrogram() {
		if (!pictures.has(detector.name)) pictures.set(detector.name, drawSpectrogram(detector.data, rate, before, range, band));
		const { image, height: up } = pictures.get(detector.name)!;
		pen.globalAlpha = 0.5;
		pen.drawImage(image, 0, 0, width, height);
		pen.globalAlpha = 1;
		const x = place(now);
		if (x >= 1) pen.drawImage(image, 0, 0, (image.width * x) / width, image.height, 0, 0, x, height);
		// The tone the prediction has at each moment.
		pen.beginPath();
		for (let time = range[0]; time <= Math.min(now, range[1] / 4); time += span / 400) pen.lineTo(place(time), height * (1 - up(momentAt(event, time).hertz)));
		pen.setLineDash([5, 5]);
		pen.strokeStyle = '#fff';
		pen.lineWidth = 1.5;
		pen.stroke();
		pen.setLineDash([]);
		pen.font = '600 12px "Schibsted Grotesk Variable", system-ui';
		pen.fillStyle = '#d5deee';
		for (const hertz of [50, 100, 200, 500]) if (up(hertz) > 0.06 && up(hertz) < 0.9) pen.fillText(`${hertz} Hz`, 8, height * (1 - up(hertz)) + 4);
	}

	const seek = (at: PointerEvent) => {
		const box = canvas.getBoundingClientRect();
		move(range[0] + ((at.clientX - box.left) / box.width) * span);
	};
	const move = (time: number) => onSeek(Math.min(range[1], Math.max(range[0], time)));
	canvas.addEventListener('pointerdown', (at) => {
		canvas.setPointerCapture(at.pointerId);
		seek(at);
	});
	canvas.addEventListener('pointermove', (at) => {
		if (canvas.hasPointerCapture(at.pointerId)) seek(at);
	});
	canvas.addEventListener('keydown', (pressed) => {
		const step = KEYS[pressed.key];
		if (!step) return;
		pressed.preventDefault();
		move(now + step * span);
	});
	canvas.ariaValueMin = String(Math.round(range[0] * 1000));
	canvas.ariaValueMax = String(Math.round(range[1] * 1000));

	const timeline: Timeline = {
		tones: false,
		show: (next) => (detector = next),
		recorded: (time) => detector.data[Math.round((time + before) * rate)] / loudest.get(detector.name)!,
		draw(time) {
			now = time;
			const ratio = Math.min(2, devicePixelRatio);
			[width, height] = [canvas.clientWidth, canvas.clientHeight];
			const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
			if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
			pen.setTransform(ratio, 0, 0, ratio, 0, 0);
			pen.clearRect(0, 0, width, height);
			pen.lineJoin = 'round';
			(timeline.tones ? spectrogram : signal)();
			pen.fillStyle = '#fff';
			pen.fillRect(Math.min(width - 2, Math.max(0, place(now) - 1)), 0, 2, height);
			const ms = Math.round(Math.abs(now) * 1000);
			canvas.ariaValueNow = String(Math.round(now * 1000));
			canvas.ariaValueText = `${ms} milliseconds ${now < 0 ? 'before' : 'after'} the loudest moment`;
		},
	};
	return timeline;
}
