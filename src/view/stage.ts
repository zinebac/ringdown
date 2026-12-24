import type { Moment } from '../event.ts';
import { place, type Camera } from './camera.ts';
import { drawLetters, LETTERS } from './letters.ts';
import { createProgram, type Program } from './program.ts';
import screen from './screen.glsl?raw';

// Time one frame may take. A slower machine gets a smaller picture instead of a stuttering one.
const FRAME_MS = 11;
const ZOOM = 2;

export interface Frame {
	// Seconds from the loudest moment.
	time: number;
	moment: Moment;
	// Share of the replay that has passed, from 0 to 1.
	part: number;
	// Position in the chosen detector's recording, 1 being its loudest.
	recorded: number;
	// Selects a program and hands it the camera.
	aim: (program: Program) => void;
}

export interface View {
	camera: Camera;
	// The camera to draw with, when it is not simply where the visitor put it.
	follow?: (moment: Moment, part: number) => Camera;
	// Gives the camera to the visitor. Says whether a planned move ended.
	hold?: () => boolean;
	draw: (frame: Frame) => void;
}

export interface Stage {
	gl: WebGL2RenderingContext;
	// Whether light brighter than white can be stored.
	deep: boolean;
	text: boolean;
	draw: (view: View, frame: Omit<Frame, 'aim'>) => void;
	// Times a frame and picks the picture size this machine can keep up with.
	tune: () => void;
}

function openGraphics(canvas: HTMLCanvasElement): WebGL2RenderingContext {
	const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
	if (!gl) throw new Error('This browser cannot draw the black holes: it has no WebGL 2.');
	return gl;
}

export function createStage(canvas: HTMLCanvasElement): Stage {
	const gl = openGraphics(canvas);
	const deep = !!(gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float'));
	const show = createProgram(gl, screen);
	const picture = gl.createTexture();
	const depth = gl.createRenderbuffer();
	const target = gl.createFramebuffer();
	const letters = gl.createTexture();
	let scale = 1;
	let again = () => {};
	// Size of the picture as it is now.
	let [across, down] = [0, 0];

	const smooth = (texture: WebGLTexture) => {
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	};

	function fit(): { width: number; height: number; cell: [number, number] } {
		const ratio = Math.min(2, devicePixelRatio);
		const [w, h] = [Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio)];
		const cell: [number, number] = [Math.round(7 * ratio), Math.round(12 * ratio)];
		// Text needs only a few points per letter.
		const size = stage.text ? 0.3 / ratio : Math.min(scale, 1.5 / ratio);
		const [width, height] = [Math.max(1, Math.round(w * size)), Math.max(1, Math.round(h * size))];
		gl.activeTexture(gl.TEXTURE0);
		if (canvas.width !== w || canvas.height !== h) {
			[canvas.width, canvas.height] = [w, h];
			smooth(letters);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawLetters(...cell));
		}
		if (across !== width || down !== height) {
			smooth(picture);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
			gl.texImage2D(gl.TEXTURE_2D, 0, deep ? gl.RGBA16F : gl.SRGB8_ALPHA8, width, height, 0, gl.RGBA, deep ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
			gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
			gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
			gl.bindFramebuffer(gl.FRAMEBUFFER, target);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
			gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
			[across, down] = [width, height];
		}
		return { width, height, cell };
	}

	const stage: Stage = {
		gl,
		deep,
		text: false,
		tune() {
			if (stage.text) return;
			const wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
			again();
			wait();
			const start = performance.now();
			again();
			wait();
			scale = Math.min(1, Math.max(0.3, scale * Math.sqrt(FRAME_MS / Math.max(1, performance.now() - start))));
		},
		draw(view, frame) {
			again = () => stage.draw(view, frame);
			const { width, height, cell } = fit();
			const { eye, look } = place(view.follow?.(frame.moment, frame.part) ?? view.camera);
			gl.bindFramebuffer(gl.FRAMEBUFFER, target);
			gl.viewport(0, 0, width, height);
			gl.clearColor(0.0006, 0.0009, 0.002, 1);
			gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
			view.draw({
				...frame,
				aim(program) {
					program.use();
					gl.uniform2f(program.at('size'), width, height);
					gl.uniform3fv(program.at('eye'), eye);
					gl.uniformMatrix3fv(program.at('look'), false, look);
					gl.uniform1f(program.at('zoom'), ZOOM);
				},
			});
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.viewport(0, 0, canvas.width, canvas.height);
			show.use();
			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_2D, letters);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, picture);
			gl.generateMipmap(gl.TEXTURE_2D);
			gl.uniform1i(show.at('picture'), 0);
			gl.uniform1i(show.at('letters'), 1);
			gl.uniform1f(show.at('count'), LETTERS.length);
			gl.uniform2f(show.at('size'), canvas.width, canvas.height);
			gl.uniform2fv(show.at('cell'), stage.text ? cell : [0, 0]);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
	};
	return stage;
}
