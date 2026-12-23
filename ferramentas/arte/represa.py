# A Grande Represa, o lugar do nível avançado: a barragem inteira vista de frente e uma ilha para cada estação.
from cenario import *


def roda(r=1.0, l=.5):
    for s in (-1, 1): anel(0, s * l / 2, 0, r, .06, ('madeira', 'madeira2'), (math.radians(90), 0, 0)); anel(0, s * l / 2, 0, r * .7, .035, ('madeira', 'madeira2'), (math.radians(90), 0, 0))
    for k in range(12):
        a = k * math.pi / 6; cx(r * math.cos(a), 0, r * math.sin(a) - .02, .34 * r, l * 1.15, .05, ('madeira', 'madeira'), .01, (0, -a, 0))
        if k % 2 == 0: [tubo([(0, s * l / 2, 0), (r * math.cos(a), s * l / 2, r * math.sin(a))], .04, ('madeira', 'madeira2'), suave=False) for s in (-1, 1)]
    cil(0, l, 0, .12, l * 2, ('esmalte', 'gold'), rot=(math.radians(90), 0, 0))


def torre(alto=2.3):
    cx(0, 0, 0, 1.45, 1.4, .3, ('pedra', 'pedra')); cx(0, 0, .3, 1.15, 1.1, alto, ('madeira', 'madeira', 'madeira2'), .03)
    for k in range(1, 9): cx(0, 0, .3 + alto * k / 9, 1.18, 1.13, .02, ('madeira', 'madeira3'), 0)
    for sx in (-1, 1):
        for sy in (-1, 1): cx(sx * .58, sy * .55, .3, .13, .13, alto + .85, ('madeira', 'madeira2'), .02)
    cx(0, 0, alto + .3, 1.35, 1.3, .1, ('madeira', 'madeira2'), .02)
    cil(0, 0, alto + .62, .3, .34, ('esmalte', 'gold'), .14); esf(0, 0, alto + .6, .09, ('esmalte', 'ferro'))  # o sino
    cil(0, 0, alto + 1.7, 1.12, 1.1, ('fosco', 'telha'), .05, 4, .02, (0, 0, math.radians(45))); esf(0, 0, alto + 2.35, .1, ('esmalte', 'gold'))
    zz = alto - .35; cil(0, -.55, zz, .46, .1, 'creme', rot=(math.radians(90), 0, 0)); anel(0, -.62, zz, .46, .06, ('esmalte', 'gold'), (math.radians(90), 0, 0))
    tubo([(0, -.68, zz), (0, -.68, zz + .3)], .03, 'floresta', suave=False); tubo([(0, -.68, zz), (.2, -.68, zz - .1)], .035, 'telha', suave=False)
    for k in range(12): a = k * math.pi / 6; esf(.35 * math.cos(a), -.65, zz + .35 * math.sin(a), .025, 'floresta', sub=2)
    cx(0, -.56, .3, .4, .06, .75, ('madeira', 'madeira3'), .02)


def comporta(x, y, z, aberta=.6, w=.95):
    """dois postes, a porta de tábuas erguida e a roda de girar"""
    for s in (-1, 1): cx(x + s * w * .62, y, z, .16, .2, 2.0, ('madeira', 'madeira2'), .02)
    cx(x, y, z + 1.95, w * 1.6, .24, .16, ('madeira', 'madeira3'), .02); cx(x, y, z + aberta, w * 1.06, .1, .8, ('madeira', 'madeira'), .02)
    for k in (.2, .55): cx(x, y - .06, z + aberta + k, w * 1.06, .04, .06, ('esmalte', 'ferro'), .01)
    cil(x, y, z + aberta + 1.1, .035, 1.95 - aberta - .8, ('esmalte', 'ferro')); anel(x, y - .2, z + 2.03, .24, .04, ('esmalte', 'telha'), (math.radians(90), 0, 0))
    for k in range(3): a = k * math.pi / 3; tubo([(x - .23 * math.cos(a), y - .2, z + 2.03 - .23 * math.sin(a)), (x + .23 * math.cos(a), y - .2, z + 2.03 + .23 * math.sin(a))], .02, ('esmalte', 'telha'), suave=False)


