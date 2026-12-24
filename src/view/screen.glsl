// Develops the picture as a camera would: with glare around bright light, and soft whites.
// Or shows it as text: one letter per cell, denser where it is brighter.
uniform sampler2D picture; // linear light
uniform sampler2D letters;
uniform vec2 size;
uniform vec2 cell; // zero when not text
uniform float count;
out vec4 colour;

float brightness(vec3 c) {
	return sqrt(min(dot(c, vec3(.3, .59, .11)), 1.));
}

vec3 seen(vec2 at) {
	return textureLod(picture, at, 0.).rgb;
}

// Blurs along hard edges only, so the outline of a shadow is not a staircase.
vec3 smoothed(vec2 at) {
	vec2 dot1 = 1. / vec2(textureSize(picture, 0));
	vec3 middle = seen(at);
	float a = brightness(seen(at + dot1 * vec2(-1, -1))), b = brightness(seen(at + dot1 * vec2(1, -1)));
	float c = brightness(seen(at + dot1 * vec2(-1, 1))), d = brightness(seen(at + dot1));
	float m = brightness(middle), low = min(m, min(min(a, b), min(c, d))), high = max(m, max(max(a, b), max(c, d)));
	if (low > .004 || high - low < .04) return middle;
	vec2 along = vec2(c + d - a - b, a + c - b - d);
	along = clamp(along / (min(abs(along.x), abs(along.y)) + .03), -6., 6.) * dot1;
	return .25 * (seen(at - along * .5) + seen(at - along / 6.) + seen(at + along / 6.) + seen(at + along * .5));
}

// A smaller copy of the picture, smoothed so that its pixels do not show.
vec3 blurred(vec2 at, float level) {
	vec2 full = vec2(textureSize(picture, int(level)));
	vec2 p = at * full - .5, f = fract(p);
	p -= f;
	vec2 f2 = f * f, f3 = f2 * f;
	vec2 w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w3 = f3 / 6., w2 = 1. - w0 - w1 - w3;
	vec2 g0 = w0 + w1, g1 = w2 + w3;
	vec2 p0 = (p - .5 + w1 / g0) / full, p1 = (p + 1.5 + w3 / g1) / full;
	return g0.y * (g0.x * textureLod(picture, p0, level).rgb + g1.x * textureLod(picture, vec2(p1.x, p0.y), level).rgb)
		+ g1.y * (g0.x * textureLod(picture, vec2(p0.x, p1.y), level).rgb + g1.x * textureLod(picture, p1, level).rgb);
}

vec3 developed(vec3 light) {
	vec3 soft = min(light, .7) + .3 * (1. - exp(-max(light - .7, 0.) / .3));
	return pow(soft, vec3(.4545));
}

void main() {
	if (cell.x == 0.) {
		vec2 at = gl_FragCoord.xy / size;
		vec3 glare = .40 * blurred(at, 2.) + .30 * blurred(at, 3.) + .18 * blurred(at, 4.) + .12 * blurred(at, 6.);
		vec3 light = developed(mix(smoothed(at), glare, .10));
		// Noise finer than one step of brightness, so that dark gradients do not show bands.
		float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
		colour = vec4(light + (grain - .5) / 255., 1);
		return;
	}
	vec2 grid = floor(gl_FragCoord.xy / cell), inside = fract(gl_FragCoord.xy / cell);
	vec3 light = developed(seen((grid + .5) * cell / size));
	float bright = max(light.r, max(light.g, light.b));
	float shown = smoothstep(.12, .72, bright);
	float index = floor(min(shown, .999) * count);
	float ink = texture(letters, vec2((index + inside.x) / count, 1. - inside.y)).r;
	colour = vec4(light / max(bright, .001) * mix(.45, 1., shown) * ink, 1);
}
