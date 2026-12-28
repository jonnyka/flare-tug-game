"""Builds the film's sound from the logged game sounds and one music file.

python3 marketing/film/mix.py music.mp3 out.wav
"""
import json, os, re, subprocess, sys
import numpy as np

here = os.path.dirname(os.path.abspath(__file__))
root = os.path.join(here, '..', '..')
out_dir = os.environ.get('FILM_OUT', os.path.join(root, 'dist', 'film'))
SR = 48000
line = json.load(open(os.path.join(out_dir, 'timeline.json')))
at = dict(line['marks'])
total = int(line['frames'] / 60 * SR)


def load(path, channels=1):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', str(channels), '-ar', str(SR),
                          '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, channels).astype(np.float64)


def ramp(points):
    """Gain curve through (seconds, value) points."""
    t, v = zip(*points)
    return np.interp(np.arange(total) / SR, t, v)[:, None]


def smooth(x, sec):
    n = int(sec * SR)
    c = np.cumsum(np.concatenate([np.full(n, x[0]), x]))
    return (c[n:] - c[:-n]) / n


clips = {}
effects, voice = np.zeros((total, 1)), np.zeros((total, 1))
speaking = np.zeros(total)


def add(track, start, data):
    i = int(round(start * SR))
    n = min(len(data), total - i)
    if n > 0:
        track[i:i + n] += data[:n]
    return i, max(0, n)


for s in line['sounds']:
    if 'clip' in s:
        name = s['clip']
        if name not in clips:
            clips[name] = load(os.path.join(root, 'audio', name + '.mp3'))
        data = clips[name]
        if s['rate'] != 1:
            x = np.arange(0, len(data) - 1, s['rate'])
            data = np.interp(x, np.arange(len(data)), data[:, 0])[:, None]
        data = data * s['gain']
        if 'end' in s:
            n = max(1, int((s['end'] - s['at']) * SR))
            if n < len(data):
                data = data[:n].copy()
                f = min(n, int(.03 * SR))
                data[-f:] *= np.linspace(1, 0, f)[:, None]
        if s['bus'] == 'voice':
            i, n = add(voice, s['at'], data)
            speaking[i:i + n] = 1
        else:
            add(effects, s['at'], data)
    else:
        length = s['ramps'][-1][2]
        t = np.arange(int(length * SR)) / SR
        rise = np.minimum(t / .006, 1) * .26
        fall = .26 * (.0001 / .26) ** np.clip((t - .006) / (length - .006), 0, 1)
        tone = 2 / np.pi * np.arcsin(np.sin(2 * np.pi * s['hz'] * t))
        add(effects, s['at'], (tone * np.minimum(rise, fall))[:, None])

duck = smooth(speaking, .12)[:, None]
effects = effects * .5 * (1 - .45 * duck)
voice = voice * 1.2

# The score was composed in sections at 120 BPM. Each section starts with its scene and repeats whole bars
# when the scene is longer. Every join sits on the score's half-second beat.
score = load(sys.argv[1], 2)
sections = {'open': (None, 7.08), 'jackpot': (7.08, 19.75), 'ram': (40.57, 57.18), 'fork': (19.75, 40.57),
            'blackout': (40.57, 57.18), 'final': (57.18, 66.12), 'keep': (66.12, 76.4), 'break': (76.43, 79.95),
            'send': (None, 87.6), 'outro': (87.6, 96.7)}
climax = 79.95
order = list(sections)
music = np.zeros((total, 2))
fade = int(.06 * SR)
beat = None


def place(film, src, length):
    """Copy one stretch of score with a short equal-power fade on both ends."""
    n = int((length + .06) * SR)
    part = score[int(src * SR):int(src * SR) + n].copy()
    k = np.sin(np.linspace(0, np.pi / 2, fade))[:, None]
    if film > 0 or src > 0:
        part[:fade] *= k
    part[-fade:] *= k[::-1]
    add(music, film, part)