def barcaca(x, y, z=0, gira=0, cargas=('creme', 'azul', 'telha', 'gold')):
    def f():
        for k in range(5): tora((-1.25, .52 - .26 * k, .1), (1.25, .52 - .26 * k, .1), .14, ('madeira2', '#B07A47')[k % 2])
        for s in (-1, 1): cx(0, s * .64, .22, 2.4, .07, .16, ('madeira', 'madeira3'), .01)
        for k, c in enumerate(cargas): cx(-.85 + .56 * k, .12 * (-1) ** k, .24, .46, .5, .42, ('madeira', 'madeira'), .03); cx(-.85 + .56 * k, .12 * (-1) ** k - .26, .33, .3, .03, .22, ('esmalte', c), .02)
    grupo(f, x=x, y=y, z=z, gira=gira)


def caixote(x, y, z, c, t=.46, g=0):
    cx(x, y, z, t, t, t * .9, ('madeira', 'miolo'), .02, (0, 0, g)); cx(x - math.sin(-g) * t * .51, y - math.cos(g) * t * .51, z + t * .22, t * .55, .03, t * .45, ('esmalte', c), .01, (0, 0, g))


def e12():  # Casa das Comportas: as cargas que entram
    base(12, [(x, -.9, 1.0) for x in np.arange(-3, 3.1, .5)] + [(-1.9, 1.0, .9)]); poca(0, -1.0, 3.1, .85)
    for l, z in ((0, .2), (1, .52), (2, .84)):
        for k in range(4): x = -2.55 + 1.7 * k + .4 * (l % 2) - .2; (abs(x - 1.1) > .9 or l == 0) and tora((x - .85, .25, z), (x + .85, .25, z), .19, random.choice(['madeira', 'madeira2']))
    comporta(1.2, .1, .1, .9, 1.25); queda([(1.2, .5, .62), (1.2, .1, .6), (1.2, -.25, .42), (1.2, -.5, .06)], .5)
    for _ in range(26): esf(1.2 + random.gauss(0, .35), -.55 + random.gauss(0, .1), .08, random.uniform(.03, .08), 'espuma', sub=2)
    casa(-1.7, 1.15, 0, 1.4, 1.1, .95, ('madeira', 'madeira'), 'floresta2', 12, True); cx(-.35, -.05, 0, .12, .06, 1.5, 'creme', .01)
    for k in range(6): cx(-.35, -.09, .25 + .2 * k, .12, .02, .03, 'telha', 0)
    pinheiro(-3.0, .6, 0, 2.0); pinheiro(2.9, 1.2, 0, 2.3); copa(2.0, 1.9, 0, 1.6); juncos(-2.9, -1.4, 0, 8, .9); juncos(2.9, -1.3, 0, 6, .8); flores(-.8, -2.7, '#E9A33C')


def e13():  # Oficina de Modelos: a bancada e as caixas que se encaixam
    base(13, [(-.9, .5, 1.5), (1.7, -1.1, 1.3)]); casa(-1.0, .7, 0, 2.1, 1.6, 1.15, ('madeira', 'madeira'), 'azul', 10, True)
    for sx in (-1, 1):
        for sy in (-1, 1): cx(1.55 + sx * .95, -1.1 + sy * .38, 0, .11, .11, .7, ('madeira', 'madeira3'), .01)
    cx(1.55, -1.1, .7, 2.2, 1.0, .1, ('madeira', 'madeira'), .02)
    for x, y, z, c in ((.85, -1.1, .8, 'bronze'), (1.55, -1.1, .8, 'silver'), (2.25, -1.1, .8, 'gold')): caixote(x, y, z, c, .42)
    tubo([(1.08, -1.1, 1.0), (1.33, -1.1, 1.0)], .03, ('esmalte', 'telha'), suave=False); tubo([(1.78, -1.1, 1.0), (2.03, -1.1, 1.0)], .03, ('esmalte', 'telha'), suave=False)
    for x, y, z, c, g in ((-2.7, -.9, 0, 'azul', .2), (-2.2, -1.2, 0, 'telha', -.1), (-2.45, -1.0, .43, 'musgo3', .3), (.3, -2.0, 0, 'creme', .15)): caixote(x, y, z, c, .48, g)
    tora((2.4, .5, .15), (3.4, .1, .15), .15); tora((2.3, .8, .15), (3.3, .45, .15), .15); tora((2.35, .65, .4), (3.35, .28, .4), .15)
    pinheiro(-2.9, 1.2, 0, 2.1); pinheiro(1.6, 1.8, 0, 2.4); copa(2.6, 1.6, 0, 1.6); flores(-.6, -2.6, '#F0D24E'); flores(2.6, -2.2, '#E8E2F0')


