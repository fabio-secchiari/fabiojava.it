# fabiojava.it

Sito personale in 3D: una scrivania da esplorare scorrendo la pagina.
Sopra la scrivania ci sono NodoTech Studio, la mia Twizy con il TwizOMeter (ToM+) e i miei piccoli tool.

Il sito è statico: HTML, JavaScript e immagini.
Non c'è niente da compilare.

## Struttura

| Percorso | Cosa contiene |
| --- | --- |
| `public/` | il sito da pubblicare |
| `public/index.html` | tutta la scena (Three.js r128) e i testi; i contenuti modificabili sono negli oggetti `CFG`, `POSTITS` e `SECS` |
| `public/vendor/three.min.js` | Three.js r128 servito in locale, senza CDN |
| `public/assets/twizy.glb` | il modello 3D della Twizy |
| `public/assets/demo/` | gli screenshot delle demo nei pannelli |
| `public/icons/` | le icone originali del ToM+ |
| `public/demos/tom-webserver.html` | la demo del web server del ToM+, in un unico file (si apre dall'abitacolo della Twizy) |
| `public/_headers` | header di cache e di sicurezza per Cloudflare Pages |
| `blender/twizy.py` | lo script Blender che genera `twizy.glb` |
| `tools/glb-to-js.sh` | crea `twizy-glb.js` solo per host che non servono i file `.glb` (su Cloudflare non serve) |

## Pubblicare su Cloudflare Pages

1. Apri Cloudflare, poi Workers & Pages, poi Create, poi Pages, poi Connect to Git.
2. Scegli il repository `fabio-secchiari/fabiojava.it`.
3. Imposta la build così:
   - Production branch: `main`
   - Framework preset: `None`
   - Build command: lascialo vuoto
   - Build output directory: `public`
4. Avvia il deploy con Save and Deploy.
5. Per il dominio vai su Custom domains, poi Set up a custom domain, e aggiungi `fabiojava.it` e `www.fabiojava.it`.
   - Se il DNS è già su Cloudflare, i record vengono creati da soli.

Ogni push su `main` pubblica di nuovo il sito.
Gli altri branch ottengono un'anteprima.

In alternativa puoi pubblicare dalla riga di comando con Wrangler:

```bash
npx wrangler pages deploy public --project-name fabiojava
```

## Provare in locale

```bash
python3 -m http.server 8000 -d public
```

Poi apri http://localhost:8000.
La pagina va servita da un server: aperta come file non carica il modello `.glb`.

## Rigenerare la Twizy

Lo script richiede Blender 5 come modulo Python (`pip install bpy`) e `shapely`.

```bash
python3 blender/twizy.py public/assets/twizy.glb
```
