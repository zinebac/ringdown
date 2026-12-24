// Looks around inside a room rendered in all directions, with a mirror rendered at each point of its swing.
uniform float closer;
uniform sampler2D room;
uniform highp sampler2DArray swing;
uniform vec4 part; // the part of the room that moves: left, top, right, bottom
uniform float at;  // which of its pictures
out vec4 colour;

void main() {
	vec3 dir = lookThrough(gl_FragCoord.xy, vec2(.30, .12), closer);
	vec2 place = vec2(.5 - atan(-dir.x, -dir.z) / 6.2831853, .5 - asin(clamp(dir.y, -1., 1.)) / 3.14159265);
	vec3 light = textureLod(room, place, 0.).rgb;
	vec2 inside = (place - part.xy) / (part.zw - part.xy);
	vec2 edge = smoothstep(vec2(0), vec2(.07), inside) * smoothstep(vec2(0), vec2(.07), 1. - inside);
	float blend = edge.x * edge.y;
	if (blend > 0.) {
		vec3 moved = mix(textureLod(swing, vec3(inside, floor(at)), 0.).rgb, textureLod(swing, vec3(inside, ceil(at)), 0.).rgb, fract(at));
		light = mix(light, moved, blend);
	}
	// The render stops at white. Its lamps and laser are brighter than that, and should glow.
	float peak = max(light.r, max(light.g, light.b));
	colour = vec4(light * (1. + 2.5 * smoothstep(.80, 1., peak)), 1);
}