def e14():  # Torre do Sino: a orquestração
    base(14, [(0, .5, 1.3)]); grupo(torre, x=0, y=.6, z=0, esc=.8)
    pos = [(-2.6, -.7), (-.9, -1.9), (1.2, -1.8), (2.7, -.6)]
    for k, ((x, y), c) in enumerate(zip(pos, ('bronze', 'silver', 'musgo3', 'gold'))): cil(x, y, 0, .5, .14, ('pedra', 'pedra')); cx(x, y + .05, .14, .12, .12, .9, ('madeira', 'madeira2'), .01); cx(x, y, .85, .7, .08, .46, ('esmalte', c), .04); esf(x, y - .08, 1.08, .11, ('luz', 'luz'), sub=3)
    for a, b in zip(pos[:-1], pos[1:]):
        for t in (.3, .43, .57, .7): pedra(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - .1, 0, .12, 'creme')
    tubo([(0, .5, 2.35), (1.4, -.1, 1.7), (2.7, -.5, 1.35)], .018, '#E2CB9A'); tubo([(0, .5, 2.35), (-1.4, -.1, 1.7), (-2.6, -.6, 1.35)], .018, '#E2CB9A')
    pinheiro(-2.4, 1.6, 0, 2.3); pinheiro(2.5, 1.5, 0, 2.0); copa(1.5, 2.2, 0, 1.5); flores(.1, -2.9, '#E86A5A')


def e15():  # Corredeiras: a água que não para, em degraus, e a roda que mede
    base(15, [(-1.2 + .8 * k, 1.3 - .75 * k, 1.05) for k in range(5)])
    for k, z in enumerate((1.5, .95, .4)): x, y = -1.3 + 1.0 * k, 1.15 - .8 * k; esf(x - .1, y + .1, z / 2 - .25, 1, ('pedra', 'pedra'), (1.25, .75, z * .55 + .25), irr=.35, freq=1.8); esf(x, y, z, 1, ('resina', 'agua', 'agua2'), (.95, .5, .07), irr=.08)
    poca(1.9, -1.55, 1.35, .75)
    for k, (z0, z1) in enumerate(((1.52, .98), (.97, .42), (.42, .05))): x, y = -1.3 + 1.0 * k, 1.15 - .8 * k; queda([(x + .3, y - .1, z0), (x + .62, y - .38, z0 - .04), (x + .8, y - .55, (z0 + z1) / 2), (x + .9, y - .66, z1)], .36); [esf(x + .9 + random.gauss(0, .22), y - .68 + random.gauss(0, .08), z1 + .06, random.uniform(.03, .08), 'espuma', sub=2) for _ in range(22)]
    grupo(roda, .8, .4, x=1.75, y=-.35, z=.95, gira=-30)
    for s in (-1, 1): tubo([(1.75 + s * .35, -.65, 0), (1.77, -.6, .95)], .06, ('madeira', 'madeira3'), suave=False)
    for x, y, g in ((-2.5, -.6, .2), (-1.9, -1.2, -.2)): tanque(x, y, 0, .3, .45, 'agua')
    placa(-.9, -1.9, h=.95, w=.8); [cx(-1.12 + .22 * k, -1.95, .95, .12, .03, .1 + .08 * k, ('esmalte', 'azul'), .01) for k in range(3)]
    for x, y, r in ((-2.5, 1.0, .5), (-.2, 1.9, .55), (.9, .9, .4), (3.0, -.8, .35)): pedra(x, y, 0, r)
    pinheiro(-3.0, .4, 0, 2.0); pinheiro(1.6, 1.7, 0, 2.4); copa(2.8, .8, 0, 1.6); juncos(3.0, -1.7, 0, 7, .8); flores(-2.2, -2.0, '#E8E2F0', 6)


