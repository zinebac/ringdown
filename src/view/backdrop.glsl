// The sky with nothing in front of it.
uniform samplerCube sky;
out vec4 colour;

void main() {
	colour = vec4(texture(sky, lookThrough(gl_FragCoord.xy, RAISED, zoom)).rgb * .55, 1);
}
