import { loadPicture } from './picture.ts';
import { createProgram } from './program.ts';
import source from './sky.glsl?raw';
import starFrag from './star.frag?raw';
import starVert from './star.vert?raw';

// Right, up and forward for each side of the cube, in the order WebGL numbers them.
const SIDES = [
	[0, 0, -1, 0, -1, 0, 1, 0, 0], [0, 0, 1, 0, -1, 0, -1, 0, 0],
	[1, 0, 0, 0, 0, 1, 0, 1, 0], [1, 0, 0, 0, 0, -1, 0, -1, 0],
	[1, 0, 0, 0, -1, 0, 0, 0, 1], [-1, 0, 0, 0, -1, 0, 0, 0, -1],
];

// Places the bright middle of the Milky Way behind the holes as first seen, with its band slanted.
const [TURN, SLANT] = [0.5, 0.62];
const TURNED = (([s, c, st, ct]) => [ct * c, st * c, s, -st, ct, 0, -ct * s, -st * s, c])([Math.sin(TURN), Math.cos(TURN), Math.sin(SLANT), Math.cos(SLANT)]);

async function fetchStars(url: string): Promise<ArrayBuffer> {
	const response = await fetch(url);
	if (!response.ok) throw new Error('The stars did not load. Check the connection and reload.');
	return response.arrayBuffer();
}

// Paints our own night sky once, so that each frame only has to look it up: a photograph for the
// glow, and measured stars, written by scripts/sky.ts, for everything sharp.
export async function paintSky(gl: WebGL2RenderingContext, size: number, deep: boolean): Promise<WebGLTexture> {
	const folder = `${import.meta.env.BASE_URL}sky/`;
	const [photo, bytes] = await Promise.all([loadPicture(gl, `${folder}milkyway.jpg`), fetchStars(`${folder}stars.bin`)]);
	const texture = gl.createTexture();
	const kind = gl.TEXTURE_CUBE_MAP;
	gl.bindTexture(kind, texture);
	gl.texStorage2D(kind, Math.floor(Math.log2(size)) + 1, deep ? gl.R11F_G11F_B10F : gl.SRGB8_ALPHA8, size, size);
	gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
	// Keeps stars sharp where the holes stretch them into arcs.
	const sharper = gl.getExtension('EXT_texture_filter_anisotropic');
	if (sharper) gl.texParameterf(kind, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 8);

	const glow = createProgram(gl, source);
	const star = createProgram(gl, starFrag, starVert);
	const stars = gl.createVertexArray();
	gl.bindVertexArray(stars);
	const buffer = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
	gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.enableVertexAttribArray(1);
	gl.vertexAttribPointer(0, 3, gl.SHORT, true, 8, 0);
	gl.vertexAttribPointer(1, 2, gl.UNSIGNED_BYTE, true, 8, 6);

	const target = gl.createFramebuffer();
	gl.bindFramebuffer(gl.FRAMEBUFFER, target);
	gl.viewport(0, 0, size, size);
	gl.activeTexture(gl.TEXTURE0);
	gl.bindTexture(gl.TEXTURE_2D, photo);
	gl.blendFunc(gl.ONE, gl.ONE);
	SIDES.forEach((side, i) => {
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, texture, 0);
		for (const program of [glow, star]) {
			program.use();
			gl.uniformMatrix3fv(program.at('side'), false, side);
			gl.uniformMatrix3fv(program.at('turned'), false, TURNED);
		}
		glow.use();
		gl.uniform1f(glow.at('size'), size);
		gl.uniform1i(glow.at('photo'), 0);
		gl.bindVertexArray(null);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		star.use();
		gl.enable(gl.BLEND);
		gl.bindVertexArray(stars);
		gl.drawArrays(gl.POINTS, 0, bytes.byteLength / 8);
		gl.disable(gl.BLEND);
	});
	gl.bindVertexArray(null);
	gl.deleteFramebuffer(target);
	gl.deleteVertexArray(stars);
	gl.deleteBuffer(buffer);
	glow.free();
	star.free();
	gl.deleteTexture(photo);
	gl.generateMipmap(kind);
	return texture;
}
