// One measured star, painted on one side of the cube.
uniform mat3 side;
uniform mat3 turned;
layout(location = 0) in vec3 place;
layout(location = 1) in vec2 kind; // magnitude and colour, both from 0 to 1
out vec3 light;

void main() {
	vec3 p = place * turned * side;
	gl_Position = vec4(p.xy, 0, p.z);
	float bright = pow(10., -.4 * (kind.x * 11. - 2. - 4.6));
	// Bright stars spread a little, as they do on film, so that their light is not one hard point.
	gl_PointSize = 5. + 4. * smoothstep(1., 30., bright);
	vec3 tint = kind.y < .28 ? mix(vec3(.62, .76, 1.), vec3(1), kind.y / .28) : mix(vec3(1), vec3(1., .60, .30), (kind.y - .28) / .72);
	light = tint * min(bright, 40.) * 2.4;
}
