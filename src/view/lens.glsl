// Follows light backwards from the camera, past two black holes, to the sky behind them.
// Units: total mass = 1.
uniform vec4 holes[2]; // position and mass
uniform samplerCube sky;
out vec4 colour;

const int STEPS = 150;

void main() {
	vec3 p = eye, v = lookThrough(gl_FragCoord.xy, RAISED, zoom);
	bool caught = false;
	vec3 shine = vec3(0);
	float clear = 1.; // share of the light that still gets through the gas
	int crossings = 0;
	for (int i = 0; i < STEPS; i++) {
		vec3 a = p - holes[0].xyz, b = p - holes[1].xyz;
		float ra = length(a), rb = length(b);
		if (ra < 2. * holes[0].w || rb < 2. * holes[1].w) {
			caught = true;
			break;
		}
		if (dot(p, p) > 900. && dot(p, v) > 0.) break;
		// Around a single hole this is the exact path of light; with two, their pulls are added up.
		float h = clamp(.11 * min(ra - holes[0].w, rb - holes[1].w), .025, 2.);
		vec3 before = p;
		p += v * h * .5;
		a = p - holes[0].xyz;
		b = p - holes[1].xyz;
		vec3 ha = cross(a, v), hb = cross(b, v);
		float a2 = dot(a, a), b2 = dot(b, b);
		v -= 3. * h * (holes[0].w * dot(ha, ha) * a / (a2 * a2 * sqrt(a2)) + holes[1].w * dot(hb, hb) * b / (b2 * b2 * sqrt(b2)));
		p += v * h * .5;
		if (gas > 0. && before.y * p.y < 0. && clear > .02) {
			vec3 hit = mix(before, p, before.y / (before.y - p.y));
			vec4 found = gasAt(hit.xz, -normalize(v), holes[0], holes[1], crossings);
			shine += clear * found.rgb * (crossings > 1 ? .3 : 1.);
			crossings++;
			clear *= 1. - .92 * min(found.a, 1.);
		}
	}
	vec3 light = texture(sky, v).rgb * mix(1., .5, gas); // exposed for the gas
	colour = vec4(shine * gas + (caught ? vec3(0) : light * clear), 1);
}
