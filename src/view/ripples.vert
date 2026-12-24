uniform sampler2D orbit; // phase, frequency, loudness and distance, one column per moment
uniform float now;       // column shown at the centre
uniform float delay;     // columns light needs to cross one total mass
layout(location = 0) in vec2 polar;
out vec3 world;
out float beat;
out float loud;

void main() {
	float r = polar.x, angle = polar.y;
	// What arrives at distance r left the centre earlier: waves travel at the speed of light.
	float at = clamp(now - r * delay, 0., float(textureSize(orbit, 0).x) - 1.001);
	vec4 then = mix(texelFetch(orbit, ivec2(at, 0), 0), texelFetch(orbit, ivec2(int(at) + 1, 0), 0), fract(at));
	// Two crests for each turn, fading as one over the distance. Near the holes there is no wave yet.
	beat = cos(2. * (angle - then.x));
	loud = then.z * smoothstep(6., 34., r);
	world = vec3(cos(angle) * r, beat * loud * 330. / max(r, 24.), -sin(angle) * r);
	gl_Position = project(world);
}
