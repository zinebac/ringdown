// Paints one side of a cube that surrounds the scene with the photographed glow of the Milky Way.
uniform mat3 side;
uniform mat3 turned; // from the scene to galactic directions
uniform float size;
uniform sampler2D photo;
out vec4 colour;

// The photograph is tilted by 3.6 degrees. Found by laying the brightest catalogue stars over it.
const mat3 TILT = mat3(.99829, -.0191, -.05527, .01743, .99938, -.03064, .05582, .02962, .998);

void main() {
	vec3 dir = turned * normalize(side * vec3(gl_FragCoord.xy * 2. / size - 1., 1.)) * TILT;
	vec2 at = vec2(.5 - atan(-dir.x, -dir.z) / 6.2831853, .5 - asin(clamp(dir.y, -1., 1.)) / 3.14159265);
	vec3 light = max(texture(photo, at).rgb - .0035, 0.);
	colour = vec4(light * 1.5 + vec3(.0006, .0008, .0014), 1);
}
