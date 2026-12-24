"""The steel vessel around the mirror, its table and windows, and the 4 km arm."""
from math import cos, hypot, pi, sin

import bpy
from mathutils import Vector

from shapes import finish, from_points, rod, turned

RADIUS = 1.45
# Radius of the opening to the arm.
DOOR = 0.62
RIBS = (-0.75, 0.98, 1.95)
UP = Vector((0, 0, 1))


def outward(angle):
    return Vector((cos(angle), sin(angle), 0))


def add_table(looks):
    turned([(-0.62, 0.0), (-0.56, 0.0), (-0.56, 0.98), (-0.575, 1.0), (-0.66, 1.0), (-0.66, 0.0)], looks.aluminium, axis="Z")
    # Threaded holes, 5 cm apart, except under the cage.
    points, faces = [], []
    for i in range(-19, 20):
        for j in range(-19, 20):
            if hypot(i, j) >= 19.3 or (-11 < i < 6 and abs(j) < 8):
                continue
            first = len(points)
            points += [(i * 0.05 + 0.0045 * cos(pi * k / 5), j * 0.05 + 0.0045 * sin(pi * k / 5), -0.5596) for k in range(10)]
            faces.append(tuple(range(first, first + 10)))
    finish(from_points("holes", points, faces), looks.black, 0, False)


def add_vessel(looks):
    bpy.ops.mesh.primitive_cylinder_add(vertices=200, radius=RADIUS, depth=4.4, location=(0, 0, 0.9))
    vessel = finish(bpy.context.object, looks.wall)
    vessel.modifiers.clear()
    solid = vessel.modifiers.new("thick", "SOLIDIFY")
    solid.thickness, solid.offset = 0.02, 1
    for start, end, radius in (
        ((0.9, 0, 0), (2.2, 0, 0), DOOR),
        ((0, 0.9, 0.35), (0, 2.2, 0.35), 0.42),
        ((-0.9, 0, 0.35), (-2.2, 0, 0.35), 0.42),
    ):
        cutter = rod(start, end, radius, looks.wall, sides=128)
        cutter.hide_render = True
        cut = vessel.modifiers.new("cut", "BOOLEAN")
        cut.object, cut.operation, cut.solver = cutter, "DIFFERENCE", "EXACT"
    for z in RIBS:
        turned([(z - 0.03, RADIUS), (z - 0.03, RADIUS - 0.05), (z + 0.03, RADIUS - 0.05), (z + 0.03, RADIUS)], looks.steel, axis="Z", sides=200)
        for i in range(72):
            out = outward(pi * i / 36)
            at = out * (RADIUS - 0.05) + UP * z
            rod(at, at - out * 0.008, 0.009, looks.bolt, sides=6)

    # Welds and small flanges, so the wall reads as a machine and not as paper.
    for angle in (0.55, 2.35, 3.75, 5.05):
        at = outward(angle) * (RADIUS - 0.004)
        rod(at - UP * 1.3, at + UP * 3.1, 0.007, looks.steel, sides=10)
    for angle, z, radius in (
        (0.98, 0.35, 0.10), (2.15, 1.35, 0.13), (2.60, 0.10, 0.08), (3.75, 1.4, 0.12),
        (4.2, 0.2, 0.16), (5.35, 1.35, 0.10), (5.6, 0.0, 0.08), (0.75, 1.45, 0.12),
    ):
        add_flange(looks, outward(angle), z, radius)


def add_flange(looks, out, z, radius):
    centre = out * (RADIUS - 0.01) + UP * z
    side = out.cross(UP)
    rod(centre + out * 0.02, centre - out * 0.035, radius, looks.brushed, 0.004, sides=72)
    rod(centre, centre - out * 0.05, radius * 0.55, looks.black if radius > 0.11 else looks.steel, 0.004, sides=64)
    for i in range(12):
        angle = 2 * pi * i / 12
        at = centre + (side * cos(angle) + UP * sin(angle)) * radius * 0.80
        rod(at - out * 0.034, at - out * 0.046, 0.008, looks.bolt, 0.001, sides=6)


def add_arm(looks):
    # Baffles against stray light, then 4 km of steel tube.
    inner = DOOR - 0.03
    turned([(1.30, inner), (1.30, DOOR + 0.09), (1.42, DOOR + 0.09)], looks.steel)
    turned([(1.27, inner), (1.27, DOOR + 0.075), (1.31, DOOR + 0.09)], looks.steel)
    for i in range(36):
        angle = 2 * pi * (i + 0.5) / 36
        y, z = (DOOR + 0.025) * cos(angle), (DOOR + 0.025) * sin(angle)
        rod((1.256, y, z), (1.280, y, z), 0.013, looks.bolt, 0.002, sides=6)
    turned([(1.27, inner), (4000, inner)], looks.tube, sides=200)
    for i in range(26):
        x = 1.9 + i * 0.55 * (1 + i * 0.12)
        profile = [(x, inner), (x - 0.05, DOOR - 0.115), (x - 0.045, DOOR - 0.118), (x + 0.02, inner)]
        turned(profile, looks.black if i % 4 == 1 else looks.steel, sides=128)


def add_windows(looks):
    """Two round windows with a lamp behind each: work light comes in here."""
    for out, side in ((Vector((0, 1, 0)), Vector((1, 0, 0))), (Vector((-1, 0, 0)), Vector((0, 1, 0)))):
        centre = UP * 0.35
        rod(centre + out * 1.62, centre + out * 1.63, 0.40, looks.lamp, sides=96)
        for i in range(24):
            angle = 2 * pi * i / 24
            at = centre + out * 1.40 + (side * cos(angle) + UP * sin(angle)) * 0.45
            rod(at - out * 0.02, at + out * 0.03, 0.013, looks.bolt, 0.002, sides=6)
        for i in range(3):
            across = (side * cos(pi * i / 3) + UP * sin(pi * i / 3)) * 0.42
            rod(centre + out * 1.5 - across, centre + out * 1.5 + across, 0.014, looks.steel)
