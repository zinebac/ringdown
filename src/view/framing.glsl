// The camera, shared by every view, so that a point lands on the same spot in all of them.
uniform vec2 size;
uniform vec3 eye;
uniform mat3 look;
uniform float zoom;

// How far the middle of the picture sits above the middle of the screen, on a tall and on a wide one.
// It leaves room for the timeline below.
const vec2 RAISED = vec2(.46, .15);

float onThisScreen(vec2 tallAndWide) {
	return size.x < size.y ? tallAndWide.x : tallAndWide.y;
}

// Pixels from the middle of the picture to one unit away from it, twice.
float span() {
	return min(size.x, size.y * 1.25);
}

// The direction in which a pixel looks.
vec3 lookThrough(vec2 pixel, vec2 raised, float closer) {
	vec2 at = (pixel * 2. - size) / span();
	at.y -= onThisScreen(raised);
	return normalize(look * vec3(at, -closer));
}
