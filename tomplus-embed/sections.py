"""Texts and HTML of the new sections for t-parts.eu/tom-plus/ (shared by the preview and the instructions)."""

HERO_BUTTON = ('<div class="wp-block-button is-style-outline"><a class="wp-block-button__link has-text-color wp-element-button" '
               'href="#demo" style="border-radius:7px;border-color:#F5B642;border-width:1px;color:#F5B642">Live-Demo ausprobieren</a></div>')

DISPLAY = {
    'anchor': 'demo',
    'title': 'ToM+ live ausprobieren',
    'text': ('Probiere das ToM+-Display direkt hier im Browser aus. Die Demo bildet die Seiten und die Bedienung '
             'des echten Displays nach: Tippe auf Werte und Symbole, wechsle zwischen Dashboard, Batterie-, Motor- '
             'und Trip-Seiten, öffne die Protokolle und die Einstellungen. Die Fahrdaten sind simuliert, die '
             'Beschriftungen sind wie am echten Gerät auf Englisch.'),
    'shortcode': '[tomplus_display_demo]',
    'iframe_src': 'demos/display/index.html',
    'height': 760,
}

WEBSERVER = {
    'anchor': 'webserver-demo',
    'title': 'Die ToM+-Weboberfläche live ausprobieren',
    'text': ('ToM+ bringt eine eigene Weboberfläche mit, die du mit jedem Browser auf Smartphone, Tablet oder PC '
             'öffnest – ohne App und ohne Cloud. Dort siehst du alle Live-Werte auf einen Blick und stellst WLAN, '
             'MQTT, Alarme, Erweiterungen und vieles mehr bequem ein. In dieser Demo kannst du alle Seiten '
             'durchklicken; es wird nichts an ein Gerät gesendet.'),
    'shortcode': '[tomplus_webserver_demo]',
    'iframe_src': 'demos/webserver/index.html',
    'height': 820,
}

BG = '#EAF1F8'


def section_html(s, embed):
    """The whole section as plain HTML (for a 'Custom HTML' block). embed = shortcode or iframe HTML."""
    return (f'<div id="{s["anchor"]}" class="tparts-tomplus-section" style="background-color:{BG};'
            f'padding:2.75rem 1.5rem;scroll-margin-top:90px">\n'
            f'  <div style="max-width:1100px;margin:0 auto">\n'
            f'    <h2 class="wp-block-heading">{s["title"]}</h2>\n'
            f'    <p>{s["text"]}</p>\n'
            f'    {embed}\n'
            f'  </div>\n'
            f'</div>')


def iframe_html(s, src):
    """Fallback without the plugin's shortcode: a plain iframe with a fixed height."""
    return (f'<iframe title="{s["title"]}" src="{src}" loading="lazy" '
            f'style="display:block;width:100%;max-width:1100px;height:{s["height"]}px;border:0;margin:1.5rem auto 0"></iframe>')
