# Flare Tug marketing media

Finished files go to `dist/starfield`, which is not in Git. This folder holds what is needed to rebuild them.

| File | Built from |
| --- | --- |
| `flare-tug-demo.mp4` | `film/` |
| `flare-tug-demo.en.srt` | `film/subtitles.js` |
| `flare-tug-pitch.pdf` | `deck/`, with shots taken from the film |
| `flare-tug-entry.txt` | `entry.txt`, with times taken from the film |
| `flare-tug-cover.png` | Kept from the first package |

`cover.jpg` is a small copy of the cover for the main README.

## Film

The film replays one run on seed 540. `film/decisions.json` lists every hold, pick, swap, design, deal and route. `film/story.js` plays them through `fleet.js` and stops if the story no longer holds, for example after a balance change. `film/film.js` directs the camera, clicks and captions. `film/render.js` steps the built game one frame at a time, so the result does not depend on the speed of the computer.

```sh
export NODE_PATH=/path/to/node_modules CHROMIUM_BIN=/path/to/chrome-headless-shell
node build.js
node marketing/film/story.js
node marketing/film/render.js dry
node marketing/film/render.js stills 8 26 73
node marketing/film/render.js video
python3 marketing/film/mix.py marketing/film/score.mp3 dist/film/sound.wav
```

`film/mix.py` starts each section of the score with its scene and repeats whole bars when a scene is longer. `film/music.js` generates a new score with ElevenLabs. Update the section times in `mix.py` after a new score.

## Package

```sh
ffmpeg -i dist/film/picture.mp4 -i dist/film/sound.wav -c:v copy -c:a aac -b:a 256k dist/film/film.mp4
node marketing/deck/build.js dist/film/film.mp4 dist/starfield/flare-tug-cover.png dist/film/pitch.pdf
node marketing/package.js dist/film/film.mp4 dist/film/pitch.pdf
```
