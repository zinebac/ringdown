// How long ago light or a wave left, in billions of years, from how much space has stretched since.
// Flat universe with the Planck 2018 values: 67.7 km/s per million parsecs, 31% matter.
export function yearsAgo(redshift: number): number {
	const [hubbleTime, matter, steps] = [977.8 / 67.7, 0.31, 400];
	let sum = 0;
	for (let i = 0; i < steps; i++) {
		const stretch = 1 + ((i + 0.5) / steps) * redshift;
		sum += 1 / (stretch * Math.sqrt(matter * stretch ** 3 + 1 - matter));
	}
	return (hubbleTime * sum * redshift) / steps;
}
