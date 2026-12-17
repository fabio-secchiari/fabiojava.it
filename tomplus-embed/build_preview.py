"""Preview of the updated t-parts.eu/tom-plus/ page: the live page as saved, plus the two demo sections.
usage: python3 build_preview.py <saved tom-plus.html>   (run package.py first)"""
import os, shutil, sys
from bs4 import BeautifulSoup
import sections as S

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'consegna', 'anteprima-pagina')
src = open(sys.argv[1], encoding='utf-8').read()
soup = BeautifulSoup(src, 'lxml')

main = soup.find(id='wf-main')
blocks = [c for c in main.children if getattr(c, 'name', None)]
assert 'Entdecke' in blocks[2].get_text() and 'Ferne' in blocks[4].get_text(), 'page structure changed'


def frag(html):
    return BeautifulSoup(html, 'html.parser')


def embed(s):
    return (f'<iframe class="tparts-tomplus-demo-frame" title="{s["title"]}" src="{s["iframe_src"]}" '
            f'style="display:block;width:100%;height:{s["height"]}px;border:0;margin:1.5rem auto 0;background:transparent" loading="lazy"></iframe>')


blocks[4].insert_after(frag(S.section_html(S.WEBSERVER, embed(S.WEBSERVER))))
blocks[2].insert_after(frag(S.section_html(S.DISPLAY, embed(S.DISPLAY))))

# third button in the hero
btns = blocks[0].find(class_='wp-block-buttons')
btns.append(frag(S.HERO_BUTTON))

# preview only: no preloader, a banner, the same auto-height listener as the plugin
head_style = soup.new_tag('style')
head_style.string = ('#wf_preloader{display:none!important}'
                     '.tparts-preview-banner{position:sticky;top:0;z-index:99999;background:#F5B642;color:#10263A;'
                     'font:600 14px/1.4 system-ui,sans-serif;padding:8px 14px;text-align:center}')
soup.head.append(head_style)
banner = frag('<div class="tparts-preview-banner">ANTEPRIMA / VORSCHAU – nuove sezioni: „ToM+ live ausprobieren“ e '
              '„Die ToM+-Weboberfläche live ausprobieren“</div>')
soup.body.insert(0, banner)
listener = soup.new_tag('script')
listener.string = ("window.addEventListener('message',function(e){var d=e.data;if(!d||!d.tomplusDemo)return;"
                   "document.querySelectorAll('iframe.tparts-tomplus-demo-frame').forEach(function(f){"
                   "if(f.contentWindow===e.source)f.style.height=Math.max(300,Math.min(4000,Math.ceil(d.height)))+'px';});});")
soup.body.append(listener)

if os.path.exists(OUT):
    shutil.rmtree(OUT)
os.makedirs(OUT)
shutil.copytree(os.path.join(ROOT, 'plugin', 'tparts-tomplus-demo', 'demos'), os.path.join(OUT, 'demos'))
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(str(soup))
print('preview', OUT)
