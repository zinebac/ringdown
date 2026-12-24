"""The mirror, everything it hangs from, and the cage around it."""
from shapes import box, rod, turned, wire

# 34 cm wide, 20 cm thick, 40 kg of glass.
RADIUS, HALF = 0.17, 0.10


def add_mirror(looks, moving):
    # A polished glass cylinder with flats on its sides and a coated face.
    rod((-HALF, 0, 0), (HALF, 0, 0), RADIUS, looks.glass, 0.004, moving, 200)
    rod((HALF + 0.0004, 0, 0), (HALF + 0.0008, 0, 0), RADIUS - 0.006, looks.coating, 0, moving, 200)
    for side in (-1, 1):
        y = side * (RADIUS + 0.004)
        box((0, y, -0.01), (0.075, 0.016, 0.028), looks.glass, 0.003, moving)
        # Two fibres of glass to the mass above, and steel wires from there on.
        for end in (-1, 1):
            rod((end * 0.022, y, 0), (end * 0.022, y, 0.60), 0.0007, looks.glass, 0, moving, 12)
            rod((end * 0.022, y, 0.60), (end * 0.022, side * 0.13, 0.93), 0.0008, looks.bolt, 0, moving, 12)
            rod((end * 0.03, side * 0.11, 0.98), (end * 0.03, side * 0.09, 1.28), 0.0009, looks.bolt, 0, moving, 12)
    # The mass above, also glass, and the two steel ones it hangs from.
    rod((-HALF, 0, 0.60), (HALF, 0, 0.60), RADIUS, looks.glass, 0.004, moving, 200)
    for z, size in ((0.95, (0.16, 0.36, 0.085)), (1.30, (0.15, 0.40, 0.075))):
        box((0, 0, z), size, looks.brushed, 0.006, moving)
        top = z + size[2] / 2
        for x in (-0.05, 0.05):
            for y in (-0.13, -0.05, 0.05, 0.13):
                rod((x, y, top), (x, y, top + 0.012), 0.010, looks.bolt, 0.002, moving, 6)

    # The reaction mass behind, on its own chain, with gold drive electrodes.
    rod((-0.33, 0, 0), (-0.205, 0, 0), RADIUS, looks.glass, 0.004, sides=160)
    for r in (0.085, 0.125, 0.158):
        turned([(-0.2042, r), (-0.2042, r + 0.012), (-0.2036, r + 0.012), (-0.2036, r)], looks.gold)
    box((-0.27, 0, 0.60), (0.12, 0.34, 0.30), looks.brushed, 0.01)
    # A ring that heats the mirror's edge.
    turned([(-0.075, 0.195), (-0.075, 0.207), (-0.060, 0.207), (-0.060, 0.195), (-0.075, 0.195)], looks.copper)


def add_cage(looks):
    levels = (-0.46, 0.33, 0.80, 1.36)
    # The corner in front of the visitor is taken out, as for maintenance.
    for x, y in ((-0.42, -0.33), (-0.42, 0.33), (0.20, 0.33)):
        box((x, y, 0.45), (0.045, 0.045, 1.9), looks.aluminium, 0.004)
        for z in (-0.25, 0.32, 0.78, 1.15):
            box((x, y * 0.915, z), (0.07, 0.012, 0.09), looks.aluminium, 0.002)
            for up in (-0.028, 0.028):
                rod((x, y * 0.915 - 0.012, z + up), (x, y * 0.915 + 0.012, z + up), 0.006, looks.bolt, 0.001, sides=6)
    for z in levels:
        above = z > 1
        for x in (-0.42, 0.20):
            if x < 0 or above:
                box((x, 0, z), (0.04, 0.66, 0.04), looks.aluminium, 0.004)
        for y in (-0.33, 0.33):
            if y > 0 or above:
                box((-0.11, y, z), (0.62, 0.035, 0.04), looks.aluminium, 0.004)
    box((-0.11, 0, -0.50), (0.74, 0.78, 0.035), looks.aluminium, 0.004)

    for i in range(5):
        y = 0.36 + i * 0.012
        wire([
            (-0.44, y, 1.7), (-0.45, y, 1.1), (-0.47 - i * 0.004, y, 0.5),
            (-0.45, y, 0.0), (-0.46, y + 0.03, -0.55), (-0.7, y + 0.2, -0.80),
        ], 0.004, looks.cable)
