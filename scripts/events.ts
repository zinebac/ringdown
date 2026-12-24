export interface Source {
	// Path in the archive's catalogue.
	catalog: string;
	// A simulated wave published for this very event. Without one, scripts/waveform.py makes it.
	simulation?: string;
	// Frequencies kept, in Hz: where the signal is and the detectors are quiet.
	band: [number, number];
	// How far the mass may be fitted, as a share: within the published uncertainty.
	fit?: number;
	// Frequency at which the made wave starts.
	from: number;
}

export const EVENTS: Record<string, Source> = {
	GW150914: { catalog: 'GWTC-1-confident/GW150914/v3', simulation: 'https://gwosc.org/s/events/GW150914/GW150914_4_NR_waveform.txt', band: [35, 350], from: 15 },
	GW250114: { catalog: 'GWTC-5.0/GW250114_082203/v2', band: [30, 400], fit: 0.03, from: 15 },
	GW231123: { catalog: 'GWTC-4.1/GW231123_135430/v3', band: [20, 200], fit: 0.1, from: 6 },
	GW190814: { catalog: 'GWTC-2.1-confident/GW190814/v3', band: [30, 700], fit: 0.03, from: 20 },
	GW240925: { catalog: 'GWTC-5.0/GW240925_005809/v2', band: [30, 1000], fit: 0.05, from: 20 },
};
