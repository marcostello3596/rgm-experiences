"""Genera las páginas estáticas a partir de content.html (home + partes compartidas):
   index.html                      → home
   propiedades/index.html          → listado      (base ../)
   propiedades/<slug>/index.html   → cada depto   (base ../../)
   experiencias/…                  → listado y fichas de experiencias
   beneficios/index.html           → beneficios para huéspedes (base ../)
   pase/index.html                 → Pase RGM: valida el pase de un huésped (base ../)
   propiedades.html                → redirección a propiedades/ (links viejos)
Uso: python3 build.py"""
import re, os
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.environ.get('RGM_SRC', HERE)      # carpeta de content.html / *-main.html
OUT = os.environ.get('RGM_OUT', os.path.dirname(HERE) if os.path.basename(HERE) == 'src' else HERE)  # raíz del sitio
rd = lambda n: open(os.path.join(SRC, n), encoding='utf-8').read()
c = rd('content.html')
HEAD_END = c.index('<div class="rgm-page"')
head = c[:HEAD_END]
def section(a_m, b_m):
    a = c.index(a_m); b = c.index(b_m, a); return c[a:b]
nav = section('  <!-- ============ NAV ============ -->', '  <main id="top">')
contact_faq = section('    <!-- ============ CONTACTO ============ -->', '  </main>')
faq_only = section('    <!-- ============ FAQ ============ -->', '  </main>')
tail = c[c.index('  </main>'):]
def home_links(s):
    return re.sub(r'href="#(experiencias|faq|top|contacto)"', r'href="./#\1"', s)
subnav = home_links(nav).replace('href="./#top" class="logo"', 'href="./" class="logo"')
subtail = home_links(tail).replace('href="./#top" class="footer__mark"', 'href="./" class="footer__mark"')
ICON = ('<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Crect width=%2232%22 height=%2232%22 rx=%226%22 fill=%22%233d1a22%22/%3E%3Cpath d=%22M4 22 L12 12 L16 16 L21 9 L28 22%22 fill=%22none%22 stroke=%22%23d9b98a%22 stroke-width=%222%22/%3E%3C/svg%3E">\n')
import time, hashlib
CACHE_V = hashlib.md5(b''.join(open(os.path.join(OUT, f), 'rb').read() for f in ['css/styles.css', 'css/v2.css', 'js/main.js', 'js/i18n.js', 'js/data.js', 'js/map-data.js', 'js/detail.js', 'js/exp-detail.js'])).hexdigest()[:8]
def bust(t):
    # ?v=… en css/js propios para que el navegador no use versiones viejas en caché
    return re.sub(r'((?:href|src)="(?:css|js)/[^"?]+\.(?:css|js))"', r'\1?v=%s"' % CACHE_V, t)
def full(frag, base=''):
    frag = bust(frag)
    i = frag.index('<div class="rgm-page"')
    b = '<base href="%s">\n' % base if base else ''
    return ('<!DOCTYPE html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
            + b + ICON + frag[:i] + '</head>\n<body>\n' + frag[i:] + '</body>\n</html>\n')
