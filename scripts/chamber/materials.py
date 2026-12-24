"""What everything in the chamber is made of."""
from types import SimpleNamespace

import bpy


def material(name, colour, metal=0.0, rough=0.5, bump=0.0, scale=40.0, stretch=(1, 1, 1), coat=0.0):
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    nodes, links = made.node_tree.nodes, made.node_tree.links
    shader = nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*colour, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Coat Weight"].default_value = coat
    if bump:
        at, fit, noise = nodes.new("ShaderNodeTexCoord"), nodes.new("ShaderNodeMapping"), nodes.new("ShaderNodeTexNoise")
        fit.inputs["Scale"].default_value = stretch
        noise.inputs["Scale"].default_value = scale
        noise.inputs["Detail"].default_value = 6
        links.new(at.outputs["Object"], fit.inputs[0])
        links.new(fit.outputs[0], noise.inputs["Vector"])
        height, spread = nodes.new("ShaderNodeBump"), nodes.new("ShaderNodeMapRange")
        height.inputs["Strength"].default_value = bump
        height.inputs["Distance"].default_value = 0.002
        links.new(noise.outputs[0], height.inputs["Height"])
        links.new(height.outputs[0], shader.inputs["Normal"])
        spread.inputs["To Min"].default_value = max(0.04, rough - 0.13)
        spread.inputs["To Max"].default_value = rough + 0.13
        links.new(noise.outputs[0], spread.inputs["Value"])
        links.new(spread.outputs[0], shader.inputs["Roughness"])
    return made


def glowing(name, colour, strength):
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    nodes = made.node_tree.nodes
    light = nodes.new("ShaderNodeEmission")
    light.inputs[0].default_value = (*colour, 1)
    light.inputs[1].default_value = strength
    made.node_tree.links.new(light.outputs[0], nodes["Material Output"].inputs[0])
    return made


def round_wall(made):
    """Shades the vessel as a true cylinder, whatever its faces are after the openings are cut."""
    nodes, links = made.node_tree.nodes, made.node_tree.links
    at, flat, unit = nodes.new("ShaderNodeNewGeometry"), nodes.new("ShaderNodeVectorMath"), nodes.new("ShaderNodeVectorMath")
    flat.operation, unit.operation = "MULTIPLY", "NORMALIZE"
    flat.inputs[1].default_value = (-1, -1, 0)
    links.new(at.outputs["Position"], flat.inputs[0])
    links.new(flat.outputs[0], unit.inputs[0])
    links.new(unit.outputs[0], next(n for n in nodes if n.type == "BUMP").inputs["Normal"])


def make_materials():
    looks = SimpleNamespace(
        steel=material("steel", (0.56, 0.57, 0.58), 1, 0.30, 0.18, 9, (1, 1, 14)),
        brushed=material("brushed", (0.62, 0.62, 0.61), 1, 0.24, 0.12, 30, (30, 1, 1)),
        wall=material("wall", (0.44, 0.45, 0.47), 1, 0.36, 0.30, 26, (1, 1, 7)),
        tube=material("tube", (0.52, 0.51, 0.50), 1, 0.36, 0.25, 8, (1, 4, 4)),
        aluminium=material("aluminium", (0.74, 0.75, 0.77), 1, 0.34, 0.05, 220),
        black=material("black", (0.018, 0.019, 0.022), 0, 0.22, 0.05, 50, coat=0.4),
        bolt=material("bolt", (0.42, 0.40, 0.37), 1, 0.28),
        copper=material("copper", (0.80, 0.42, 0.24), 1, 0.25),
        gold=material("gold", (0.95, 0.68, 0.30), 1, 0.12),
        cable=material("cable", (0.75, 0.70, 0.55), 0, 0.5),
        glass=material("glass", (0.965, 0.985, 0.99), 0, 0.004),
        coating=material("coating", (0.80, 0.42, 0.50), 0.75, 0.03),
        beam=glowing("beam", (1.0, 0.20, 0.035), 30),
        lamp=glowing("lamp", (0.80, 0.90, 1.0), 2.4),
    )
    glass = looks.glass.node_tree.nodes["Principled BSDF"]
    glass.inputs["Transmission Weight"].default_value = 1
    glass.inputs["IOR"].default_value = 1.45
    looks.coating.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.55
    round_wall(looks.wall)
    return looks
