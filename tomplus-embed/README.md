# ToM+ demo per t-parts.eu

Sorgenti delle due demo del ToM+ (display e web server) e del plugin WordPress
"ToM+ Live-Demos" per la pagina https://t-parts.eu/tom-plus/.
Questa cartella non viene pubblicata da Cloudflare (pubblica solo `public/`).

## Come si ricostruisce

Da questa cartella, in ordine:

1. `python3 display/build_display.py ../public display/tom-display-demo.html`:
   estrae il simulatore del ToM+ da `public/index.html` (dal commento
   `TwizOMeter: display ToM+ ricostruito dal manuale` fino a `function devStart(){`)
   e lo mette nel `display/template.html`, con le icone incorporate.
2. `python3 webserver/src/build.py`: rifà `webserver/tom-webserver-demo.html`
   (se cambi `webserver/src/app.js` o `style.css`).
3. `python3 package.py`: copia le due demo nel plugin e crea
   `consegna/tparts-tomplus-demo.zip`. Questo è il file da caricare su WordPress.
4. `python3 build_preview.py ref/tom-plus-live.html`: crea l'anteprima della
   pagina t-parts con le demo dentro, in `consegna/anteprima-pagina/`.
5. `python3 build_docs.py`: scrive le istruzioni in tedesco in `consegna/`.

Poi lo zip completo per il gestore è il contenuto di `consegna/` compresso.

## Cosa c'è

- `plugin/tparts-tomplus-demo/`: il plugin (shortcode `[tomplus_display_demo]`
  e `[tomplus_webserver_demo]`, iframe con altezza automatica). Alza la versione
  in `tparts-tomplus-demo.php` (due punti) e `readme.txt` a ogni consegna.
- `sections.py`: testi in tedesco delle due sezioni.
- `display/shots/cmp_*.png`: confronti con le foto del manuale.
- `ref/video-frames/`: fotogrammi del video del ToM+ vero con l'animazione di
  chiusura (dopo il popup degli avvisi). L'animazione di apertura sul ToM+ è disabilitata.
- `ref/tom-plus-live.html`: copia salvata della pagina t-parts usata per l'anteprima.
- Manuale del ToM+ con le figure: repository `fabio-secchiari/tom-wizard`
  (`figures/pop-up_finale.png`, `figures/charging_page.jpg`, ...).
