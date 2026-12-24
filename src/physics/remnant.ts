// What is left after two non-spinning black holes merge. `nu` is m1 m2 / (m1 + m2)^2.

// Spin of the final hole, fitted to supercomputer simulations (Berti et al. 2007).
export const finalSpin = (nu: number) => 2 * Math.sqrt(3) * nu - 3.871 * nu ** 2 + 4.028 * nu ** 3;

export interface Ringing {
	// Angular frequency and damping time of the wave, in units of the final mass.
	omega: number;
	tau: number;
}

// The tone a disturbed black hole rings with (Berti, Cardoso & Will 2006, l = m = 2, n = 0).
export function ringing(spin: number): Ringing {
	const omega = 1.5251 - 1.1568 * (1 - spin) ** 0.1292;
	const quality = 0.7 + 1.4187 * (1 - spin) ** -0.499;
	return { omega, tau: (2 * quality) / omega };
}
