const HEADER = '#version 300 es\nprecision highp float;\n';
// One triangle that covers the whole picture.
const EVERYWHERE = 'void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }';

export interface Program {
	use: () => void;
	at: (name: string) => WebGLUniformLocation | null;
	free: () => void;
}

// Without `corners` of its own, `pixels` runs once for each pixel of the picture.
export function createProgram(gl: WebGL2RenderingContext, pixels: string, corners = EVERYWHERE): Program {
	const program = gl.createProgram();
	const shaders = ([[gl.VERTEX_SHADER, corners], [gl.FRAGMENT_SHADER, pixels]] as const).map(([kind, source]) => {
		const shader = gl.createShader(kind)!;
		gl.shaderSource(shader, HEADER + source);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
		return shader;
	});
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
		const reasons = [...shaders.map((shader) => gl.getShaderInfoLog(shader)), gl.getProgramInfoLog(program)];
		throw new Error(`The graphics card refused a program. ${reasons.filter(Boolean).join(' ')}`);
	}
	// The program keeps what it needs.
	shaders.forEach((shader) => gl.deleteShader(shader));
	const places = new Map<string, WebGLUniformLocation | null>();
	return {
		use: () => gl.useProgram(program),
		at(name) {
			if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
			return places.get(name)!;
		},
		free: () => gl.deleteProgram(program),
	};
}
