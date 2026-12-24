// Fourier transforms and noise measurement, for real signals whose length is a power of two.
export interface Spectrum {
	re: Float64Array;
	im: Float64Array;
}

export function fft({ re, im }: Spectrum, inverse = false): void {
	const n = re.length;
	for (let i = 1, j = 0; i < n; i++) {
		let bit = n >> 1;
		for (; j & bit; bit >>= 1) j ^= bit;
		j ^= bit;
		if (i < j) {
			[re[i], re[j]] = [re[j], re[i]];
			[im[i], im[j]] = [im[j], im[i]];
		}
	}
	for (let size = 2; size <= n; size *= 2) {
		const angle = ((inverse ? 2 : -2) * Math.PI) / size;
		for (let k = 0; k < size / 2; k++) {
			const [c, s] = [Math.cos(angle * k), Math.sin(angle * k)];
			for (let i = k; i < n; i += size) {
				const j = i + size / 2;
				const [x, y] = [re[j] * c - im[j] * s, re[j] * s + im[j] * c];
				re[j] = re[i] - x;
				im[j] = im[i] - y;
				re[i] += x;
				im[i] += y;
			}
		}
	}
	if (inverse) for (let i = 0; i < n; i++) (re[i] /= n), (im[i] /= n);
}

export function transform(values: ArrayLike<number>): Spectrum {
	const spectrum = { re: Float64Array.from(values), im: new Float64Array(values.length) };
	fft(spectrum);
	return spectrum;
}

// Noise power per Hz at each frequency: the median over overlapping stretches (Welch's method),
// so that the short signal itself hardly counts. `size` samples per stretch.
export function noisePower(data: Float64Array, rate: number, size: number): Float64Array {
	const window = Float64Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
	const norm = window.reduce((sum, w) => sum + w * w, 0) * rate;
	const all: Float64Array[] = [];
	for (let from = 0; from + size <= data.length; from += size / 2) {
		const { re, im } = transform(window.map((w, i) => w * data[from + i]));
		all.push(Float64Array.from({ length: size / 2 + 1 }, (_, k) => (2 * (re[k] ** 2 + im[k] ** 2)) / norm));
	}
	// The median of noise power is lower than its mean; this is the ratio for this many stretches.
	let bias = 0;
	for (let i = 1; i <= all.length; i++) bias += (i % 2 ? 1 : -1) / i;
	return Float64Array.from({ length: size / 2 + 1 }, (_, k) => {
		const sorted = all.map((power) => power[k]).sort((a, b) => a - b);
		const middle = sorted.length >> 1;
		return (sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2) / bias;
	});
}

export function powerAt(power: Float64Array, resolution: number, frequency: number): number {
	const at = Math.min(power.length - 1.001, frequency / resolution);
	const k = Math.floor(at);
	return power[k] + (power[k + 1] - power[k]) * (at - k);
}
