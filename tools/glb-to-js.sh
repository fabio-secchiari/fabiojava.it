#!/usr/bin/env bash
# Converte public/assets/twizy.glb in twizy-glb.js (window.TWIZY_GLB in base64).
# Serve solo per host che non servono file .glb: su Cloudflare Pages non è necessario.
set -e
cd "$(dirname "$0")/../public/assets"
{ printf "window.TWIZY_GLB='"; base64 -w0 twizy.glb; printf "';\n"; } > twizy-glb.js
echo "creato public/assets/twizy-glb.js"
