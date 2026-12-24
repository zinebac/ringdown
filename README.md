# Ringdown

Real black hole mergers, replayed in the browser from the detectors' own recordings.

| Merger | Why it matters | Agreement with the recording | Signal above noise, here / published |
|---|---|---|---|
| GW250114 | The clearest recorded so far | 0.98 | 77.9 / 78.6 |
| GW150914 | The first ever detected | 0.90 | 23.7 / 25.2 |
| GW231123 | One of the heaviest | 0.86 | 20.1 / 21.8 |
| GW190814 | A black hole and something nine times lighter | 0.67 | 23.8 / 25.3 |
| GW240925 | A light pair, circling hundreds of times a second | 0.69 | 31.2 / 31.2 |

Agreement is for the detector that heard it best, 1 being perfect. Quiet signals score lower because noise hides them. Published values include the Virgo detector where it took part; these do not.

## Three views of the same moment

- **Light:** the two holes bend the starlight behind them. A film camera circles them. Drag to take over, ride along beside a hole, or watch from above or edge on.
- **Ripples:** the gravitational wave spreads over the plane of the orbit at the speed of light.
- **Detector:** stand inside an observatory, beside the 40 kg mirror that the recording moves.

The recording is also the timeline. Drag along it, show it as a spectrogram, or listen to it.

## What is real

- **The recording.** The public strain of both LIGO detectors, divided by its noise and limited to the tones listed on each page.
- **The prediction.** For GW150914, the numerical-relativity wave the archive publishes for it. For the others, IMRPhenomT from LALSuite, with the published masses and effective spin. Arrival time, phase and loudness are fitted, and for these four also the total mass, by 0.2% to 7%.
- **The sky.** Our own, as seen from Earth: a photograph for the glow and 61,408 catalogue stars at their measured places, brightness and colour. The merger's real surroundings are too far away to see.
- **The motion.** The angle and speed of the orbit come from that wave. The distance comes from Kepler's law with its first relativistic correction.

## What is approximate

- **Light around two holes.** Around one hole that does not spin the bending follows the exact equation. With two, their effects are added and the holes stand still while light passes. A full solution needs a supercomputer.
- **The film’s sound** is the predicted wave, as slow as the picture, with its tones moved to where speakers can play them. The recording itself lasts less than a second, and plays at its real speed after the film.
- **The age of the wave** in the opening follows from the published redshift, in a universe with the Planck 2018 values.
- **The gas** is an illustration, and can be switched off. Pairs like these most likely had little or none. It is there to show the shape of space around the holes: the same bending of light lifts the far side of each disc over the top. Its brightness and colour follow from its heat, its speed towards or away from you, and gravity. Its layout follows [simulations of heavier pairs](https://arxiv.org/abs/1904.12048): a small disc around each hole, two streams, and a lopsided wide disc.
- **The final fall.** Distance has no exact meaning while the holes merge, so the last moments are an illustration.
- **Spins.** The waves use one average spin along the orbit, not the tumbling spins some events may have. The final hole is drawn without its spin.
- **The ripples** fade as one over the distance, as they should, but leave out the space close to the holes. Their height is exaggerated.
- **The detector** is a 3D model, with the mirror at its true size and the room simplified. In reality the laser is invisible and about 12 cm wide, the glass behind the mirror hangs [5 mm away](https://arxiv.org/abs/1411.4547), and the mirror moves less than a hundredth of a proton's width.

## Run it

```bash
npm install
npm run dev
```

`npm test` runs the checks.

To rebuild an event from the archive, use `npm run prepare-event GW250114`. This needs [uv](https://docs.astral.sh/uv/), which fetches LALSuite by itself. To add an event, describe it in `scripts/events.ts` and `src/catalog.ts`.

The observatory is modelled and path-traced by a script in Blender, about 20 minutes on a Mac laptop. ffmpeg then turns its pictures into the files in `public/chamber`:

```bash
blender -b --factory-startup --python scripts/chamber/render.py -- data/renders 6144 72 still
blender -b --factory-startup --python scripts/chamber/render.py -- data/renders 6144 64 swing
ffmpeg -i data/renders/chamber.png -q:v 3 public/chamber/room.jpg
ffmpeg -start_number 0 -i data/renders/swing-%02d.png -q:v 3 -start_number 0 public/chamber/swing-%02d.jpg
```

`node scripts/sky.ts` rebuilds the star list from the HYG database, saved as `data/sky/hyg.csv`.

## Sources

Data from the [Gravitational Wave Open Science Center](https://gwosc.org), a service of LIGO Laboratory, the LIGO Scientific Collaboration, the Virgo Collaboration and KAGRA. Waves from [LALSuite](https://doi.org/10.7935/GT1W-FZ16).

Milky Way photograph by [ESO/S. Brunier](https://www.eso.org/public/images/eso0932a/), CC BY 4.0, scaled down with its stars smoothed out. Star positions from the [HYG database](https://github.com/astronexus/HYG-Database), CC BY-SA 4.0; `public/sky/stars.bin` is shared under the same licence.
