"""Path-traces the inside of a gravitational-wave observatory's end chamber, at true size.

Usage: blender -b --factory-startup --python scripts/chamber/render.py -- OUTPUT_FOLDER WIDTH SAMPLES [still|swing]
`still` renders all directions around the visitor. `swing` renders only the part that moves, once
for each position of the mirror. An illustration: laser light is invisible in reality, chambers are dark.
"""
import sys
from math import pi
from pathlib import Path

import addon_utils
import bpy

# Blender does not look for modules beside the script it runs.
sys.path.insert(0, str(Path(__file__).parent))

from beam import add_beam  # noqa: E402
from lights import add_lights  # noqa: E402
from materials import make_materials  # noqa: E402
from mirror import add_cage, add_mirror  # noqa: E402
from vessel import add_arm, add_table, add_vessel, add_windows  # noqa: E402

EYE = (0.56, -0.70, 0.09)
# The mirror is rendered at this many places, up to this far (in metres) from the middle.
# src/view/chamber.ts has to know the number of steps and the part of the picture that moves.
STEPS = 17
SWING = 0.035
LEFT, RIGHT, LOW, HIGH = 0.325, 0.465, 0.33, 0.90


def add_visitor(scene):
    camera = bpy.data.cameras.new("visitor")
    camera.type = "PANO"
    camera.panorama_type = "EQUIRECTANGULAR"
    camera.clip_end = 5000
    visitor = bpy.data.objects.new("visitor", camera)
    visitor.location = EYE
    # The middle of the picture looks along +y, past the mirror's right side.
    visitor.rotation_euler = (pi / 2, 0, 0)
    scene.collection.objects.link(visitor)
    scene.camera = visitor


def set_quality(scene, width, samples):
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.refresh_devices()
    for device in prefs.devices:
        device.use = device.type == "METAL"
    scene.render.engine = "CYCLES"
    scene.cycles.device = "GPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 10
    scene.cycles.transmission_bounces = 10
    scene.cycles.sample_clamp_indirect = 6
    scene.render.resolution_x, scene.render.resolution_y = width, width // 2
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.render.image_settings.file_format = "PNG"


def render(scene, path):
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def main(folder, width, samples, what="still"):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    addon_utils.enable("cycles")
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new("dark")
    moving = bpy.data.objects.new("moving", None)
    scene.collection.objects.link(moving)

    looks = make_materials()
    add_mirror(looks, moving)
    add_cage(looks)
    add_table(looks)
    add_vessel(looks)
    add_arm(looks)
    add_windows(looks)
    add_lights()
    add_beam(looks, moving, SWING)
    add_visitor(scene)
    set_quality(scene, int(width), int(samples))

    if what == "still":
        render(scene, f"{folder}/chamber.png")
        return
    scene.render.use_border = scene.render.use_crop_to_border = True
    scene.render.border_min_x, scene.render.border_max_x = LEFT, RIGHT
    scene.render.border_min_y, scene.render.border_max_y = LOW, HIGH
    for step in range(STEPS):
        moving.location.x = SWING * (step / (STEPS - 1) * 2 - 1)
        render(scene, f"{folder}/swing-{step:02}.png")


main(*sys.argv[sys.argv.index("--") + 1 :])
