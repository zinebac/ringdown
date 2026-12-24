"""Lamps outside the picture. The windows and the beam glow by themselves."""
import bpy
from mathutils import Vector


def area(at, towards, size, power, colour, reflected=False):
    light = bpy.data.lights.new("area", "AREA")
    light.energy, light.size, light.color = power, size, colour
    made = bpy.data.objects.new("area", light)
    made.location = at
    made.rotation_euler = (Vector(towards) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    made.visible_camera = False
    made.visible_glossy = reflected
    bpy.context.scene.collection.objects.link(made)


def add_lights():
    area((0.1, 0.3, 2.9), (0, 0, 0), 0.5, 20, (0.86, 0.92, 1.0))
    area((0.75, -0.95, 1.7), (0.05, 0, 0.2), 0.22, 7, (1.0, 0.90, 0.78))
    # A softbox behind the glass, seen only through it and in reflections.
    area((-0.75, 1.0, 0.25), (0, 0, 0.05), 0.45, 9, (0.80, 0.90, 1.0), reflected=True)
    # Along the arm.
    for x in (6, 14, 30, 60):
        area((x, 0, 0.5), (x, 0, -1), 0.4, 6, (1.0, 0.72, 0.46))