def e16():  # Cais das Barcaças: formatos, partições e custo
    base(16, [(x, -1.4, 1.2) for x in np.arange(-3, 3.1, .5)] + [(-1.6, .9, 1.2)]); poca(.2, -1.5, 3.2, 1.05)
    casa(-1.7, 1.0, 0, 1.7, 1.2, 1.0, 'creme', 'telha', 6, False)
    for k in range(13): cx(-2.4 + .4 * k, -.35, .28, .36, .75, .06, ('madeira', 'madeira'), .01)
    for x in np.arange(-2.4, 2.6, 1.2): cil(x, -.68, -.05, .07, .5, ('madeira', 'madeira3')); cil(x, -.05, -.05, .07, .34, ('madeira', 'madeira3'))
    barcaca(-1.2, -1.45, .05, 4); barcaca(1.6, -1.75, .05, -5, ('gold', 'gold', 'gold'))
    for x, z, c in ((.4, .34, 'azul'), (.9, .34, 'azul'), (.65, .78, 'azul'), (1.6, .34, 'gold'), (2.1, .34, 'gold')): caixote(x, -.32, z, c, .44)
    cx(2.5, .75, 0, .2, .2, 2.1, ('madeira', 'madeira2'), .02); tubo([(2.5, .75, 2.05), (1.3, -.6, 2.45)], .08, ('madeira', 'madeira2'), suave=False); tubo([(1.3, -.6, 2.42), (1.3, -.6, 1.55)], .015, '#E2CB9A', suave=False); caixote(1.3, -.6, 1.15, 'telha', .4, .3)
    pinheiro(.2, 1.9, 0, 2.3); pinheiro(1.1, 2.1, 0, 1.8); copa(3.0, 1.5, 0, 1.4); juncos(-3.2, -1.3, 0, 7, .8); flores(.6, .8, '#F0D24E')


