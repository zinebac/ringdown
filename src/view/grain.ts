// A square of soft noise that repeats without a seam, as brightness from 0 to 1.
export function makeGrain(size: number): Uint8Array<ArrayBuffer> {
	// The same numbers each time, so that the picture does not change between visits.
	let seed = 7;
	const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
	const sum = new Float32Array(size * size);
	for (let cells = 8, part = 0.5; cells <= size / 4; cells *= 2, part *= 0.55) {
		const knots = Float32Array.from({ length: cells * cells }, random);
		const step = cells / size;
		for (let y = 0; y < size; y++) {
			const [row, fy] = [Math.floor(y * step), (y * step) % 1];
			const [top, bottom, v] = [row * cells, ((row + 1) % cells) * cells, fy * fy * (3 - 2 * fy)];
			for (let x = 0; x < size; x++) {
				const [column, fx] = [Math.floor(x * step), (x * step) % 1];
				const [next, u] = [(column + 1) % cells, fx * fx * (3 - 2 * fx)];
				const above = knots[top + column] * (1 - u) + knots[top + next] * u;
				const below = knots[bottom + column] * (1 - u) + knots[bottom + next] * u;
				sum[y * size + x] += part * (above * (1 - v) + below * v);
			}
		}
	}
	const [low, high] = sum.reduce(([a, b], v) => [Math.min(a, v), Math.max(b, v)], [Infinity, -Infinity]);
	return Uint8Array.from(sum, (v) => ((v - low) / (high - low)) * 255);
}
