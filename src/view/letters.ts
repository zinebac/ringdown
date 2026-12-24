export const LETTERS = ' .\':;~+=xoX%#@';

// One row of letters, white on black, each filling a cell of this size.
export function drawLetters(width: number, height: number): HTMLCanvasElement {
	const canvas = document.createElement('canvas');
	canvas.width = width * LETTERS.length;
	canvas.height = height;
	const pen = canvas.getContext('2d')!;
	pen.fillRect(0, 0, canvas.width, height);
	pen.fillStyle = '#fff';
	pen.font = `700 ${height * 0.86}px ui-monospace, Menlo, Consolas, monospace`;
	pen.textAlign = 'center';
	pen.textBaseline = 'middle';
	[...LETTERS].forEach((letter, i) => pen.fillText(letter, (i + 0.5) * width, height * 0.52));
	return canvas;
}
