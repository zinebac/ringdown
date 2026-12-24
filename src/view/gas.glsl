// Glowing gas in the plane of the orbit: a disc around each hole, streams between them, and one wide
// disc around both. An illustration. It follows the orbit, and its colours follow from its heat and speed.
uniform float gas;   // 0 when switched off
uniform float clock; // time in total masses
uniform float apart; // distance between the holes
uniform vec2 rushing; // how fast the pair turns, and the direction from its middle to the first hole
uniform sampler2D grain;
// Light that has crossed the disc before is squeezed into thin rings, where fine grain would only sparkle.
const float COARSER = 2.5;

// The colour of something this hot, from red-orange to blue-white.
vec3 heat(float t) {
	vec3 low = mix(vec3(1., .16, .02), vec3(1., .45, .14), smoothstep(.15, .5, t));
	vec3 high = mix(vec3(1., .80, .58), vec3(.72, .84, 1.), smoothstep(1., 1.8, t));
	return mix(low, high, smoothstep(.45, 1.05, t));
}

// Turbulence that shear winds into fine streaks. Two layers take turns, so that it never winds up for good.
float streaks(float r, float angle, float turning, float scale, float coarse) {
	const float LIFE = 60.;
	float sum = 0.;
	for (int i = 0; i < 2; i++) {
		float age = fract(clock / LIFE + float(i) * .5), share = 1. - abs(age * 2. - 1.);
		float a = (angle - turning * (age - .5) * LIFE) / 6.2831853;
		vec2 at = vec2(a + float(i) * .37, log(r) * scale);
		float n = textureLod(grain, at, coarse).r * .55 + textureLod(grain, at * vec2(2., 3.7) + .31, coarse).r * .45;
		sum += share * n;
	}
	return smoothstep(.22, .82, sum);
}

// Light and opacity of gas circling `mass` at distance x = r / mass. `toward` is the way its light leaves.
vec4 glow(vec2 offset, float mass, float begin, float end, vec3 toward, vec2 carried, float dense, float scale, float coarse) {
	float r = length(offset), x = r / mass;
	float cover = smoothstep(begin * .96, begin * 1.4, r) * (1. - smoothstep(end * .55, end, r)) * dense;
	if (cover < .00005) return vec4(0);
	float speed = min(.62, inversesqrt(x)), turning = .45 * inversesqrt(x * x * x) / mass;
	float grained = streaks(r / mass, atan(-offset.y, offset.x), turning, scale, coarse);
	vec2 along = vec2(offset.y, -offset.x) / r * speed + carried;
	float fast = min(.8, length(along));
	// Gas that comes towards us is brighter and bluer, and light loses energy as it climbs out.
	float shift = sqrt(1. - fast * fast) / (1. - dot(along, toward.xz)) * sqrt(max(.05, 1. - 2. / x));
	float t = 1.9 * pow(x / 4., -.75) * shift;
	float amount = cover * mix(.55, 1., grained);
	return vec4(heat(t) * pow(shift, 3.) * pow(x / 4., -1.7) * 4.4 * (.5 + 1.1 * grained * grained), 1) * amount;
}

vec4 gasAt(vec2 p, vec3 toward, vec4 first, vec4 second, int crossings) {
	float coarse = float(crossings) * COARSER;
	vec4 sum = vec4(0);
	for (int i = 0; i < 2; i++) {
		vec4 hole = i == 0 ? first : second;
		float end = .58 * apart * pow(hole.w, .35), begin = 4.1 * hole.w;
		if (end < begin * 1.15) continue;
		vec2 way = length(hole.xz) > .001 ? normalize(hole.xz) : vec2(0);
		vec2 carried = vec2(way.y, -way.x) * rushing.x * (1. - hole.w);
		sum += (1. - sum.a) * glow(p - hole.xz, hole.w, begin, end, toward, carried, smoothstep(1.15, 1.6, end / begin), 1.5, coarse);
	}
	float r = length(p), edge = max(1.7 * apart, 4.1);
	vec4 wide = glow(p, 1., edge, max(edge * 1.8, 17.), toward, vec2(0), 1., 2., coarse);
	// Simulations find this disc lopsided: a thick lump drifts around its inner edge, slower than the holes.
	float lump = smoothstep(2., 6., apart) * smoothstep(edge * 1.7, edge, r);
	wide.rgb *= 1. + lump * .75 * cos(atan(-p.y, p.x) - rushing.y * .28);
	// Two streams fall from the wide disc to the holes.
	float arm = cos(2. * (atan(-p.y, p.x) - rushing.y + 2.2 * log(max(r, .1) / max(apart, .5)) + 1.4));
	float stream = pow(.5 + .5 * arm, 14.) * smoothstep(2., 5., apart) * smoothstep(.62 * apart, .85 * apart, r) * (1. - smoothstep(edge, edge * 1.25, r));
	wide += (1. - wide.a) * glow(p, 1., .5 * apart, edge * 1.6, toward, vec2(0), stream, 2., coarse);
	wide.rgb *= mix(1.7, 1., smoothstep(8., 3., apart));
	return sum + (1. - sum.a) * wide;
}
