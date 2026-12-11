# Genera los iconos PWA de assets/ (v1.85) con el mismo diseño que el
# favicon de index.html: fondo oscuro, retícula oliva, punto rojo.
# Supersampleado x4 y reducido con Lanczos para bordes suaves.
# Uso: python3 tools_icons.py
from PIL import Image, ImageDraw

BG = (10, 14, 18, 255)        # #0a0e12
OLIVE = (184, 201, 160, 255)  # #b8c9a0
RED = (255, 80, 48, 255)      # #ff5030
SS = 4                        # supersample


def make(size, maskable=False):
    n = size * SS
    img = Image.new("RGBA", (n, n), BG if maskable else (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    u = n / 512.0
    k = 0.62 if maskable else 1.0   # zona segura del maskable

    def P(v):  # coordenada en espacio 512 → px, escalada alrededor del centro
        return (256 + (v - 256) * k) * u

    if not maskable:
        d.rounded_rectangle([0, 0, n - 1, n - 1], radius=96 * u, fill=BG)
    # retícula: anillo (trazo centrado en r=136)
    w = max(2, int(32 * k * u))
    r_out = (136 + 16) * k * u
    d.ellipse([256 * u - r_out, 256 * u - r_out, 256 * u + r_out, 256 * u + r_out],
              outline=OLIVE, width=w)
    # ticks N/S/E/O (barras de 32 de grosor centradas en cada eje)
    t = max(2, int(32 * k * u))
    c = 256 * u
    for y0, y1 in ((48, 144), (368, 464)):          # N y S (verticales)
        d.rectangle([c - t / 2, P(y0), c + t / 2, P(y1)], fill=OLIVE)
    for x0, x1 in ((48, 144), (368, 464)):          # O y E (horizontales)
        d.rectangle([P(x0), c - t / 2, P(x1), c + t / 2], fill=OLIVE)
    # punto rojo central
    rd = 32 * k * u
    d.ellipse([256 * u - rd, 256 * u - rd, 256 * u + rd, 256 * u + rd], fill=RED)
    return img.resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
    make(192).save("assets/icon-192.png")
    make(512).save("assets/icon-512.png")
    make(512, maskable=True).save("assets/icon-maskable-512.png")
    print("iconos PWA generados: 192, 512, 512-maskable")