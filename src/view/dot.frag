out vec4 colour;

void main() {
	float r = length(gl_PointCoord * 2. - 1.);
	if (r > 1.) discard;
	colour = vec4(vec3(1., .72, .46) * 1.6 * smoothstep(.80, .93, r) * .8, 1);
}
