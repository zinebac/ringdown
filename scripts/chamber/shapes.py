"""Simple solids. All sizes are in metres. The beam runs along x, towards the arm, and z is up."""
import math

import bpy
from mathutils import Vector


def finish(made, surface, soft=0.0, smooth=True, parent=None):
    made.data.materials.append(surface)
    if smooth:
        for face in made.data.polygons:
            face.use_smooth = True
        made.modifiers.new("edges", "EDGE_SPLIT").split_angle = math.radians(35)
    if soft:
        edge = made.modifiers.new("bevel", "BEVEL")
        edge.width, edge.segments, edge.limit_method = soft, 3, "ANGLE"
    if parent:
        made.parent = parent
    return made


def box(at, size, surface, soft=0.003, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    made = bpy.context.object
    made.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(made, surface, soft, False, parent)


def rod(start, end, radius, surface, soft=0.0, parent=None, sides=48):
    start, end = Vector(start), Vector(end)
    along = end - start
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=sides, radius=radius, depth=along.length,
        location=(start + end) / 2, rotation=along.to_track_quat("Z", "Y").to_euler(),
    )
    return finish(bpy.context.object, surface, soft, True, parent)


def from_points(name, points, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    made = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(made)
    return made


def turned(profile, surface, axis="X", sides=160):
    """A shape on a lathe, from (along, radius) points."""
    points, faces = [], []
    for along, r in profile:
        for i in range(sides):
            a = 2 * math.pi * i / sides
            y, z = r * math.cos(a), r * math.sin(a)
            points.append((along, y, z) if axis == "X" else (y, z, along))
    for ring in range(len(profile) - 1):
        for i in range(sides):
            j = (i + 1) % sides
            faces.append((ring * sides + i, ring * sides + j, (ring + 1) * sides + j, (ring + 1) * sides + i))
    return finish(from_points("turned", points, faces), surface)


def wire(points, radius, surface):
    curve = bpy.data.curves.new("wire", "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution = "3D", radius, 4
    line = curve.splines.new("NURBS")
    line.points.add(len(points) - 1)
    for p, at in zip(line.points, points):
        p.co = (*at, 1)
    line.use_endpoint_u, line.order_u = True, 4
    curve.materials.append(surface)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new("wire", curve))
