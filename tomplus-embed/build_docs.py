"""Writes the instructions (German, for the site manager and ChatGPT) and the two paste-ready snippets."""
import os
import sections as S

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'consegna')
os.makedirs(OUT, exist_ok=True)

A = S.section_html(S.DISPLAY, S.DISPLAY['shortcode'])
B = S.section_html(S.WEBSERVER, S.WEBSERVER['shortcode'])
open(os.path.join(OUT, 'CODE-A-Display-Demo.html'), 'w', encoding='utf-8').write(A + '\n')
open(os.path.join(OUT, 'CODE-B-Weboberflaeche-Demo.html'), 'w', encoding='utf-8').write(B + '\n')

doc = f"""# ToM+ Live-Demos für t-parts.eu/tom-plus/

Dieses Paket fügt der ToM+-Seite zwei interaktive Demos hinzu:

- **Display-Demo**: das ToM+-Display zum Antippen, mit simulierten Fahrdaten.
- **Weboberflächen-Demo**: die Weboberfläche von ToM+, alle Seiten zum Durchklicken.

Beide Demos laufen vollständig im Browser.
Sie laden nichts von anderen Servern, setzen keine Cookies und senden keine Daten.

Der Aufbau ist derselbe wie beim „Rozhkov Twizy Display Simulator“ auf t-parts.eu:
ein kleines Plugin enthält die Demos und zeigt sie in einem iframe an.

Alle bisherigen Inhalte der Seite bleiben unverändert.
Es kommen nur zwei neue Abschnitte hinzu, dazu optional ein dritter Button oben auf der Seite.

## Inhalt des Pakets

| Datei | Wofür |
| --- | --- |
| `tparts-tomplus-demo.zip` | das WordPress-Plugin mit beiden Demos (nicht entpacken) |
| `CODE-A-Display-Demo.html` | der Code für den Abschnitt „{S.DISPLAY['title']}“ |
| `CODE-B-Weboberflaeche-Demo.html` | der Code für den Abschnitt „{S.WEBSERVER['title']}“ |
| `anteprima-pagina/index.html` | Vorschau: so sieht die Seite danach aus (im Browser öffnen) |

## Schritt 1: Plugin installieren

1. WordPress-Admin öffnen und auf **Plugins → Neues Plugin hinzufügen → Plugin hochladen** gehen.
2. Die Datei `tparts-tomplus-demo.zip` auswählen.
3. **Jetzt installieren** und danach **Aktivieren** klicken.

Das Plugin heißt danach „ToM+ Live-Demos“.

## Schritt 2: Abschnitt A einfügen (Display-Demo)

1. Die Seite **ToM+** im Editor öffnen.
2. Den Abschnitt **„Entdecke, was dein Twizy dir bisher nicht gezeigt hat“** suchen. Er endet mit dem Satz „Die angezeigten Werte und Seiten lassen sich nach den eigenen Wünschen zusammenstellen und anordnen.“
3. **Direkt nach** diesem Abschnitt und **vor** dem Abschnitt „Einfach montieren – ohne Änderungen am Twizy“ einen neuen Block vom Typ **„Individuelles HTML“** (Custom HTML) einfügen.
4. Den gesamten Inhalt von `CODE-A-Display-Demo.html` unverändert hineinkopieren.

## Schritt 3: Abschnitt B einfügen (Weboberflächen-Demo)

1. Den Abschnitt **„Deinen Twizy aus der Ferne im Blick behalten“** suchen. Er endet mit dem Hinweis „Die Ladefunktionen hängen von der jeweiligen Fahrzeug- und Ladegeräte-Konfiguration ab …“
2. **Direkt nach** diesem Abschnitt und **vor** dem Abschnitt „Batterie, Fehler und Fahrdaten besser verstehen“ einen neuen Block **„Individuelles HTML“** einfügen.
3. Den gesamten Inhalt von `CODE-B-Weboberflaeche-Demo.html` unverändert hineinkopieren.

## Schritt 4 (optional): Button oben auf der Seite

Ganz oben stehen die Buttons „Jetzt ToM+ bestellen“ und „Videos ansehen“.
Dort einen dritten Button hinzufügen:

- Text: **Live-Demo ausprobieren**
- Link: **#demo**
- Stil: wie „Videos ansehen“ (Kontur), Farbe des Rahmens und der Schrift: **#F5B642**

## Schritt 5: Speichern und prüfen

1. **Aktualisieren** klicken und die Seite ansehen.
2. In beiden neuen Abschnitten muss die Demo erscheinen. Auf dem Display muss man tippen können, in der Weboberfläche zwischen den Seiten wechseln.
3. Auch am Smartphone prüfen.

Wenn statt der Demo nur der Text `[tomplus_display_demo]` oder `[tomplus_webserver_demo]` zu sehen ist, ist das Plugin nicht aktiviert (Schritt 1).

Wenn ein Cache-Plugin aktiv ist, nach dem Speichern den Cache leeren.

## Wichtig

- Den Code aus den Dateien **nicht verändern oder „verbessern“**.
- Die Shortcodes `[tomplus_display_demo]` und `[tomplus_webserver_demo]` müssen genau so stehen bleiben.
- Die bisherigen Abschnitte, das Bestellformular, die Videos und die Preise **nicht verändern**.
- Bei einem Update des Plugins einfach die neue ZIP-Datei hochladen. WordPress fragt dann, ob die vorhandene Version ersetzt werden soll: mit **Ja** bestätigen.

## Text für ChatGPT

Wenn du ChatGPT um Hilfe bittest, kopiere diesen Absatz und hänge die Dateien an:

> Ich habe eine WordPress-Seite „ToM+“ (t-parts.eu/tom-plus/), die mit dem Block-Editor gebaut ist. Ich möchte nichts an den bestehenden Inhalten ändern. Ich muss nur: (1) das Plugin `tparts-tomplus-demo.zip` hochladen und aktivieren, (2) zwei Blöcke vom Typ „Individuelles HTML“ an zwei bestimmten Stellen einfügen und den Code aus `CODE-A-Display-Demo.html` und `CODE-B-Weboberflaeche-Demo.html` unverändert hineinkopieren, so wie es in `ANLEITUNG.md` steht. Bitte erkläre mir Schritt für Schritt, wo ich im WordPress-Editor klicken muss. Den Code bitte nicht umschreiben.

## Fallback ohne Shortcode

Falls die Shortcodes aus irgendeinem Grund nicht funktionieren, kann im Block statt des Shortcodes direkt dieser iframe stehen (das Plugin muss trotzdem installiert sein):

Display-Demo:

```html
{S.iframe_html(S.DISPLAY, 'https://t-parts.eu/wp-content/plugins/tparts-tomplus-demo/demos/display/index.html')}
```

Weboberflächen-Demo:

```html
{S.iframe_html(S.WEBSERVER, 'https://t-parts.eu/wp-content/plugins/tparts-tomplus-demo/demos/webserver/index.html')}
```

Mit diesem Fallback passt sich die Höhe nicht automatisch an.
"""
open(os.path.join(OUT, 'ANLEITUNG.md'), 'w', encoding='utf-8').write(doc)
print('docs written in', OUT)
