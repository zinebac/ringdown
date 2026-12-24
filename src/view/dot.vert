uniform vec4 holes[2];

void main() {
	vec4 hole = holes[gl_VertexID];
	gl_Position = project(hole.xyz + vec3(0, 2. * hole.w, 0));
	// Their true size, but never too small to see.
	gl_PointSize = max(size.y * .012, 5.2 * hole.w * zoom * span() / gl_Position.w);
}
