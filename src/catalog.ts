export interface Entry {
	name: string;
	date: string;
	// One line on why this merger matters.
	line: string;
	mass1: number;
	mass2: number;
	// What the two were, when they were not both surely black holes.
	pair?: string;
}

// The first one opens the site. Masses are in Suns.
export const CATALOG: Entry[] = [
	{ name: 'GW250114', date: '14 January 2025', line: 'The clearest black hole merger recorded so far', mass1: 33.76, mass2: 32.26 },
	{ name: 'GW150914', date: '14 September 2015', line: 'The first gravitational wave ever detected', mass1: 35.6, mass2: 30.6 },
	{ name: 'GW231123', date: '23 November 2023', line: 'One of the heaviest mergers ever detected', mass1: 137, mass2: 101 },
	{ name: 'GW190814', date: '14 August 2019', line: 'A black hole and something nine times lighter', mass1: 23.3, mass2: 2.6, pair: 'A black hole of 23.3 Suns and an unknown object of 2.6 circle each other' },
	{ name: 'GW240925', date: '25 September 2024', line: 'A light pair, circling hundreds of times a second', mass1: 9.02, mass2: 6.99 },
];

// Each merger has its own address, such as /GW150914/.
export function chosen(path: string): Entry {
	return CATALOG.find(({ name }) => path.split('/').includes(name)) ?? CATALOG[0];
}

export const describePage = ({ line, date }: Entry) => `${line}, on ${date}.`;
