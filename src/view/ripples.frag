uniform float reach;
in vec3 world;
in float beat; // 1 on a crest, -1 in a trough
in float loud;
out vec4 colour;

float lines(vec2 p, float gap) {
	vec2 at = abs(fract(p / gap - .5) - .5) * gap / fwidth(p);
	return 1. - min(min(at.x, at.y), 1.);
}

void main() {
	vec3 normal = normalize(cross(dFdx(world), dFdy(world)));
	vec3 back = normalize(eye - world);
	normal *= sign(dot(normal, back));
	float r = length(world.xz), edge = 1. - smoothstep(reach * .72, reach, r);
	vec3 tint = beat > 0. ? vec3(1., .46, .13) : vec3(.12, .34, 1.);
	float ridge = pow(abs(beat), 4.), fade = 26. / (26. + r * .35);
	vec3 light = vec3(.004, .006, .013);
	// Glows on the ridges, more where the wave is louder and closer to the holes.
	light += tint * ridge * loud * loud * fade * 2.2 + tint * abs(beat) * loud * .035;
	light += mix(tint, vec3(1), .55) * pow(abs(beat), 40.) * loud * loud * fade * 1.1;
	light += pow(1. - abs(dot(normal, back)), 5.) * vec3(.05, .09, .20);
	light += pow(max(0., dot(normal, normalize(back + vec3(.3, .8, -.4)))), 70.) * .16 * loud;
	light += lines(world.xz, 20.) * (vec3(.045, .07, .14) + tint * loud * ridge * .4);
	colour = vec4(light * 1.9, edge);
}
