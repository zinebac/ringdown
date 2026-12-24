import '@fontsource-variable/schibsted-grotesk';
import './style.css';
import './controls.css';
import './panels.css';
import './phone.css';
import { chosen } from './catalog.ts';
import { loadEvent, momentAt } from './event.ts';
import { createControls, showPlayer } from './ui/controls.ts';
import { listMetrics } from './ui/metrics.ts';
import { byId, introduce, listData } from './ui/page.ts';
import { createPlayer } from './ui/player.ts';
import { tell } from './ui/story.ts';
import { createTimeline } from './ui/timeline.ts';
import { createStage } from './view/stage.ts';
import { createViews } from './view/views.ts';

let failed = false;

function fail(error: Error) {
	failed = true;
	byId('story').textContent = error.message;
	document.body.dataset.failed = '';
}

async function start() {
	const entry = chosen(location.pathname);
	introduce(entry);

	const event = await loadEvent(entry.name);
	listData(event);

	const canvas = byId<HTMLCanvasElement>('view');
	canvas.addEventListener('webglcontextlost', () => fail(new Error('The graphics card stopped drawing. Reload the page.')));
	const stage = createStage(canvas);
	const views = await createViews(stage, event);

	// Something changed that the next frame has to show.
	let dirty = true;
	const redraw = () => {
		dirty = true;
	};
	const player = createPlayer({
		event,
		still: matchMedia('(prefers-reduced-motion: reduce)').matches,
		onRepeat: stage.tune,
		onChange() {
			showPlayer(player);
			redraw();
		},
	});
	const timeline = createTimeline(byId<HTMLCanvasElement>('timeline'), event, player.seek);
	const controls = createControls({ canvas, event, stage, views, player, timeline, redraw, fail });

	const [from, to] = event.range;
	let figures = '';
	function draw(time: number) {
		const moment = momentAt(event, time);
		stage.draw(controls.view, { time, moment, part: (time - from) / (to - from), recorded: timeline.recorded(time) });
		timeline.draw(time);
		byId('story').textContent = tell(controls.name, entry, event, moment, time);
		const next = listMetrics(event, moment);
		if (next !== figures) byId('metrics').innerHTML = figures = next;
	}

	let last = 0;
	function frame(now: number) {
		if (failed) return;
		if (player.advance(now, Math.min(100, now - last))) dirty = true;
		last = now;
		if (dirty) {
			dirty = false;
			draw(player.time);
		}
		requestAnimationFrame(frame);
	}

	addEventListener('resize', () => {
		stage.tune();
		redraw();
	});
	showPlayer(player);
	frame(performance.now());
	stage.tune();
}

start().catch(fail);
