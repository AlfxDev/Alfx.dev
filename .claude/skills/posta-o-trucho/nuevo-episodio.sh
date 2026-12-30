#!/usr/bin/env bash
# Crea la carpeta de un episodio a partir de la plantilla.
# Uso: nuevo-episodio.sh <carpeta-destino>   (Node 22.19+ y FFmpeg)
set -euo pipefail
dest="${1:?Falta la carpeta destino}"
aqui="$(cd "$(dirname "$0")" && pwd)"
[ -e "$dest" ] && { echo "Ya existe: $dest" >&2; exit 1; }
mkdir -p "$dest/assets"
dest="$(cd "$dest" && pwd)"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
cp "$aqui/plantilla/index.html" "$aqui/plantilla/guion.json" "$dest/"
(cd "$tmp" && npm pack --silent gsap@3.15.0 @fontsource-variable/inter@5 >/dev/null
 for f in *.tgz; do mkdir "x-$f"; tar xzf "$f" -C "x-$f"; done
 cp x-gsap-*/package/dist/gsap.min.js "$dest/assets/"
 cp x-fontsource-*/package/files/inter-latin-wght-normal.woff2 "$dest/assets/inter.woff2")
# Tics de 4 a 9 s, golpe a los 9, aviso en cada pista y acorde de cierre.
ffmpeg -v error -y -f lavfi -i "aevalsrc='0.25*sin(2*PI*880*t)*exp(-40*mod(t,1))*between(t,4,8.99)+0.8*sin(2*PI*(55+60*exp(-12*(t-9)))*(t-9))*exp(-5*(t-9))*between(t,9,11)+0.22*sin(2*PI*523*t)*(exp(-12*(t-10.6))*between(t,10.6,12)+exp(-12*(t-15.6))*between(t,15.6,17)+exp(-12*(t-19.6))*between(t,19.6,21))+0.2*(sin(2*PI*392*t)+sin(2*PI*494*t)+sin(2*PI*587*t))/2*exp(-2.5*(t-23.4))*between(t,23.4,28)':d=28:s=48000" "$dest/assets/sfx.wav"
echo "Listo: $dest"
