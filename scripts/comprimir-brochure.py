# Comprime public/Brochure.pdf sin cambiar texto, páginas ni ruta: las fotos grandes se reducen a 2200 px de ancho y se
# guardan en JPEG calidad 78. Las imágenes con transparencia (máscara) no se tocan: al reducirlas se rompían capas del diseño.
import sys, io, os, zlib, pymupdf
from PIL import Image, ImageChops, ImageStat
SRC, OUT = sys.argv[1], sys.argv[2]
MAXW = 1920
d = pymupdf.open(SRC); done = set(); n = 0
def jpeg(pil, q=78):
    b = io.BytesIO(); pil.save(b, 'JPEG', quality=q, optimize=True, progressive=True); return b.getvalue()
for page in d:
    for im in page.get_images(full=True):
        xref, smask = im[0], im[1]
        if xref in done or smask: continue
        done.add(xref)
        raw = d.extract_image(xref)['image']
        if len(raw) < 150_000: continue
        pil = Image.open(io.BytesIO(raw)).convert('RGB')
        if pil.width > MAXW: pil = pil.resize((MAXW, round(pil.height * MAXW / pil.width)), Image.LANCZOS)
        data = jpeg(pil)
        if len(data) >= len(raw) * 0.9: continue
        d.update_stream(xref, data, compress=False)
        for k, v in (('Filter', '/DCTDecode'), ('Width', str(pil.width)), ('Height', str(pil.height)), ('BitsPerComponent', '8'), ('ColorSpace', '/DeviceRGB'), ('DecodeParms', 'null')):
            d.xref_set_key(xref, k, v)
        n += 1
d.save(OUT, garbage=4, deflate=True, clean=True)
a, b = os.path.getsize(SRC), os.path.getsize(OUT)
print(f'{n} imágenes recomprimidas; {a/1e6:.2f} MB -> {b/1e6:.2f} MB')
o, nw = pymupdf.open(SRC), pymupdf.open(OUT)
same_text = all(o[i].get_text() == nw[i].get_text() for i in range(o.page_count))
worst = max(sum(ImageStat.Stat(ImageChops.difference(*(Image.open(io.BytesIO(x[i].get_pixmap(dpi=60).tobytes('png'))).convert('RGB') for x in (o, nw)))).mean) / 3 for i in range(o.page_count))
print('páginas', o.page_count, nw.page_count, '| texto igual:', same_text, '| diferencia visual media máxima (0-255):', round(worst, 2))