def panorama():
    """a barragem de ponta a ponta: o lago cheio atrás, as estações em cima e o rio seguindo na frente"""
    W = 17; H = 2.1
    malha([(-W, -12, 0), (W, -12, 0), (W, .6, 0), (-W, .6, 0)], [(0, 1, 2, 3)], ('resina', 'agua', 'agua2'))
    malha([(-W, .3, H - .25), (W, .3, H - .25), (W, 9, H - .25), (-W, 9, H - .25)], [(0, 1, 2, 3)], ('resina', 'agua', 'agua2'))
    for _ in range(170): x = random.uniform(-W, W); y = -random.uniform(1.6, 10.5); l = random.uniform(.2, .8); tubo([(x, y, .02), (x + l / 2, y + .04, .025), (x + l, y, .02)], [.006, .022, .006], 'espuma', n=5)
    for _ in range(70): x = random.uniform(-W, W); y = random.uniform(1.6, 6.4); l = random.uniform(.2, .7); tubo([(x, y, H - .23), (x + l / 2, y + .04, H - .225), (x + l, y, H - .23)], [.006, .02, .006], 'espuma', n=5)
    # a mata do outro lado do lago
    Q = [(random.uniform(-W, W), random.uniform(7, 9.4), H - .1) for _ in range(22000)]; malha([(-W, 6.9, H - .16), (W, 6.9, H - .16), (W, 9.6, H - .1), (-W, 9.6, H - .1)], [(0, 1, 2, 3)], ('terra', '#7FA35E', '#55753F')); tufos(Q, ('musgo', 'musgo3', 'mata'), .22, .016)
    for k in range(46): x = -W + .3 + k * .75 + random.uniform(-.2, .2); (pinheiro if random.random() < .7 else copa)(x, random.uniform(7.6, 9), H - .1, random.uniform(1.2, 2.1))
    vaos = (-9.6, 3.6)  # onde a água passa
    livre = lambda x, r=1.15: all(abs(x - v) > r for v in vaos)
    # muro de toras, com galhos; atrás, a parede cheia, para não sobrar fresta ao lado das comportas
    for a, b in ((-W, vaos[0] - 1), (vaos[0] + 1, vaos[1] - 1), (vaos[1] + 1, W)): cx((a + b) / 2, .18, 0, b - a, .2, H, ('madeira', 'madeira3'), .01)
    for l in range(6):
        x = -W - .6 * (l % 2)
        while x < W:
            c = random.uniform(1.5, 2.3)
            if livre(x + c / 2, 1.0 + c / 2) or l < 2: tora((x, -.05 - .04 * l + random.uniform(-.04, .04), .18 + .33 * l), (x + c, -.05 - .04 * l + random.uniform(-.04, .04), .18 + .33 * l), .2, random.choice(['madeira', 'madeira2', '#8F6238']))
            x += c * .98
    for v in vaos:
        for s in (-1, 1): cx(v + s * 1.12, .0, 0, .34, .5, H + .1, ('madeira', 'madeira3'), .03)
    for _ in range(130):
        x = random.uniform(-W, W)
        if livre(x, 1.4): tubo([(x, -.1, random.uniform(.1, 1.2)), (x + random.uniform(-.4, .4), -.42, random.uniform(.5, 1.7))], [.035, .028, .014], ('madeira', random.choice(['madeira2', 'madeira3', 'madeira'])), n=7, suave=False)
    # passarela de tábuas
    x = -W
    while x < W: cx(x, .35, H + .02, .3, 1.5, .07, ('madeira', random.choice(['madeira', 'madeira2', '#B07A47'])), .01); x += .33
    for x in np.arange(-W, W, 1.1): tubo([(x, -.35, H + .05), (x, -.35, H + .62)], .035, ('madeira', 'madeira3'), suave=False)
    tubo([(-W, -.35, H + .6), (0, -.35, H + .62), (W, -.35, H + .6)], .035, ('madeira', 'madeira2'))
    for v in vaos:
        queda([(v, .4, H - .28), (v, .0, H - .34), (v, -.45, H - .75), (v, -.8, .05)], .78)
        for _ in range(80): esf(v + random.gauss(0, .55), -.95 + random.gauss(0, .2), .05, random.uniform(.05, .16), 'espuma', sub=2)
    z = H + .08
    comporta(-9.6, .15, z - .3, .75, 1.5); casa(-12.1, .75, z, 1.7, 1.3, 1.1, ('madeira', 'madeira'), 'floresta2', 8, True)
    casa(-5.6, .8, z, 2.2, 1.5, 1.15, ('madeira', 'madeira'), 'azul', -6, True); [caixote(x, .0, z + h, c, .44, .1) for x, h, c in ((-4.0, 0, 'bronze'), (-3.5, 0, 'silver'), (-3.75, .42, 'gold'))]
    grupo(torre, x=-.6, y=.75, z=z, esc=1.05)
    grupo(roda, 1.15, .6, x=5.3, y=-.55, z=1.35, gira=-4); casa(6.3, .85, z, 1.3, 1.1, .85, 'creme', 'telha', 10, True)
    for k in range(13): cx(8.4 + .4 * k, -1.2, .3, .36, 1.5, .06, ('madeira', 'madeira'), .01)
    for x in np.arange(8.4, 13.4, 1.2): cil(x, -1.9, -.05, .07, .55, ('madeira', 'madeira3'))
    barcaca(9.4, -2.75, .03, 3); barcaca(12.4, -3.0, .03, -4, ('gold', 'azul', 'creme', 'telha')); [caixote(x, -1.2, .36 + h, c, .44) for x, h, c in ((10.6, 0, 'azul'), (11.1, 0, 'azul'), (10.85, .4, 'telha'))]
    casa(10.4, .8, z, 2.0, 1.3, 1.0, ('madeira', 'madeira'), 'telha', -5, False)
    tubo([(13.4, .6, z), (13.4, .6, z + 2.7)], .05, ('madeira', 'madeira2'), suave=False); malha([(13.42, .6, z + 2.65), (13.42, .6, z + 1.95), (14.4, .5, z + 2.3)], [(0, 1, 2)], ('esmalte', 'gold')); malha([(13.42, .61, z + 2.65), (14.4, .51, z + 2.3), (13.42, .61, z + 1.95)], [(0, 1, 2)], ('esmalte', 'gold'))
    for x in (-14.6, -7.6, -2.4, 1.6, 7.9, 12.3, 15.2): cx(x, -.35, H + .62, .16, .16, .24, ('luz', 'luz'), .02); cil(x, -.35, H + .86, .14, .1, ('esmalte', 'ferro'), .02)  # lanternas
    for x in np.arange(-W, W, .5): random.random() < .7 and livre(x, 1.3) and pedra(x + random.gauss(0, .15), -.75 + random.gauss(0, .2), .0, random.uniform(.12, .34), random.choice(['pedra', 'pedra2', '#BDB9A6']))
    for x in (-14.4, -13.2, -7.2, -3.0, 1.0, 7.3, 14.8): juncos(x, -1.15, 0, 9, random.uniform(.8, 1.2))


ESTACOES = {'comportas': (12, e12), 'oficina': (13, e13), 'torre': (14, e14), 'corredeiras': (15, e15), 'cais': (16, e16)}
