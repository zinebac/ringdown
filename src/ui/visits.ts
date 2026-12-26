import { byId } from './page.ts';

const ID = 'G-FZ98DKZQ6N';
const KEY = 'ringdown-visits';
type Answer = 'yes' | 'no' | null;
type Tagged = Window & { dataLayer?: unknown[] } & Record<`ga-disable-${string}`, boolean>;
const tagged = window as unknown as Tagged;

// Without storage an answer cannot be remembered, so it counts as a no.
function read(): Answer {
	try {
		return localStorage.getItem(KEY) as Answer;
	} catch {
		return 'no';
	}
}

// Google reads the arguments object itself, so this cannot take a list.
function tag(..._values: unknown[]) {
	(tagged.dataLayer ??= []).push(arguments);
}

function count() {
	tagged[`ga-disable-${ID}`] = false;
	if (tagged.dataLayer) return;
	tag('js', new Date());
	tag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
	const script = document.createElement('script');
	script.async = true;
	script.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
	document.head.append(script);
}

function forget() {
	tagged[`ga-disable-${ID}`] = true;
	for (const cookie of document.cookie.split('; ')) {
		const [name] = cookie.split('=');
		if (!name.startsWith('_ga')) continue;
		for (const domain of ['', `; domain=.${location.hostname}`]) document.cookie = `${name}=; path=/; max-age=0${domain}`;
	}
}

// Counts visits with Google Analytics once the visitor agrees, and contacts nobody before that.
// Only at the site's own address, so that copies and previews are left out.
export function askToCount(): void {
	const { origin } = new URL(document.querySelector<HTMLLinkElement>('link[rel=canonical]')!.href);
	if (location.origin !== origin) return;

	const change = byId('visits-change');
	function show(answer: Answer) {
		byId('visits').hidden = answer !== null;
		change.textContent = answer === 'yes' ? 'Stop counting my visits' : 'Count my visits';
		if (answer === 'yes') count();
	}
	function settle(answer: 'yes' | 'no') {
		try {
			localStorage.setItem(KEY, answer);
		} catch { /* Private windows may refuse storage. */ }
		if (answer === 'no') forget();
		show(answer);
	}
	byId('visits-yes').onclick = () => settle('yes');
	byId('visits-no').onclick = () => settle('no');
	change.onclick = () => settle(read() === 'yes' ? 'no' : 'yes');
	byId('visits-about').hidden = false;
	show(read());
}