for name, following in zip(order, order[1:] + ['end']):
    first, last = sections[name]
    start, stop = at[name], at[following]
    if name == 'keep':
        stop = at['rewind']
    if first is None:
        first = last - (stop - start)
    if name == 'send':
        # The climax ends on its last note. A longer scene repeats its closing bars.
        bars = 2 * max(0, int(np.ceil((climax - first) / 2)))
        src = first + bars
        place(start, src, last - src)
        if bars:
            place(start + last - src, last - bars, bars)
        continue
    beat = beat if beat is not None and name not in ('break', 'send', 'outro') else (start - first) % .5
    src = first + ((start - first - beat + .25) % .5 - .25)
    src = max(0, src)
    while start < stop - .01:
        length = min(stop - start, last - src)
        if length < .3:
            length = min(stop - start, .3)
        place(start, src, length)
        start += length
        back = 2 * max(1, int((last - first) // 2) - 1)
        src = last - min(back, 8)

# As in the game, the music is muffled in the hangar and opens up in battle.
spectrum = np.fft.rfft(music, axis=0)
hz = np.fft.rfftfreq(total, 1 / SR)[:, None]
muffled = np.fft.irfft(spectrum / np.sqrt(1 + (hz / 900) ** 4), total, axis=0)
curve = [(0, 0)]
for t, fighting in line['battles']:
    # The last win stays loud.
    if t > at['send'] and not fighting:
        break
    curve += [(max(curve[-1][0], t - .02), curve[-1][1]), (t + (.25 if fighting else .9), float(fighting))]
opened = ramp(sorted(curve))
music = muffled * (1 - opened) * .72 + music * opened

# The score breaks down as the convoy is lost, stops for the rewind and returns for the second attempt.
lost, rewind, again, send = at['lost'], at['rewind'], at['break'], at['send']
music *= ramp([(0, 1), (lost, 1), (lost + .15, .45), (rewind - .1, .3), (rewind, 0), (again, 0), (again + 1.2, .8), (send, 1),
               (at['end'] - 2, 1), (at['end'], 0)])
music *= .5 * (1 - .65 * duck)

# The rewind plays the lost battle backwards and faster.
bed = effects + music
tape = bed[int((rewind - 7.5) * SR):int(rewind * SR)][::-1]
pace = np.cumsum(.8 + 6.2 * np.sin(np.linspace(0, np.pi, int((again - rewind - .35) * SR))) ** 2)
pace = pace / pace[-1] * (len(tape) - 2)
whir = np.stack([np.interp(pace, np.arange(len(tape)), tape[:, c]) for c in (0, 1)], 1)
edge = int(.05 * SR)
whir[:edge] *= np.linspace(0, 1, edge)[:, None]
whir[-edge * 4:] *= np.linspace(1, 0, edge * 4)[:, None]
mix = bed + voice
add(mix, rewind, whir * .8)

peak = np.abs(mix).max()
mix = np.tanh(mix / max(1, peak / 1.3))
pcm = mix.astype(np.float32).tobytes()
heard = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                        '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], input=pcm, capture_output=True).stderr
gain = -14 - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', heard.decode())[-1])
raw = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af',
                      f'volume={gain}dB,alimiter=limit=.72:level=false:attack=2:release=60',
                      '-c:a', 'pcm_s16le', sys.argv[2]],
                     input=pcm, capture_output=True)
if raw.returncode:
    sys.exit(raw.stderr.decode()[-800:])


def level(a, b, x):
    part = x[int(a * SR):int(b * SR)]
    return round(20 * np.log10(np.sqrt((part ** 2).mean()) + 1e-9), 1)


names = [n for n, _ in line['marks']]
for a, b in zip(names, names[1:]):
    print(f"{a:10} {at[a]:6.1f}  music {level(at[a], at[b], music):6}  effects {level(at[a], at[b], effects):6}"
          f"  voice {level(at[a], at[b], voice):6}")
