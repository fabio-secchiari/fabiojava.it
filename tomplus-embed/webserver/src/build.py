import re,sys,os
css=open('style.css').read().strip()
js=open('app.js').read().strip()
assert '</script' not in js.lower()
def nob(s): return '\n'.join(l.rstrip() for l in s.split('\n') if l.strip())
block=('<!-- TOM-WEBSERVER-DEMO START -->\n'
 '<div id="tomws-demo"><p style="margin:0;padding:24px;font:15px/1.4 sans-serif;text-align:center">Loading the ToM+ web server demo&hellip;</p></div>\n'
 '<style>\n'+nob(css)+'\n</style>\n'
 '<script>\n'+nob(js)+'\n</script>\n'
 '<!-- TOM-WEBSERVER-DEMO END -->')
harness='''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ToM+ web server &ndash; interactive demo</title>
</head>
<body style="margin:0;padding:12px;background:#fafafa;font-family:sans-serif">
<!-- Test harness only. To embed the demo, copy everything from "TOM-WEBSERVER-DEMO START" to "TOM-WEBSERVER-DEMO END" (inclusive) into a WordPress "Custom HTML" block. -->
'''+block+'''
</body>
</html>
'''
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','tom-webserver-demo.html','w').write(harness)
hostile='''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Hostile host test</title>
<style>
*{font-family:serif;margin:10px;box-sizing:content-box;line-height:2.2;letter-spacing:1px}
html{font-size:22px}
body{font-family:"Comic Sans MS",cursive;color:#335;background:#fdf6e3;max-width:760px;margin:0 auto}
div{padding:5px;border:1px dashed #c0c}
p{margin:2em 0;text-indent:2em;color:purple}
button{background:red;color:yellow;border:4px solid blue;border-radius:0;padding:12px 30px;text-transform:uppercase;font-size:20px;width:100%}
input,select,textarea{width:100%;padding:10px;border:3px solid green;font-size:20px;display:block}
input[type=checkbox]{appearance:none;-webkit-appearance:none;width:30px;height:30px;background:pink}
table{width:100%;border:5px double orange;font-size:12px}
td,th{padding:20px;background:#eef;text-align:left;border:2px solid #000}
th{color:white;background:navy}
hr{border:6px solid lime;height:20px}
label{display:block;font-weight:bold}
span{color:teal}
img{max-width:50%}
.entry-content table td{color:#900}
</style></head>
<body><h1>WordPress-like page with aggressive theme CSS</h1><p>Some text before the demo.</p>
<div class="entry-content">
'''+block+'''
</div><p>Some text after the demo.</p></body></html>
'''
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','test-host.html','w').write(hostile)
print(len(harness))
