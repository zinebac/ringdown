# How the data and pictures are made

The results are already in `public/`. These steps are only needed to change them, and run from the root of the project.

## Mergers

```bash
npm run prepare-event GW250114
```

This downloads the public recordings and writes `public/events/GW250114.json`. It needs [uv](https://docs.astral.sh/uv/), which fetches LALSuite by itself.

To add a merger, describe it in `scripts/events.ts` and `src/catalog.ts`, then run the command with its name.

## Observatory

A Blender script models the room and path-traces it, and ffmpeg turns the results into the files in `public/chamber`. The script renders on a Mac's graphics card, through Metal.

```bash
blender -b --factory-startup --python scripts/chamber/render.py -- data/renders 6144 72 still
blender -b --factory-startup --python scripts/chamber/render.py -- data/renders 6144 64 swing
ffmpeg -i data/renders/chamber.png -q:v 3 public/chamber/room.jpg
ffmpeg -start_number 0 -i data/renders/swing-%02d.png -q:v 3 -start_number 0 public/chamber/swing-%02d.jpg
```

## Stars

Save the [HYG database](https://github.com/astronexus/HYG-Database) as `data/sky/hyg.csv`, then:

```bash
node scripts/sky.ts
```
