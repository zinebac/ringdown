// Where a point in space lands on the picture.
vec4 project(vec3 p) {
	vec3 c = (p - eye) * look;
	vec2 scale = span() / size;
	float depth = -c.z;
	return vec4(c.xy * zoom * scale + vec2(0, onThisScreen(RAISED) * scale.y) * depth, depth * 1.0002 - .2, depth);
}
