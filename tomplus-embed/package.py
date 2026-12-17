"""Copies the two demos into the WordPress plugin (with the auto-height script) and zips it.
usage: python3 package.py"""
import os, shutil, subprocess, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
PLUG = os.path.join(ROOT, 'plugin', 'tparts-tomplus-demo')
DEMOS = {'display': os.path.join(ROOT, 'display', 'tom-display-demo.html'),
         'webserver': os.path.join(ROOT, 'webserver', 'tom-webserver-demo.html')}
RESIZE = """<script>
/* Höhe an die WordPress-Seite melden (nur im iframe) */
(function(){if(window.parent===window)return;var last=0;
function send(){var h=Math.ceil(document.documentElement.getBoundingClientRect().height);
if(Math.abs(h-last)>1){last=h;window.parent.postMessage({tomplusDemo:location.pathname,height:h},'*');}}
if('ResizeObserver' in window)new ResizeObserver(send).observe(document.documentElement);
window.addEventListener('load',send);setInterval(send,1000);send();})();
</script>
</body>"""
for name, src in DEMOS.items():
    if not os.path.exists(src):
        print('MISSING', src); sys.exit(1)
    html = open(src, encoding='utf-8').read()
    assert html.count('</body>') == 1
    html = html.replace('<body style="margin:0;padding:12px;background:#fafafa;font-family:sans-serif">', '<body style="margin:0;padding:12px 8px;background:transparent;font-family:sans-serif">')
    html = html.replace('</body>', RESIZE)
    d = os.path.join(PLUG, 'demos', name); os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(html)
out = os.path.join(ROOT, 'consegna', 'tparts-tomplus-demo.zip')
os.makedirs(os.path.dirname(out), exist_ok=True)
if os.path.exists(out): os.remove(out)
subprocess.run(['zip', '-qr', out, 'tparts-tomplus-demo', '-x', '*.DS_Store'], cwd=os.path.dirname(PLUG), check=True)
print('zip', out, os.path.getsize(out) // 1024, 'KB')
