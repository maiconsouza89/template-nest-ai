# Gera check_step14.desktop.js e check_step14.mobile.js a partir do modelo e das listas de antes do passo.
import json, pathlib
here = pathlib.Path(__file__).parent
tpl = (here / 'check_step14_fix.tpl.js').read_text()
for page, base, out in [('22:5', 'base-desktop.json', 'check_step14_fix.desktop.js'), ('22:6', 'base-mobile.json', 'check_step14_fix.mobile.js')]:
    rows = json.loads((here.parent / 'avatar-button' / base).read_text())
    (here / out).write_text(tpl.replace('__PAGE__', page).replace('__BASE__', json.dumps(rows, ensure_ascii=False, separators=(',', ':'))))
