import { describePage, type Entry } from '../catalog.ts';
import type { MergerEvent } from '../event.ts';
import { drawWaves, listMergers } from './chooser.ts';
import { listFacts } from './facts.ts';

export const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

// The words that are known before anything has loaded.
export function introduce(entry: Entry): void {
	document.title = `${entry.name}, a real black hole merger`;
	byId('name').textContent = entry.name;
	byId('line').textContent = describePage(entry);
	byId('mergers').innerHTML = listMergers(entry);
	openPanel('choose', () => drawWaves(byId('mergers')));
	openPanel('data');
	offerFullScreen();
}

export function listData(event: MergerEvent): void {
	byId('facts').innerHTML = listFacts(event);
	byId<HTMLAnchorElement>('source').href = event.source;
}

function openPanel(name: string, onOpen?: () => void): void {
	const panel = byId<HTMLDialogElement>(`${name}-panel`);
	byId(name).onclick = () => {
		panel.showModal();
		onOpen?.();
	};
	// A click beside the panel closes it.
	panel.addEventListener('click', ({ target }) => target === panel && panel.close());
}

function offerFullScreen(): void {
	const button = byId('full');
	button.hidden = !document.fullscreenEnabled;
	button.onclick = async () => {
		try {
			await (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
		} catch {
			button.hidden = true;
		}
	};
	document.addEventListener('fullscreenchange', () => {
		button.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
	});
}
