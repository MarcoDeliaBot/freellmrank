# Suoni dei video crema v4 (27/12/2026), creati qui dal codice: nessun campione altrui, nessun diritto, uguali a ogni corsa.
# Un rumore per ogni movimento (flash.mjs, eventi()). Solo numpy, come musica.py.
# Uso: python suoni.py <richiesta.json> <uscita.wav>
#   richiesta: { "durata": s, "eventi": [{ "k": "flash", "t": s, "g": forza }], "voci": [{ "file": wav, "da": s }] }
# Il livello segue la voce vera (rms delle voci), e i suoni si abbassano mentre la voce parla.
import json, sys, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(7)
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rng.standard_normal(int(d * SR))
norm = lambda x, g: x / (np.abs(x).max() + 1e-9) * g

def banda(x, a, b):  # passa-banda morbido, nel dominio delle frequenze
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    m = 1 / np.sqrt(1 + (a / f) ** 4) if a else 1.0
    return np.fft.irfft(np.fft.rfft(x) * m / np.sqrt(1 + (f / b) ** 4), len(x))

def sweep(f0, f1, d, p=1.0):
    t = T(d)
    return np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * (t / d) ** p) / SR)

def fruscio(d, f0, f1, env):  # rumore che sale o scende di tono
    n = noise(d); t = np.linspace(0, 1, len(n)); pos = f0 * (f1 / f0) ** t; out = np.zeros_like(n)
    for c in np.geomspace(180, 13000, 24):
        out += banda(n, c * .86, c * 1.16) * np.exp(-(np.log(pos / c) / .42) ** 2)
    return out * env(t)

def flash():
    a = norm(fruscio(.34, 350, 7000, lambda t: t ** 2.4), .55)
    b = norm(fruscio(.55, 8000, 500, lambda t: np.exp(-5 * t)), .42)
    boom = sweep(130, 46, .34) * np.exp(-T(.34) * 13) * .5
    o = np.zeros(int(.95 * SR)); o[:len(a)] += a; s = len(a) - int(.02 * SR); o[s:s + len(b)] += b; o[s:s + len(boom)] += boom
    return o, .32
def click():
    o = np.zeros(int(.13 * SR))
    for s, g in ((0, 1), (.07, .55)):
        c = banda(noise(.03), 2200, 9000) * np.exp(-T(.03) * 260); i = int(s * SR); o[i:i + len(c)] += norm(c, g)
    return o, 0
def pop(): d = .15; return sweep(330, 820, d, .6) * np.exp(-T(d) * 26) * np.minimum(1, T(d) * 400), 0
def tick(): d = .05; return np.sin(2 * np.pi * 1500 * T(d)) * np.exp(-T(d) * 110) * .6 + norm(banda(noise(d), 3000, 9000) * np.exp(-T(d) * 200), .4), 0
def card(): d = .16; return norm(banda(noise(d), 0, 900) * np.exp(-T(d) * 32), .8) + sweep(170, 85, d) * np.exp(-T(d) * 30) * .6, 0
def ding():
    t = T(.8); return sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, a, k in ((1046.5, .6, 7), (1568, .45, 6), (2093, .25, 9), (3136, .1, 14))), 0
def rise(): d = .6; return norm(sweep(260, 1050, d) * T(d) / d, .4) + norm(fruscio(d, 600, 6000, lambda t: t * (1 - t ** 8)), .35), 0
def draw(): return norm(fruscio(.5, 2500, 5200, lambda t: np.sin(np.pi * t) * (1 + .5 * np.sin(2 * np.pi * 22 * t))), .5), 0
def mark(): return norm(fruscio(.28, 1800, 3600, lambda t: np.sin(np.pi * t)), .6), 0

SUONI = dict(flash=(flash, .50), click=(click, .42), pop=(pop, .34), tick=(tick, .20), card=(card, .36), ding=(ding, .24), rise=(rise, .30), draw=(draw, .24), mark=(mark, .28))

def leggi(f):
    with wave.open(f) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
        if w.getnchannels() > 1: x = x.reshape(-1, w.getnchannels()).mean(1)
        return x, w.getframerate()

def main(richiesta, uscita):
    r = json.load(open(richiesta, encoding='utf8')); n = int(r['durata'] * SR); mix = np.zeros((n + SR, 2)); voce = np.zeros(n + SR); parlato = []
    for v in r.get('voci', []):
        x, sr = leggi(v['file']); parlato.append(x[np.abs(x) > .02])
        y = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), np.abs(x)); i = int(v['da'] * SR); y = y[:max(0, len(voce) - i)]; voce[i:i + len(y)] += y
    p = np.concatenate(parlato) if parlato else np.array([.13]); rms = float(np.sqrt((p ** 2).mean())) if len(p) else .13
    for e in r['eventi']:
        f, g = SUONI.get(e['k'], SUONI['tick']); x, pre = f(); i = max(0, int((e['t'] - pre) * SR)); x = x[:max(0, len(mix) - i)] * g * e.get('g', 1); q = rng.uniform(-.15, .15) if e['k'] in ('tick', 'card', 'pop') else 0
        mix[i:i + len(x), 0] += x * (1 - q); mix[i:i + len(x), 1] += x * (1 + q)
    k = int(.03 * SR); c = np.cumsum(np.concatenate([[0], voce])); env = np.zeros(len(voce)); env[:len(voce) - k] = (c[k:-1] - c[:-k - 1]) / k
    mix *= (1 - .42 * np.clip(env / (rms * .6), 0, 1))[:, None] * .62 * rms / .13
    out = (np.clip(np.tanh(mix[:n]), -1, 1) * 32767).astype(np.int16)
    with wave.open(uscita, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
    print(f"Suoni: {len(r['eventi'])} rumori, voce rms {rms:.3f}")

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
