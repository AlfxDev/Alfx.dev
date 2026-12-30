#!/usr/bin/env python3
"""Genera assets/voz.wav a partir de guion.json con una voz local y gratuita (Kokoro).

Uso: voz.py <carpeta-episodio> [--duracion 28] [--voz ef_dora]
Requiere: pip install kokoro-onnx soundfile
Cada frase tiene que entrar entre "t" y "hasta". Si no entra, se acelera
hasta 1.25x; si aun así no entra, falla para que se acorte el texto.
"""
import argparse, json, os, subprocess, sys
from pathlib import Path
import numpy as np
import soundfile as sf

MAX_VEL = 1.25
p = argparse.ArgumentParser()
p.add_argument("carpeta", type=Path)
p.add_argument("--duracion", type=float, default=28)
p.add_argument("--voz", default="ef_dora")
a = p.parse_args()
tmp = a.carpeta / ".voz"
tmp.mkdir(exist_ok=True)
env = {**os.environ, "HYPERFRAMES_PYTHON": sys.executable, "HYPERFRAMES_SKIP_SKILLS": "1"}

def decir(texto, vel, i):
    txt, wav = tmp / f"{i}.txt", tmp / f"{i}.wav"
    txt.write_text(texto, encoding="utf-8")
    subprocess.run(["npx", "-y", "hyperframes@0.10.82", "tts", "--text-file", str(txt),
                    "--voice", a.voz, "--speed", f"{vel:.2f}", "-o", str(wav)],
                   check=True, env=env, stdout=subprocess.DEVNULL)
    x, sr = sf.read(wav, dtype="float32")
    ruido = np.flatnonzero(np.abs(x) > 0.01)
    return x[ruido[0]:ruido[-1] + int(sr * 0.05)], sr

pista, errores = None, []
for i, f in enumerate(json.loads((a.carpeta / "guion.json").read_text(encoding="utf-8"))):
    lugar = f["hasta"] - f["t"]
    x, sr = decir(f["texto"], 1.0, i)
    vel = 1.0
    if len(x) / sr > lugar:
        vel = min(MAX_VEL, len(x) / sr / lugar * 1.03)
        x, sr = decir(f["texto"], vel, i)
    dura = len(x) / sr
    print(f"{f['t']:6.2f}s  {dura:4.2f}/{lugar:4.2f}s  x{vel:.2f}  {f['texto']}")
    if dura > lugar:
        errores.append(f["texto"])
        continue
    if pista is None:
        pista = np.zeros(int(a.duracion * sr), dtype="float32")
    ini = int(f["t"] * sr)
    pista[ini:ini + len(x)] += x
if errores:
    sys.exit("No entran, acortar: " + " | ".join(errores))
pista *= 0.89 / np.abs(pista).max()
sf.write(a.carpeta / "assets/voz.wav", pista, sr)
