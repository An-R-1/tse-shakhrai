import pathlib
t=pathlib.Path('template.html').read_text(encoding='utf-8'); e=pathlib.Path('engine.js').read_text(encoding='utf-8')
page=t.replace('/*ENGINE*/',e)
csp='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; form-action \'none\'; base-uri \'none\'">'
pathlib.Path('index.html').write_text(page.replace('<!--CSP-->',csp),encoding='utf-8')
