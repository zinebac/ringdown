"""The laser beam, as if the air made it visible, and the spot where it lands."""
from mirror import HALF
from shapes import rod


def add_beam(looks, moving, swing):
    rod((HALF + swing + 0.003, 0, 0), (4000, 0, 0), 0.005, looks.beam, sides=24)
    # Its last stretch moves with the mirror, so that no gap opens between them.
    rod((HALF + 0.002, 0, 0), (HALF + 2 * swing + 0.01, 0, 0), 0.005, looks.beam, parent=moving, sides=24)
    rod((HALF + 0.001, 0, 0), (HALF + 0.0015, 0, 0), 0.018, looks.beam, parent=moving)