def write(rel, txt):
    p = os.path.join(OUT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(txt)

# Home
# la home no lleva el formulario de contacto (las consultas van por el panel "Reservar")
home_body = c[HEAD_END:].replace(contact_faq, faq_only)
home = head.replace('<title>RGM Experiences</title>', '<title>Alquiler temporario en Mendoza y experiencias | RGM Experiences</title>') + re.sub(r'<div class="rgm-page"[^>]*>', '<div class="rgm-page" data-page="home">', home_body, count=1)
write('index.html', full(home))

# Listado
phead = head.replace('<title>RGM Experiences</title>', '<title>Departamentos · RGM Experiences</title>')
props = phead + '<div class="rgm-page" data-page="props">\n\n' + subnav + rd('props-main.html') + '\n' + contact_faq + subtail
write('propiedades/index.html', full(props, '../'))

# Fichas de departamentos
data = open(os.path.join(OUT, 'js', 'data.js'), encoding='utf-8').read()
apts = re.findall(r"slug: '([^']+)', name: '([^']+)', zone: '([^']+)'(?:, kind: '(house|cityhouse)')?", data)
import shutil
for d in os.listdir(os.path.join(OUT, 'propiedades')):
    if os.path.isdir(os.path.join(OUT, 'propiedades', d)) and d not in [x[0] for x in apts]:
        shutil.rmtree(os.path.join(OUT, 'propiedades', d))   # fichas de deptos que ya no existen
for slug, name, zone, house in apts:
    h = head.replace('<title>RGM Experiences</title>', '<title>%s%s en %s · RGM Experiences</title>' % ({'house': 'Casa ', 'cityhouse': ''}.get(house, 'Apartamento '), name, zone))
    page = h + '<div class="rgm-page" data-page="apt" data-slug="%s">\n\n' % slug + subnav + rd('apt-main.html') + '\n' + faq_only + subtail
    write('propiedades/%s/index.html' % slug, full(page, '../../'))

# Listado de experiencias
xhead = head.replace('<title>RGM Experiences</title>', '<title>Experiencias en Mendoza · RGM Experiences</title>')
xlist = xhead + '<div class="rgm-page" data-page="exps">\n\n' + subnav + rd('exps-main.html') + '\n' + contact_faq + subtail
write('experiencias/index.html', full(xlist, '../'))

# Fichas de experiencias
exps = re.findall(r"slug: '([^']+)',[^\n]*img: '[^']+',\n\s+name: \{ es: '([^']+)'", data)
for d in os.listdir(os.path.join(OUT, 'experiencias')):
    if os.path.isdir(os.path.join(OUT, 'experiencias', d)) and d not in [x[0] for x in exps]:
        shutil.rmtree(os.path.join(OUT, 'experiencias', d))   # fichas de experiencias que ya no existen
for slug, name in exps:
    h = head.replace('<title>RGM Experiences</title>', '<title>%s · Experiencias en Mendoza · RGM Experiences</title>' % name)
    page = h + '<div class="rgm-page" data-page="exp" data-slug="%s">\n\n' % slug + subnav + rd('exp-main.html') + '\n' + faq_only + subtail
    write('experiencias/%s/index.html' % slug, full(page, '../../'))

# Beneficios para huéspedes (convenios cargados en el PMS → /api/public/beneficios)
bhead = head.replace('<title>RGM Experiences</title>', '<title>Beneficios para huéspedes · RGM Experiences</title>')
benefits = bhead + '<div class="rgm-page" data-page="benefits">\n\n' + subnav + rd('benefits-main.html') + '\n' + subtail
write('beneficios/index.html', full(benefits, '../'))

# Pase RGM (/pase/?r=<reserva>&c=<código>): no se indexa y no manda el link (con el código) como referer.
# El QR lo dibuja qrcode-generator (MIT) desde jsDelivr, con control de integridad.
QR_JS = ('<script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js" '
         'integrity="sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k" crossorigin="anonymous"></script>\n')
shead = head.replace('<title>RGM Experiences</title>', '<title>Pase RGM · RGM Experiences</title>\n<meta name="robots" content="noindex, nofollow">\n<meta name="referrer" content="no-referrer">')
spage = shead + '<div class="rgm-page" data-page="pass">\n\n' + subnav + rd('pass-main.html') + '\n' + subtail.replace('<script src="js/i18n.js"></script>', QR_JS + '<script src="js/i18n.js"></script>')
assert QR_JS in spage
write('pase/index.html', full(spage, '../'))

# Redirección de la URL vieja
write('propiedades.html', '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>RGM Experiences</title>'
      '<script>location.replace("propiedades/" + location.search);</script>'
      '<meta http-equiv="refresh" content="0; url=propiedades/"></head><body></body></html>\n')
print('ok:', 'index, propiedades/,', ', '.join(x[0] for x in apts), '| experiencias:', ', '.join(s for s, _ in exps), '| beneficios/, pase/')
