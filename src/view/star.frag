in vec3 light;
out vec4 colour;

void main() {
	vec2 at = gl_PointCoord * 2. - 1.;
	colour = vec4(light * exp(-dot(at, at) * 5.), 1);
}
