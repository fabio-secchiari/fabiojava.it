"""Builds tom-display-demo.html: the ToM+ display simulator taken from fabiojava.it,
as one self-contained file (icons inlined as data URIs, no external requests).

usage: python3 build_display.py <fabiojava public dir> <output html>
"""
import base64, json, mimetypes, os, re, sys

SRC_DIR, OUT = sys.argv[1], sys.argv[2]
src = open(os.path.join(SRC_DIR, 'index.html'), encoding='utf-8').read()

# --- JS of the simulator: from its header comment up to devStart (excluded)
a = src.index('/* ====== TwizOMeter: display ToM+ ricostruito dal manuale (480x320) ====== */')
b = src.index('function devStart(){')
js = src[a:b]
assert "const ICON=n=>'icons/'+n;" in js
js = js.replace("const ICON=n=>'icons/'+n;", "const ICON=n=>TOMD_ICONS[n]||'';")
js = js.replace("const lcd=$('#lcd');", "const lcd=document.getElementById('tomd-lcd');")
js = js.replace("$('#lcdwrap')", "document.getElementById('tomd-wrap')").replace("$('#lcdbox')", "document.getElementById('tomd-box')")
assert "$(" not in js, re.findall(r".{40}\$\(.{40}", js)[:3]

# --- touch-zone labels (also shown as tooltips) in English, the language of the device
LABELS = {
    'Calibra': 'Calibrate', 'Cambia il dato': 'Change the value shown', 'Cambia il valore': 'Change the value shown',
    'Celle successive': 'Next cells / temperatures', 'Elimina i selezionati': 'Delete selected', 'Esci': 'Exit',
    'Impostazioni': 'Settings', 'In carica': 'On charge', 'Info batteria': 'Battery info',
    'Luminosita meno': 'Brightness -', 'Luminosita piu': 'Brightness +', 'MQTT e Wi-Fi': 'MQTT and Wi-Fi',
    'Ora e data': 'Time / date', 'Pagina batteria': 'Battery page', 'Pagina iniziale': 'Start page',
    'Pagina motore': 'Motor page', 'Pagina': 'Page', 'Porta in primo piano': 'Bring to the big gauge',
    'Registrazioni precedenti': 'Older records', 'Seleziona': 'Select',
    'Registro (tieni premuto per cambiare)': 'Logs (hold to switch: alarms, errors, trip history)',
    'Trip (tieni premuto 3 s per la pausa)': 'Trip (hold 3 s to pause recording)',
    'Trip (tieni premuto 3 s per pausa o azzeramento)': 'Trip (hold 3 s to pause or reset)',
    'Valore della barra di potenza': 'Power bar value', 'kWh meno': 'kWh -', 'kWh piu': 'kWh +',
}
for it, en in sorted(LABELS.items(), key=lambda kv: -len(kv[0])):
    js = js.replace("'" + it + "'", "'" + en + "'")
js = js.replace("'Pagina '+r[0]", "({bat:'Battery page',mot:'Motor page',binfo:'Battery info',gyro:'Gyroscope page'}[r[0]]||r[0])")
left = [l for l in LABELS if "'" + l + "'" in js]
assert not left, left

# --- icons actually referenced, inlined
icons = {}
for f in sorted(os.listdir(os.path.join(SRC_DIR, 'icons'))):
    if f in js:
        p = os.path.join(SRC_DIR, 'icons', f)
        mt = mimetypes.guess_type(f.lower())[0] or 'image/png'
        icons[f] = 'data:%s;base64,%s' % (mt, base64.b64encode(open(p, 'rb').read()).decode())

# --- CSS of the LCD, scoped under #tomd-demo
css_lines = [l for l in src.split('\n') if l.startswith('.lcd')]
lcd_css = '\n'.join('#tomd-demo ' + l.replace(',.lcd', ',#tomd-demo .lcd') for l in css_lines)
lcd_css = lcd_css.replace('@media (hover:hover){', '')  # handled below
hover = "@media (hover:hover){#tomd-demo .lcd .hz:hover{box-shadow:inset 0 0 0 1px rgba(170,205,255,.24)}}"
lcd_css = '\n'.join(l for l in lcd_css.split('\n') if ':hover' not in l) + '\n' + hover
lcd_css += '\n@keyframes tomHold{to{width:76%}}'

tpl = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'template.html'), encoding='utf-8').read()
out = (tpl.replace('/*LCD_CSS*/', lcd_css)
          .replace('/*ICONS*/', 'const TOMD_ICONS=' + json.dumps(icons) + ';')
          .replace('/*SIM_JS*/', js))
open(OUT, 'w', encoding='utf-8').write(out)
print('written', OUT, len(out) // 1024, 'KB,', len(icons), 'icons')
