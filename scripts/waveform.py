# /// script
# requires-python = ">=3.11"
# dependencies = ["lalsuite", "numpy"]
# ///
"""Writes the wave two black holes send out, as time and strain on each line.

Uses IMRPhenomT, a model from the detector teams' LALSuite that is tuned to supercomputer simulations.
Usage: uv run scripts/waveform.py mass1 mass2 spin from_hz rate output   (masses as the detectors see them)
"""
import sys

import lal
import lalsimulation as sim

mass1, mass2, spin, from_hz, rate = map(float, sys.argv[1:6])
solar = lal.MSUN_SI
wave, _ = sim.SimInspiralChooseTDWaveform(
    mass1 * solar, mass2 * solar, 0, 0, spin, 0, 0, spin, 1e8 * lal.PC_SI, 0, 0, 0, 0, 0,
    1 / rate, from_hz, from_hz, None, sim.IMRPhenomT,
)
nu = mass1 * mass2 / (mass1 + mass2) ** 2
final_spin = sim.SimIMRPhenomXFinalSpin2017(nu, spin, spin)
start = float(wave.epoch)
with open(sys.argv[6], "w") as out:
    out.write(f"# final spin {final_spin:.4f}\n")
    for i, strain in enumerate(wave.data.data):
        out.write(f"{start + i / rate:.12f} {strain:.10e}\n")
