import { fft, transform } from '../physics/signal.ts';

const ROWS = 72;
const COLUMNS = 900;
// Width of each frequency's filter, as a share of that frequency.
const WIDTH = 0.13;

// From quiet to loud.
const SCALE = [[4, 6, 12], [18, 32, 74], [70, 78, 150], [196, 92, 92], [255, 176, 92], [255, 246, 226]];

function shade(value: number): number[] {
	const at = Math.min(0.9999, Math.max(0, value)) * (SCALE.length - 1);
	const i = Math.floor(at);
	return SCALE[i].map((v, c) => v + (SCALE[i + 1][c] - v) * (at - i));
}

export interface Picture {
	image: HTMLCanvasElement;
	// Height of a frequency, 0 at the bottom and 1 at the top.
	height: (hertz: number) => number;
}

// How loud one tone is at each moment.
export function filtered(spectrum: { re: Float64Array; im: Float64Array }, rate: number, hertz: number): Float64Array {
	const length = spectrum.re.length;
	const [re, im] = [new Float64Array(length), new Float64Array(length)];
	for (let k = 1; k < length / 2; k++) {
		const off = ((k * rate) / length - hertz) / (WIDTH * hertz);
		if (Math.abs(off) > 4) continue;
		const gain = 2 * Math.exp((-off * off) / 2);
		[re[k], im[k]] = [spectrum.re[k] * gain, spectrum.im[k] * gain];
	}
	fft({ re, im }, true);
	return re.map((v, i) => Math.hypot(v, im[i]) / Math.sqrt(hertz));
}

export function drawSpectrogram(data: number[], rate: number, before: number, [from, to]: [number, number], [low, high]: [number, number]): Picture {
	const image = document.createElement('canvas');
	[image.width, image.height] = [COLUMNS, ROWS];
	const pen = image.getContext('2d')!;
	const pixels = pen.createImageData(COLUMNS, ROWS);
	const length = 2 ** Math.ceil(Math.log2(data.length));
	const spectrum = transform(Float64Array.from({ length }, (_, i) => data[i] ?? 0));
	const span = Math.log(high / low);
	const rows = Array.from({ length: ROWS }, (_, row) => filtered(spectrum, rate, low * Math.exp((span * (ROWS - 0.5 - row)) / ROWS)));
	const at = (column: number) => Math.round((from + ((to - from) * column) / COLUMNS + before) * rate);
	let loudest = 0;
	for (const row of rows) for (let x = 0; x < COLUMNS; x++) loudest = Math.max(loudest, row[at(x)]);
	rows.forEach((row, y) => {
		for (let x = 0; x < COLUMNS; x++) pixels.data.set([...shade((row[at(x)] / loudest) ** 1.15), 255], (y * COLUMNS + x) * 4);
	});
	pen.putImageData(pixels, 0, 0);
	return { image, height: (hertz) => Math.log(hertz / low) / span };
}
