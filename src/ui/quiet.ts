import { byId } from './page.ts';

const REST_MS = 2600;
// A panel is open, or a control is pointed at or reached with the keyboard.
const IN_USE = 'dialog[open], :is(header, footer) :is(:focus-visible, button:hover, #timeline:hover)';

export interface Quiet {
	// Shows the controls, and hides them again after a while.
	wake: (rest?: number) => void;
	hide: () => void;
}

// Hides the controls while the merger plays and nobody touches anything. Any movement brings them back.
export function createQuiet(playing: () => boolean): Quiet {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const set = (quiet: boolean) => document.body.toggleAttribute('data-quiet', quiet);
	const busy = () => !playing() || document.body.dataset.scene === 'opening' || document.querySelector(IN_USE) !== null;
	function wake(rest = REST_MS) {
		set(false);
		clearTimeout(timer);
		timer = setTimeout(() => (busy() ? wake() : set(true)), rest);
	}
	function hide() {
		clearTimeout(timer);
		set(true);
	}
	// A page that changes under a resting mouse also reports a movement, of no distance.
	addEventListener('pointermove', ({ movementX, movementY }) => (movementX || movementY) && wake());
	for (const name of ['pointerdown', 'keydown', 'wheel', 'focusin']) addEventListener(name, () => wake(), { passive: true });

	// How far the sentence moves down once the controls below it are gone.
	const words = byId('story').parentElement!;
	const footer = words.closest('footer')!;
	const measure = () => {
		const bottom = footer.clientHeight - parseFloat(getComputedStyle(footer).paddingBottom);
		document.body.style.setProperty('--drop', `${bottom - words.offsetTop - words.offsetHeight}px`);
	};
	const watcher = new ResizeObserver(measure);
	watcher.observe(words);
	watcher.observe(footer);
	return { wake, hide };
}
