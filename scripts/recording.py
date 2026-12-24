# /// script
# requires-python = ">=3.11"
# dependencies = ["h5py", "fsspec", "aiohttp", "certifi"]
# ///
"""Cuts a short piece out of an hour-long public recording, without downloading the rest.

Usage: uv run scripts/recording.py url start_gps seconds output
"""
import os
import sys

import certifi
import fsspec
import h5py

os.environ.setdefault("SSL_CERT_FILE", certifi.where())
url, start, seconds, output = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
with fsspec.open(url, "rb", block_size=2**20).open() as remote, h5py.File(remote) as recording:
    strain = recording["strain/Strain"]
    rate = round(1 / strain.attrs["Xspacing"])
    first = (start - int(strain.attrs["Xstart"])) * rate
    values = strain[first : first + seconds * rate]
if len(values) != seconds * rate or not all(v == v for v in values):
    sys.exit("The recording has a gap there.")
with open(output, "w") as out:
    out.write(f"# strain from {url}\n# {rate} samples per second, from GPS {start}, {seconds} s\n")
    out.writelines(f"{v:.10e}\n" for v in values)
