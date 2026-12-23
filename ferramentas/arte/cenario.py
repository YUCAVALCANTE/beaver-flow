# O diorama do rio (mesma projeção de js/cena.js) e as 11 ilhas do mapa, uma construção por mundo.
from maquete import *

L, S = 10, 300 / (10 / math.sqrt(2))          # lado do diorama em unidades e pixels do SVG por unidade
RIO = [(0, .46), (.2, .62), (.44, .42), (.68, .6), (.86, .5), (1, .5)]  # os mesmos pontos de js/cena.js


def P(u, v, z=0): return Vector((u * L, -v * L, z))


def largura(q, meio): return min((Vector((q[0], q[1])) - m).length for m in meio)


def chao(contorno, z0=0, prof=2.27, camadas=(('terra', '#7FA35E', '#55753F'), ('terra', 'terra'), ('terra', 'madeira2', 'terra'), ('terra', 'terra2')), cortes=(0, .3, .95, 1.55, 1)):
    """bloco de terra cortado como fatia: cada camada tem sua cor; contorno em sentido anti-horário"""
    for k, mt in enumerate(camadas):
        a, b = z0 - cortes[k] * (prof / 2.27), z0 - (prof if k == len(camadas) - 1 else cortes[k + 1] * (prof / 2.27)); n = len(contorno); v = [Vector((x, y, a)) for x, y in contorno] + [Vector((x * (1 - .0 * k), y, b)) for x, y in contorno]
        malha(v, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], mt)


def faixa(meio, w, z, mt, irr=0, alt=0):
    """fita ao longo do rio, com borda irregular"""
    v, f = [], []; m = len(meio)
    for i, q in enumerate(meio):
        t = (meio[min(i + 1, m - 1)] - meio[max(i - 1, 0)]).normalized(); l = Vector((-t.y, t.x)); e = irr * noise.noise(Vector((q.x * 1.7, q.y * 1.7, 3))); d = irr * noise.noise(Vector((q.x * 1.7, q.y * 1.7, 9)))
        v += [Vector((*(q + l * (w + e)), z - alt)), Vector((*(q + l * (w + e) * .7), z)), Vector((*(q - l * (w + d) * .7), z)), Vector((*(q - l * (w + d)), z - alt))]
    for i in range(m - 1): f += [(i * 4 + k, i * 4 + k + 1, (i + 1) * 4 + k + 1, (i + 1) * 4 + k) for k in range(3)]
    return malha(v, f, mt, True)


def espumas(meio, n, w, z):
    for _ in range(n):
        i = random.randrange(4, len(meio) - 10); d = random.uniform(-w, w); c = random.randrange(3, 8); Q = []
        for k in range(0, c, 2): q = meio[i + k]; t = (meio[i + k + 1] - meio[i + k - 1]).normalized(); Q.append(Vector((*(q + Vector((-t.y, t.x)) * (d + .05 * math.sin(k))), z)))
        if len(Q) > 1: tubo(Q, [.008, .022, .008], 'espuma', n=6)


def casa(x, y, z=0, w=1.1, d=1.0, h=.9, parede=('madeira', 'madeira'), telha='telha', gira=0, chamine=False, palafita=0):
    def f():
        if palafita:
            for sx in (-1, 1):
                for sy in (-1, 1): cil(sx * w * .42, sy * d * .42, -.1, .055, palafita + .12, ('madeira', 'madeira3'))
            cx(0, 0, palafita - .06, w * 1.2, d * 1.2, .08, ('madeira', 'madeira2'))
        b = palafita; cx(0, 0, b, w, d, h, parede, .02)
        for k in range(1, 5): cx(0, 0, b + h * k / 5, w + .025, d + .025, .018, ('madeira', 'madeira3'), 0)
        for sx in (-1, 1):
            for sy in (-1, 1): cx(sx * w / 2, sy * d / 2, b, .09, .09, h, ('madeira', 'madeira2'), .015)
        # empena e telhado de telhinhas, fiada por fiada
        malha([(-w / 2, -d / 2, b + h), (w / 2, -d / 2, b + h), (0, -d / 2, b + h + w * .42), (-w / 2, d / 2, b + h), (w / 2, d / 2, b + h), (0, d / 2, b + h + w * .42)], [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], parede)
        an = math.atan2(.42, .5); c = (w / 2 + .16) / math.cos(an); nf = 6; nt = max(5, int(d / .15))
        for s in (-1, 1):
            for i in range(nf):
                t = (i + .5) / nf * c; px, pz = s * (w / 2 + .16 - t * math.cos(an)), b + h - .16 * math.tan(an) + t * math.sin(an) + .045 + .012 * (i % 2)
                for j in range(nt):
                    o = cx(px, (j - (nt - 1) / 2) * (d + .28) / nt, pz, c / nf * 1.32, (d + .28) / nt * .93, .045, ('fosco', telha if random.random() > .25 else 'madeira3' if telha == 'madeira2' else telha), .012, (0, s * (an + .06), 0)); o.location.z += random.uniform(-.008, .008)
        tubo([(0, -d / 2 - .15, b + h + w * .42 + .06), (0, d / 2 + .15, b + h + w * .42 + .06)], .055, ('madeira', 'madeira2'))
        cx(-w * .16, -d / 2 - .01, b, .26, .04, h * .62, ('madeira', 'madeira3'), .01); esf(-w * .08, -d / 2 - .045, b + h * .32, .02, ('esmalte', 'gold'), sub=2)
        for px, py, r in ((w * .24, -d / 2 - .01, 0), (w / 2 + .01, 0, 90), (-w / 2 - .01, 0, 90)): cx(px, py, b + h * .38, .26, .04, .28, 'creme', .01, (0, 0, math.radians(r))); cx(px, py, b + h * .38 + .035, .2, .06, .21, ('luz', 'luz'), .005, (0, 0, math.radians(r)))
        if chamine: cx(w * .26, d * .2, b + h + .1, .18, .18, .55, 'telha', .02)
    grupo(f, x=x, y=y, z=z, gira=gira)


def tanque(x, y, z, r, h, liq, aro='madeira3', madeira=('madeira', 'madeira')):
    """tonel de aduelas com cinta de ferro e o líquido à vista"""
    n = 18
    for k in range(n): a = 2 * math.pi * k / n; cx(x + r * math.cos(a), y + r * math.sin(a), z, .06, 2 * math.pi * r / n * .95, h * random.uniform(.985, 1.01), madeira, .015, (0, 0, a))
    for t in (.16, .78): anel(x, y, z + h * t, r + .035, .026, ('esmalte', 'ferro'))
    cil(x, y, z + .05, r * .97, h * .86, ('resina', liq, liq))


def seixos(pts, r=.12):
    for x, y in pts: pedra(x, y, 0, r * random.uniform(.6, 1.3), random.choice(['pedra', 'pedra2', '#BDB9A6']))


def diorama():
    meio = [Vector((p.x, p.y)) for p in curva([Vector((*P(u, v).xy, 0)) for u, v in RIO], 26)]; w = .5
    q = [P(0, 1), P(1, 1), P(1, 0), P(0, 0)]; chao([(a.x, a.y) for a in q])
    faixa(meio, w + .3, .035, ('terra', 'areia', '#B9975F'), .16, .04); faixa(meio, w + .02, .05, ('resina', 'agua', 'agua2'), .06, .01); espumas(meio, 46, w * .7, .062)
    # musgo em todo o topo, menos no rio e onde há construção
    livres = [(P(.315, .215), .75), (P(.555, .715), .75), (P(.795, .235), .75), (P(.87, .7), .62), (P(.9, .87), .62)]; Q = []
    while len(Q) < 52000:
        x, y = random.uniform(0, L), -random.uniform(0, L); d = largura((x, y), meio[::4])
        if d < w + .16 + .16 * noise.noise(Vector((x * 1.5, y * 1.5, 0))): continue
        Q.append((x, y, .0))
    c1 = [p for p in Q if noise.noise(Vector((p[0] * .45, p[1] * .45, 7))) > .05]; c2 = [p for p in Q if noise.noise(Vector((p[0] * .45, p[1] * .45, 7))) <= .05]
    tufos(c1, ('musgo', 'musgo2', 'musgo2'), .15); tufos(c2, ('musgo3', 'musgo', 'mata'), .17)
    for u, v in ((.14, .74), (.33, .88), (.62, .3), (.93, .33), (.46, .1), (.72, .87)):
        g = P(u, v); tufos([(g.x + random.gauss(0, .16), g.y + random.gauss(0, .16), 0) for _ in range(120)], ('musgo2', 'palha', 'musgo'), .42, .014)
    for u, v, c in ((.11, .8, '#E9A33C'), (.36, .93, '#E8E2F0'), (.66, .34, '#E86A5A'), (.42, .16, '#F0D24E'), (.96, .28, '#E8E2F0'), (.2, .28, '#E9A33C')):
        for _ in range(9): g = P(u, v) + Vector((random.gauss(0, .3), random.gauss(0, .3), 0)); tubo([g, g + Vector((0, 0, .2))], .008, 'musgo3', n=4, suave=False); esf(g.x, g.y, .22, .035, c, sub=2)
    # queda-d'água na borda direita, descendo a face
    a, b = P(1, .45), P(1, .55); v, f = [], []; nk = 14
    for i in range(nk + 1):
        t = i / nk; z = .05 - 2.3 * t; x = L + .06 + .16 * math.sin(min(1, t * 3) * math.pi / 2)
        for j in range(9): y = a.y + (b.y - a.y) * j / 8; v.append((x + .035 * math.sin(j * 2.1 + i * .5), y, z))
    for i in range(nk): f += [(i * 9 + j, i * 9 + j + 1, (i + 1) * 9 + j + 1, (i + 1) * 9 + j) for j in range(8)]
    malha(v, f, ('resina', 'agua', 'agua2'), True)
    for j in range(9): y = a.y + (b.y - a.y) * (j + .5) / 9; t0 = random.uniform(0, .5); tubo([(L + .26, y, -.1 - t0), (L + .28, y, -.9 - t0), (L + .28, y, -1.6 - t0 * .8)], [.012, .03, .012], 'espuma', n=6)
    for _ in range(60): esf(L + random.uniform(.05, .6), (a.y + b.y) / 2 + random.gauss(0, .38), -2.22 + abs(random.gauss(0, .08)), random.uniform(.05, .15), 'espuma', sub=2)
    # barragem na nascente
    for k, (u, r) in enumerate(((.05, .13), (.075, .14), (.1, .12), (.062, .12), (.088, .12))): z = .1 if k < 3 else .3; tora(P(u, .35 + .01 * k, z), P(u + .01, .6 - .01 * k, z), r, random.choice(['madeira2', 'madeira']))
    tora(P(.074, .37, .48), P(.078, .585, .5), .11)
    for _ in range(26): g = P(random.uniform(.05, .1), random.uniform(.36, .59), .3); h = random.uniform(.3, .6); tubo([g, g + Vector((random.uniform(-.3, .3), random.uniform(-.3, .3), h))], [.03, .022, .012], ('madeira', random.choice(['madeira2', 'madeira3'])), n=7, suave=False)
    # estações: Bronze, Silver e Gold, cada uma com o seu tonel
    for u, v, liq in ((.315, .215, 'bronze'), (.555, .715, 'silver'), (.795, .235, 'gold')):
        c = P(u, v); tufa = 0; casa(c.x, c.y, .02, 1.15, 1.1, .8, ('madeira', 'madeira', 'madeira2'), 'floresta2', 38, True); t = P(u + .1, v + .055); cil(t.x, t.y, 0, .4, .1, ('madeira', 'madeira2')); tanque(t.x, t.y, .1, .3, .72, liq); tubo([(c.x + .3, c.y - .1, .7), ((c.x + t.x) / 2, (c.y + t.y) / 2, 1.0), (t.x, t.y, .82)], .045, ('esmalte', 'ferro'))
        q = min(meio, key=lambda m: (m - t.xy).length); d = (q - t.xy).normalized(); tubo([(t.x, t.y, .22), (*(t.xy + d * .42), .24), (*(t.xy + d * .52), .06)], .05, ('esmalte', 'ferro'))
    for u, v, tl, g in ((.86, .67, 'telha', 30), (.9, .85, 'telha', 62), (.74, .93, 'azul', 40)): c = P(u, v); casa(c.x, c.y, .02, .82, .85, .6, 'creme', tl, g, True)
    # ponte de tábuas
    m = meio[int(len(meio) * .62)]; t = (meio[int(len(meio) * .62) + 2] - m).normalized(); an = math.atan2(t.y, t.x)
    for k in range(15): s = (k - 7) / 7; l = Vector((-t.y, t.x)) * s * .98; cx(m.x + l.x, m.y + l.y, .16 + .2 * (1 - s * s), .62, .12, .045, ('madeira', 'madeira'), .01, (0, 0, an))
    for sd in (-1, 1):
        Q = [Vector((m.x, m.y, .5 + .2 * (1 - s * s))) + Vector((-t.y, t.x, 0)) * s * .98 + Vector((t.x, t.y, 0)) * sd * .29 for s in (-1, -.5, 0, .5, 1)]; tubo(Q, .02, ('madeira', 'madeira2'))
        for o in Q: tubo([o, o - Vector((0, 0, .36))], .025, ('madeira', 'madeira2'), suave=False)
    for u, v, a in ((.05, .1, 2.5), (.11, .05, 1.9), (.04, .22, 1.8), (.17, .1, 1.5), (.4, .03, 1.9), (.5, .05, 1.4), (.94, .06, 2.1), (.88, .03, 1.5), (.05, .92, 2.0), (.12, .96, 1.4), (.07, .8, 1.3)): c = P(u, v); pinheiro(c.x, c.y, 0, a)
    for u, v, a in ((.66, .08, 1.6), (.42, .72, 1.5), (.97, .4, 1.1), (.25, .92, 1.5), (.6, .92, 1.3), (.03, .66, 1.1)): c = P(u, v); copa(c.x, c.y, 0, a)
    for u, v in ((.17, .5), (.3, .66), (.39, .36), (.62, .67), (.52, .4), (.9, .42), (.8, .62)): c = P(u, v); juncos(c.x, c.y, .03, 8, .75)
    for k in range(46): i = random.randrange(8, len(meio) - 8); t = (meio[i + 1] - meio[i]).normalized(); l = Vector((-t.y, t.x)) * random.choice((-1, 1)) * (w + random.uniform(-.02, .3)); g = meio[i] + l; pedra(g.x, g.y, .02, random.uniform(.05, .17), random.choice(['pedra', 'pedra2', '#BDB9A6']))


# ---------- as ilhas ----------
RI = 4.0


def cont_ilha(n, raio=RI):
    R = random.Random(n * 7); f = [R.uniform(0, 6.3) for _ in range(3)]; return [((raio + .16 * math.sin(3 * a + f[0]) + .1 * math.sin(5 * a + f[1]) + .05 * math.sin(11 * a + f[2])) * math.cos(a), (raio + .16 * math.sin(3 * a + f[0]) + .1 * math.sin(5 * a + f[1])) * math.sin(a)) for a in [2 * math.pi * k / 90 for k in range(90)]]


def base(n, sem=()):
    """a ilha: fatia redonda de terra, musgo e pedras; sem = [(x, y, raio)] onde o musgo não entra"""
    c = cont_ilha(n); chao(c, 0, 1.15, (('terra', '#7FA35E', '#55753F'), ('terra', 'terra'), ('terra', 'terra2')), (0, .28, 1.2, 0)); Q = []
    while len(Q) < 21000:
        a, r = random.uniform(0, 2 * math.pi), math.sqrt(random.random()) * .995; g = a / (2 * math.pi) * 90; k, t = int(g) % 90, g % 1; x, y = (c[k][0] * (1 - t) + c[(k + 1) % 90][0] * t) * r, (c[k][1] * (1 - t) + c[(k + 1) % 90][1] * t) * r
        if any((x - sx) ** 2 + (y - sy) ** 2 < (sr * (1 + .12 * noise.noise(Vector((x * 2, y * 2, 0))))) ** 2 for sx, sy, sr in sem): continue
        Q.append((x, y, 0))
    a = [p for p in Q if noise.noise(Vector((p[0] * .6, p[1] * .6, n))) > 0]; tufos(a, ('musgo', 'musgo2', 'musgo2'), .15, .013); tufos([p for p in Q if noise.noise(Vector((p[0] * .6, p[1] * .6, n))) <= 0], ('musgo3', 'musgo', 'mata'), .17, .013)
    for _ in range(16): k = random.randrange(45, 90); x, y = c[k]; pedra(x * 1.02, y * 1.02, -1.0 + random.uniform(0, .1), random.uniform(.1, .28), random.choice(['pedra', 'pedra2', '#BDB9A6']))


def flores(x, y, cor, n=9):
    for _ in range(n): g = Vector((x + random.gauss(0, .3), y + random.gauss(0, .2), 0)); tubo([g, g + Vector((0, 0, .22))], .008, 'musgo3', n=4, suave=False); esf(g.x, g.y, .24, .042, cor, sub=2)


def queda(Q, w):
    """lâmina de água com fios de espuma"""
    S = curva(Q, 6); v = [q + Vector((d * w * (1 + .35 * i / len(S)), .05 * math.cos(d * 5 + i), .03 * math.cos(d * 9))) for i, q in enumerate(S) for d in (-1, -.6, -.2, .2, .6, 1)]
    malha(v, [(i * 6 + j, i * 6 + j + 1, (i + 1) * 6 + j + 1, (i + 1) * 6 + j) for i in range(len(S) - 1) for j in range(5)], ('resina', 'agua', 'agua2'), True)
    for _ in range(9): d = random.uniform(-.85, .85); i = random.randrange(8, len(S) - 6); tubo([S[k] + Vector((d * w * (1 + .35 * k / len(S)), -.05, .02)) for k in (i, i + 2, i + 5)], [.008, .022, .008], 'espuma', n=6)


def placa(x, y, txt=None, cor='creme', h=.75, w=.7):
    cx(x, y + .04, 0, .07, .07, h, ('madeira', 'madeira2'), .01); cx(x, y, h - .1, w, .06, .42, ('madeira', cor), .02)


def poca(x, y, rx, ry, z=.03):
    esf(x, y, z - .02, 1, ('terra', 'areia', '#B9975F'), (rx + .16, ry + .14, .05), irr=.1); esf(x, y, z, 1, ('resina', 'agua', 'agua2'), (rx, ry, .055), irr=.08)


def canal(a, b, w=.42, z=.35, suporte=True):
    """calha de madeira com água"""
    a, b = Vector(a), Vector(b); d = b - a; an = math.atan2(d.y, d.x); c = (a + b) / 2; l = d.length
    cx(c.x, c.y, z, l, w * 2 + .1, .06, ('madeira', 'madeira2'), .01, (0, 0, an)); n = Vector((-math.sin(an), math.cos(an), 0))
    for s in (-1, 1): cx(c.x + n.x * w * s, c.y + n.y * w * s, z, l, .07, .3, ('madeira', 'madeira'), .015, (0, 0, an))
    cx(c.x, c.y, z + .06, l * .995, w * 2 - .06, .15, ('resina', 'agua', 'agua2'), 0, (0, 0, an))
    for k in range(int(l * 3)): t = random.uniform(.05, .85); q = a + d * t + n * random.uniform(-w * .7, w * .7); e = d.normalized(); tubo([q + Vector((0, 0, z + .216)), q + e * random.uniform(.15, .4) + Vector((0, 0, z + .216))], .012, 'espuma', n=5, suave=False)
    if suporte:
        for t in (.08, .36, .64, .92):
            for s in (-1, 1): q = a + d * t + n * w * s; cil(q.x, q.y, -.05, .05, z + .06, ('madeira', 'madeira3'))


def letra(t, x, y, z, tam, cor, rot=(math.radians(90), 0, 0)):
    bpy.ops.object.text_add(location=(x, y, z), rotation=rot); o = bpy.context.object; o.data.body = t; o.data.size = tam; o.data.extrude = .02; o.data.align_x = o.data.align_y = 'CENTER'; o.data.font = bpy.data.fonts.load(FONTE, check_existing=True); o.data.materials.append(material('esmalte', cor)); return o


FONTE = ''


def i1():  # Source: a nascente entre pedras e o medidor
    base(1, [(-.2, -.7, 1.4)]); poca(-.2, -.75, 1.25, .8)
    for x, y, r in ((-.9, .5, .75), (-.1, .75, .95), (.8, .45, .7), (-1.45, .0, .42), (1.35, .0, .4), (.35, .1, .4)): pedra(x, y, 0, r)
    queda([(-.15, .75, 1.13), (-.15, .3, 1.1), (-.15, -.12, .98), (-.17, -.3, .5), (-.2, -.45, .05)], .3)
    for _ in range(26): esf(-.18 + random.gauss(0, .22), -.5 + random.gauss(0, .1), .08, random.uniform(.03, .08), 'espuma', sub=2)
    cil(2.2, -.4, 0, .06, 1.1, ('madeira', 'madeira2')); cx(2.2, -.45, 1.0, .62, .26, .5, ('esmalte', 'floresta')); cil(2.2, -.6, 1.25, .17, .05, 'creme', rot=(math.radians(90), 0, 0)); tubo([(2.2, -.64, 1.25), (2.28, -.64, 1.34)], .014, 'telha', suave=False); esf(2.2, -.45, 1.55, .07, ('luz', 'luz'), sub=3)
    tubo([(2.2, -.4, .9), (1.6, -.6, .3), (1.0, -.7, .1)], .035, ('esmalte', 'ferro')); pinheiro(-2.6, .5, 0, 2.4); pinheiro(-2.0, 1.5, 0, 1.9); copa(2.4, 1.3, 0, 1.7); juncos(-1.55, -1.0, 0, 9, .9); juncos(1.2, -1.2, 0, 6, .7); tora((-2.9, -1.0, .16), (-1.9, -1.55, .16), .17); flores(.6, -2.4, '#E9A33C'); flores(3.0, -.7, '#E8E2F0', 6)


def i2():  # ETL e ELT: o canal com as três comportas
    base(2, [(x, .12 * x - .2, .75) for x in np.arange(-3, 3.1, .5)]); canal((-3.1, .6, 0), (3.1, -.9, 0), .45, .45)
    for k, (x, c, l) in enumerate(((-1.95, 'bronze', 'E'), (0, 'musgo3', 'T'), (1.95, 'azul', 'L'))):
        y = -.15 - .242 * x
        for s in (-1, 1): cx(x, y + s * .62, 0, .13, .13, 2.0, ('madeira', 'madeira2'), .02)
        cx(x, y, 1.95, .18, 1.6, .14, ('madeira', 'madeira3'), .02); cx(x, y, .95, .08, .95, .75, ('madeira', 'madeira'), .02); cx(x, y - .72, 1.2, .72, .1, .72, ('esmalte', c), .06); letra(l, x, y - .79, 1.56, .62, 'creme'); anel(x, y, 2.3, .2, .035, ('esmalte', 'ferro'), (math.radians(80), 0, 0)); cil(x, y, 2.0, .035, .3, ('esmalte', 'ferro'))
    pinheiro(-2.5, 1.7, 0, 2.2); pinheiro(-1.4, 2.2, 0, 1.8); copa(2.6, 1.3, 0, 1.6); flores(-1.0, -2.0, '#E86A5A'); flores(1.4, -2.6, '#F0D24E'); seixos([(-2.8, -1.2), (-2.5, -1.4), (.6, -1.9), (2.8, -1.9)], .2)


def i3():  # Lake, warehouse e lakehouse
    base(3, [(-1.6, -.5, 1.55), (1.9, .3, .9)]); poca(-1.5, -.6, 1.5, 1.0); casa(-1.35, .1, 0, 1.0, .9, .7, ('madeira', 'madeira'), 'floresta2', 25, False, .75); casa(1.9, .5, 0, 1.7, 1.5, 1.1, 'creme', 'telha', 20)
    for k, (x, y) in enumerate(((1.15, -.95), (1.65, -1.15), (1.4, -1.0))): cx(x, y, .0 if k < 2 else .42, .42, .4, .4, ('madeira', 'miolo'), .02, (0, 0, .2 * k))
    tubo([(-2.4, -1.1, .12), (-2.0, -1.25, .1), (-1.6, -1.1, .12)], [.03, .16, .03], ('madeira', 'madeira2')); pinheiro(-.1, 1.9, 0, 2.3); pinheiro(.7, 2.3, 0, 1.8); copa(3.1, -.6, 0, 1.3); juncos(-2.9, -.2, 0, 9, .9); juncos(-.3, -1.4, 0, 7, .8); flores(-.6, -2.6, '#E8E2F0'); flores(2.4, -2.0, '#E9A33C')


def i4():  # Bronze, Silver e Gold: três tonéis em degraus
    base(4, [(-2, -.4, .9), (0, -.2, .9), (2, 0, .9)])
    for k, (x, l) in enumerate(((-2.0, 'bronze'), (0, 'silver'), (2.0, 'gold'))):
        y, h = -.5 + .25 * k, .25 + .5 * (2 - k); cil(x, y, 0, .98, h, ('pedra', 'pedra')); cil(x, y, h, 1.0, .08, ('madeira', 'madeira2')); tanque(x, y, h + .08, .74, 1.05, l); esf(x, y - .83, h + .6, .17, ('esmalte', l), (1, .3, 1))
        if k: hx = x - 2; tubo([(hx + .55, y - .2, .25 + .5 * (3 - k) + .5), (x - 1.0, y - .15, h + 1.35), (x - .5, y - .1, h + 1.25)], .085, ('esmalte', 'ferro'))
    pinheiro(-2.6, 1.6, 0, 2.3); pinheiro(3.0, 1.3, 0, 2.0); copa(.9, 2.1, 0, 1.7); flores(-1.0, -2.3, '#F0D24E'); flores(1.6, -2.4, '#E86A5A'); seixos([(-3.2, -1.2), (.9, -1.9), (3.2, -.9)], .22)


def i5():  # Qualidade: a peneira, o canal limpo e o balde dos rejeitados
    base(5, [(x, -.15 * x, .8) for x in np.arange(-3, 2.2, .5)] + [(2.4, -1.3, .7)]); canal((-3.1, .55, 0), (2.0, -.35, 0), .48, .45)
    def pen():
        for s in (-1, 1): cx(s * .95, 0, -.8, .15, .15, 2.3, ('madeira', 'madeira2'), .02)
        cx(0, 0, 1.45, 2.3, .2, .15, ('madeira', 'madeira3'), .02); anel(0, 0, 1.75, .17, .035, ('esmalte', 'ferro'), (math.radians(80), 0, 0))
        for a, b in (((-1, 0), (1, 0)), ((-1, 1.25), (1, 1.25))): tubo([(a[0] * .78, 0, a[1]), (b[0] * .78, 0, b[1])], .06, ('madeira', 'madeira'), suave=False)
        for s in (-1, 1): tubo([(s * .78, 0, 0), (s * .78, 0, 1.25)], .06, ('madeira', 'madeira'), suave=False)
        for k in range(1, 9): tubo([(-.78 + .173 * k, 0, 0), (-.78 + .173 * k, 0, 1.25)], .012, 'creme', n=5, suave=False)
        for k in range(1, 7): tubo([(-.78, 0, .18 * k), (.78, 0, .18 * k)], .012, 'creme', n=5, suave=False)
    grupo(pen, x=-.3, y=-.1, z=.85, gira=-38)
    tanque(2.5, -1.35, 0, .48, .75, 'telha'); [esf(2.5 + random.gauss(0, .16), -1.35 + random.gauss(0, .14), .72, .12, 'telha', irr=.4, sub=3) for _ in range(9)]; tubo([(.4, -.55, .9), (1.4, -1.1, 1.15), (2.2, -1.3, .95)], .09, ('esmalte', 'ferro'))
    placa(-2.3, -1.5, h=1.0, w=.85); tubo([(-2.5, -1.56, 1.1), (-2.35, -1.56, .97), (-2.05, -1.56, 1.25)], .045, ('esmalte', 'musgo3'), suave=False)
    pinheiro(2.6, 1.3, 0, 2.3); pinheiro(1.7, 1.9, 0, 1.7); copa(-2.4, 1.6, 0, 1.6); flores(-.6, -2.5, '#E8E2F0')


def i6():  # Orquestração: a torre do relógio chamando as estações na ordem
    base(6, [(0, .3, 1.2)]); cx(0, .4, 0, 1.45, 1.4, .3, ('pedra', 'pedra')); cx(0, .4, .3, 1.15, 1.1, 2.3, ('madeira', 'madeira', 'madeira2'), .03)
    for k in range(1, 9): cx(0, .4, .3 + 2.3 * k / 9, 1.18, 1.13, .02, ('madeira', 'madeira3'), 0)
    for sx in (-1, 1):
        for sy in (-1, 1): cx(sx * .58, .4 + sy * .55, .3, .13, .13, 2.35, ('madeira', 'madeira2'), .02)
    cil(0, .4, 2.62, 1.12, 1.1, ('fosco', 'floresta2'), .05, 4, .02, (0, 0, math.radians(45))).location.z += .55; esf(0, .4, 3.85, .1, ('esmalte', 'gold'))
    cil(0, -.2, 2.0, .47, .1, 'creme', rot=(math.radians(90), 0, 0)); anel(0, -.24, 2.0, .47, .06, ('esmalte', 'gold'), (math.radians(90), 0, 0)); tubo([(0, -.29, 2.0), (0, -.29, 2.3)], .03, 'floresta', suave=False); tubo([(0, -.29, 2.0), (.2, -.29, 1.9)], .035, 'telha', suave=False)
    for k in range(12): a = k * math.pi / 6; esf(.36 * math.cos(a), -.27, 2.0 + .36 * math.sin(a), .025, 'floresta', sub=2)
    cx(0, -.16, .3, .4, .06, .75, ('madeira', 'madeira3'), .02)
    pos = [(-2.6, -.6), (-1.2, -1.9), (1.2, -1.9), (2.6, -.6)]
    for i, (x, y) in enumerate(pos): casa(x, y, 0, .72, .7, .5, 'creme', ('telha', 'azul', 'gold', 'floresta2')[i], (x > 0) * 20 - 10)
    for a, b in zip(pos[:-1], pos[1:]):
        for t in (.3, .42, .54, .66): pedra(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - .25, 0, .11, 'creme')
    pinheiro(-2.3, 1.5, 0, 2.3); pinheiro(2.4, 1.5, 0, 2.0); copa(-1.2, 2.2, 0, 1.5); flores(0, -2.9, '#F0D24E')


def i7():  # Lotes e eventos: a roda-d'água e os baldes
    Q = [(-3.7, .5), (-1.8, -.1), (0, -.4), (1.8, -.2), (3.8, -.9)]; meio = [Vector((q.x, q.y)) for q in curva([Vector((*q, 0)) for q in Q], 16)]; base(7, [(m.x, m.y, .8) for m in meio[::5]]); faixa(meio, .82, .03, ('terra', 'areia', '#B9975F'), .1, .03); faixa(meio, .6, .05, ('resina', 'agua', 'agua2'), .05); espumas(meio, 22, .45, .065)
    def roda():
        for s in (-1, 1): anel(0, s * .24, 0, 1.08, .06, ('madeira', 'madeira2'), (math.radians(90), 0, 0)); anel(0, s * .24, 0, .78, .035, ('madeira', 'madeira2'), (math.radians(90), 0, 0))
        for k in range(12):
            a = k * math.pi / 6; cx(1.1 * math.cos(a), 0, 1.1 * math.sin(a) - .02, .36, .56, .05, ('madeira', 'madeira'), .01, (0, -a, 0))
            if k % 2 == 0: [tubo([(0, s * .24, 0), (1.08 * math.cos(a), s * .24, 1.08 * math.sin(a))], .04, ('madeira', 'madeira2'), suave=False) for s in (-1, 1)]
        cil(0, 0, 0, .13, .95, ('esmalte', 'gold'), rot=(math.radians(90), 0, 0))
    grupo(roda, x=0, y=-.35, z=1.12, gira=-12); casa(.2, 1.15, 0, 1.3, 1.0, .95, ('madeira', 'madeira'), 'telha', -12, True)
    for s in (-1, 1): tubo([(-.55 * s - .1, -1.0, .0), (-.03, -.95, 1.12)], .06, ('madeira', 'madeira3'), suave=False)
    for x, y in ((2.2, -1.9), (2.8, -1.75)): tanque(x, y, 0, .26, .42, 'agua'); anel(x, y, .5, .25, .015, ('esmalte', 'ferro'), (math.radians(90), 0, .3))
    pinheiro(-2.4, 1.6, 0, 2.3); copa(2.4, 1.2, 0, 1.8); juncos(-2.6, -.95, 0, 9, .9); juncos(1.3, .5, 0, 5, .7); flores(-1.2, -2.3, '#E9A33C')


def i8():  # Escala: silos em paralelo, um deles sobrecarregado
    base(8, [(x, 0, .8) for x in (-2.6, -1.3, 0, 1.3, 2.6)]); hs = (1.1, 1.1, 1.1, 1.1, 2.2)
    for k, x in enumerate((-2.55, -1.3, -.05, 1.2, 2.5)):
        y = -.55 + .12 * abs(k - 2); ruim = k == 4; cil(x, y, 0, .56, .14, ('pedra', 'pedra')); cil(x, y, .14, .48, hs[k], ('esmalte', '#D9765A' if ruim else 'creme')); cil(x, y, .14 + hs[k], .54, .42, ('fosco', 'telha' if ruim else 'floresta2'), .06)
        for t in (.25, .55, .85): anel(x, y, .14 + hs[k] * t, .49, .022, ('esmalte', 'ferro'))
        cx(x, y - .48, .14, .2, .08, .26, ('esmalte', 'ferro'), .02); [esf(x + random.gauss(0, .1), y - .68 + random.gauss(0, .05), .05, .06, 'palha', sub=2) for _ in range(26 if ruim else 5)]
    for k in range(20 ): esf(2.5 + random.gauss(0, .3), -1.25 + random.gauss(0, .12), .06, .07, 'palha', sub=2)
    tubo([(-2.55, -.3, 1.98), (-1.3, -.4, 2.0), (.9, -.42, 2.0), (1.75, -.38, 2.4), (2.1, -.32, 3.02), (2.5, -.31, 3.08)], .085, ('esmalte', 'ferro')); [tubo([(x, -.55 + .12 * abs(k - 2), z), (x, -.55 + .12 * abs(k - 2), z - .42)], [.09, .12, .15], ('esmalte', 'gold'), suave=False) for k, (x, z) in enumerate(((-2.55, 1.98), (-1.3, 2.0), (-.05, 2.0), (1.2, 2.1), (2.5, 3.08)))]; pinheiro(-2.2, 1.9, 0, 2.1); pinheiro(1.6, 2.1, 0, 2.3); copa(-.3, 2.0, 0, 1.6); flores(-1.6, -2.4, '#E86A5A'); flores(.6, -2.6, '#F0D24E')


def i9():  # Linhagem: o mirante com a luneta e as pegadas até a origem
    base(9, [(1.3, .2, 1.0), (-2.9, -.9, .6)] + [(-2.8 + 3.5 * t, -1.45 + .45 * math.sin(t * 5) - .1 * t, .48) for t in np.linspace(0, 1, 9)])
    for sx in (-1, 1):
        for sy in (-1, 1): tubo([(1.3 + sx * .75, .3 + sy * .7, 0), (1.3 + sx * .55, .3 + sy * .5, 2.0)], .075, ('madeira', 'madeira2'), suave=False)
    for a, b in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((-1, 1), (-1, -1))): tubo([(1.3 + a[0] * .72, .3 + a[1] * .67, .3), (1.3 + b[0] * .57, .3 + b[1] * .52, 1.8)], .035, ('madeira', 'madeira3'), suave=False); tubo([(1.3 + b[0] * .72, .3 + b[1] * .67, .3), (1.3 + a[0] * .57, .3 + a[1] * .52, 1.8)], .035, ('madeira', 'madeira3'), suave=False)
    casa(1.3, .3, 2.0, 1.05, 1.0, .62, ('madeira', 'madeira'), 'telha', 12); cx(1.3, .3, 1.94, 1.7, 1.6, .1, ('madeira', 'madeira2'), .02)
    tubo([(.75, -.6, 2.05), (.75, -.6, 2.5)], .03, ('esmalte', 'ferro'), suave=False); tubo([(1.05, -.5, 2.45), (.3, -.75, 2.75)], [.09, .1, .12], ('esmalte', 'gold'), suave=False)
    tr = [Vector((-2.8 + 3.5 * t, -1.45 + .45 * math.sin((t - .03) * 5) - .1 * t)) for t in np.linspace(0, 1, 24)]; faixa(tr, .4, .05, ('terra', 'areia', '#B9975F'), .1, .04)
    for k in range(9): t = k / 8; x, y = -2.55 + 3.1 * t, -1.5 + .45 * math.sin(t * 5) - .1 * t; s = 1 if k % 2 else -1; esf(x, y + s * .17, .06, .13, 'madeira3', (1.2, .75, .3), sub=3); [esf(x + .2, y + s * .17 + d, .06, .045, 'madeira3', (1, 1, .6), sub=2) for d in (-.08, 0, .08)]
    poca(-2.9, -.9, .55, .35); esf(-2.9, -.9, .28, .13, ('esmalte', 'gold'), (.8, .8, 1.2)); pinheiro(-2.4, 1.2, 0, 2.2); pinheiro(-1.4, 1.9, 0, 2.5); pinheiro(-.6, 1.4, 0, 1.6); copa(3.0, 1.0, 0, 1.4); flores(1.6, -2.4, '#E8E2F0'); juncos(-3.3, -.6, 0, 5, .7)


def i10():  # Nuvem, custo e governança
    base(10, [(-.2, .1, 1.3)]); casa(-.2, .2, 0, 1.6, 1.4, .85, 'creme', 'azul', -15, True)
    for x, y, z, r in ((-1.0, .3, 3.35, .55), (-.35, .25, 3.55, .72), (.4, .3, 3.45, .62), (.95, .35, 3.25, .42), (-.1, .0, 3.2, .6)): z -= .72; o = esf(x, y, z, r, 'branco', (1.15, .8, .78), irr=.12); P_, N_ = espalha(o, 2600); laminas(P_, N_ + np.random.normal(size=N_.shape) * .5, .09, .02, mistura(['branco', '#F4F8FA'], len(P_), .04), 'feltro', .8)
    for x in (-.8, -.2, .5): tubo([(x, .0, 2.2), (x, .0, 1.95)], .02, ('esmalte', 'agua2'), suave=False); esf(x, .0, 1.9, .07, ('esmalte', 'agua2'), (1, 1, 1.4), sub=3)
    for k in range(5): cil(2.1, -.7, .1 * k, .44, .09, ('esmalte', 'gold'))
    cil(2.95, -.95, .44, .44, .1, ('esmalte', 'gold'), rot=(math.radians(76), 0, .15)); letra('$', 2.95, -1.03, .44, .62, '#8A5F12')
    cx(-2.3, -1.2, 0, .95, .42, .75, ('esmalte', 'floresta'), .08); anel(-2.3, -1.2, .8, .3, .075, ('esmalte', 'ferro'), (math.radians(90), 0, 0)); cil(-2.3, -1.44, .42, .1, .05, ('esmalte', 'gold'), rot=(math.radians(90), 0, 0)); cx(-2.3, -1.45, .2, .07, .05, .2, ('esmalte', 'gold'), .01)
    pinheiro(-2.6, 1.0, 0, 2.2); pinheiro(2.5, 1.2, 0, 2.3); copa(1.7, 1.9, 0, 1.5); flores(.4, -2.3, '#E9A33C')


def i11():  # Projeto final: a barragem inteira e a toca
    base(11, [(x, -1.75, .8) for x in np.arange(-2, 2.1, .5)] + [(x, -.9, .9) for x in np.arange(-3, 3.1, .5)] + [(1.4, .6, 1.5)]); poca(0, -1.75, 2.7, .75)
    for l, z in ((0, .16), (1, .46), (2, .74)):
        for k in range(5 - (l == 2)): x = -2.5 + 1.18 * k + .5 * (l % 2); tora((x - .6, -.95 + random.uniform(-.06, .06), z), (x + .62, -.95 + random.uniform(-.06, .06), z + random.uniform(-.03, .03)), .19, random.choice(['madeira', 'madeira2']))
    for _ in range(60): x = random.uniform(-3.0, 3.0); tubo([(x, -.8, .2), (x + random.uniform(-.35, .35), -.95 + random.uniform(-.25, .3), random.uniform(.9, 1.3))], [.035, .028, .014], ('madeira', random.choice(['madeira2', 'madeira3', 'madeira'])), n=7, suave=False)
    esf(1.3, .75, .1, 1.45, ('terra', 'terra2'), (1.05, .9, .95))
    for _ in range(230): a, e = random.uniform(-math.pi, .2), random.uniform(.1, 1.4); d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e) * .9, math.sin(e))); q = Vector((1.3, .75, .1)) + d * 1.42; t = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, .5))); t = (t - d * t.dot(d)).normalized() * random.uniform(.25, .6); tubo([q - t, q + d * .06, q + t], [.035, .035, .02], ('madeira', random.choice(['madeira2', 'madeira3', 'madeira', 'miolo'])), n=7, res=3)
    esf(1.0, -.52, .42, .36, 'preto', (1, .3, 1.05)); tubo([(2.9, .2, 0), (2.9, .2, 2.6)], .045, ('madeira', 'madeira2'), suave=False); malha([(2.92, .2, 2.55), (2.92, .2, 1.95), (3.75, .12, 2.25)], [(0, 1, 2)], ('esmalte', 'gold')); malha([(2.92, .21, 2.55), (3.75, .13, 2.25), (2.92, .21, 1.95)], [(0, 1, 2)], ('esmalte', 'gold'))
    pinheiro(-2.6, .8, 0, 2.5); pinheiro(-1.7, 1.6, 0, 2.1); copa(-.8, .9, 0, 1.6); juncos(-2.9, -1.9, 0, 9, .9); juncos(2.9, -1.7, 0, 8, .8); flores(-1.2, -2.9, '#F0D24E')


def margem():
    """o trecho de rio das lições: a água na frente e a margem ao fundo, baixa no meio e com mata nas pontas"""
    W = 17; meio = [Vector((x, -.2 + .25 * math.sin(x * .55))) for x in np.linspace(-W, W, 120)]
    malha([(-W, -20, 0), (W, -20, 0), (W, .4, 0), (-W, .4, 0)], [(0, 1, 2, 3)], ('resina', 'agua', 'agua2')); faixa(meio, .75, .07, ('terra', 'areia', '#B9975F'), .3, .12); fundo = lambda x: 4.1 + .5 * math.sin(x * .7) + .3 * math.sin(x * 1.9 + 1); X = np.linspace(-W, W, 90); malha([(x, 0, .04) for x in X] + [(x, fundo(x), .04) for x in X], [(i, i + 1, i + 91, i + 90) for i in range(89)], ('terra', '#7FA35E', '#55753F'))
    Q = [];
    while len(Q) < 62000:
        x, y = random.uniform(-W, W), random.uniform(.2, 5)
        if fundo(x) > y > .55 + .25 * math.sin(x * .55) + .2 * noise.noise(Vector((x * 1.4, y, 2))): Q.append((x, y, .03))
    tufos(Q[:31000], ('musgo', 'musgo2'), .2, .016); tufos(Q[31000:], ('musgo', 'musgo3', 'mata'), .2, .016)
    for _ in range(330): x = random.uniform(-W, W); y = -random.uniform(.8, 15); l = random.uniform(.2, .8); tubo([(x, y, .02), (x + l / 2, y + .04, .025), (x + l, y, .02)], [.006, .022, .006], 'espuma', n=5)
    for s in (-1, 1):
        for k in range(26):
            t = random.random() ** 1.3; x = s * (W - .3 - 8.2 * t); y = random.uniform(1.6, 4.2); a = random.uniform(1.4, 2.35) * (1 - .4 * t); (pinheiro if random.random() < .68 else copa)(x, y, 0, a * (1 if random.random() < .7 else .8))
        for k in range(7): juncos(s * random.uniform(5, W - .5), random.uniform(-1.0, -.5), 0, 9, random.uniform(.8, 1.2))
    for k in range(30): x = random.uniform(-7, 7); copa(x, fundo(x) - random.uniform(.1, .5), -.35, random.uniform(.6, 1.05))
    for x, y, tl, g in ((-9.3, 1.7, 'telha', 14), (9.6, 1.6, 'azul', -16), (11.4, 2.2, 'telha', -10)): casa(x, y, .02, 1.25, 1.1, .85, 'creme', tl, g, True)
    for x in np.arange(-W, W, .42): random.random() < .75 and pedra(x + random.gauss(0, .15), -.75 + .25 * math.sin(x * .55) + random.gauss(0, .16), .0, random.uniform(.08, .26), random.choice(['pedra', 'pedra2', '#BDB9A6']))
    for x, c in ((-6, '#E9A33C'), (-3.4, '#E8E2F0'), (-.6, '#F0D24E'), (2.4, '#E86A5A'), (5.6, '#E8E2F0'), (7.7, '#E9A33C')): flores(x, 1.3, c, 12)


def jangada():
    """a balsa de toras amarradas com corda em que o castor viaja nas lições"""
    for k in range(6):
        y = .85 - .34 * k; e, d = (random.uniform(-.16, .16) for _ in 'ab'); r = random.uniform(.165, .19)
        tora((-1.55 + e, y, .17), (1.55 + d, y, .17), r, ('madeira2', '#B07A47', '#8F6238', '#A66F3C')[k % 4])
    for x in (-1.05, 1.05):
        for q in (-.05, .05): tubo([(x + q, 1.05, .08)] + [(x + q, .85 - .17 * i, .385 if i % 2 == 0 else .27) for i in range(11)] + [(x + q, -1.05, .08)], .032, '#E2CB9A')
    tubo([(1.3, .8, .2), (1.3, .8, 1.5)], .04, ('madeira', 'madeira2')); malha([(1.3, .8, 1.46), (1.3, .8, 1.0), (1.95, .72, 1.2)], [(0, 1, 2)], '#E3B23C')


def pacote(cor):
    cx(0, 0, 0, 1, .8, .62, ('madeira', 'madeira'), .04)
    for z in (.02, .5): cx(0, 0, z, 1.06, .86, .1, ('madeira', 'madeira2'), .02)
    cx(0, -.42, .17, .62, .05, .3, ('esmalte', cor), .03); cx(0, 0, .6, .7, .5, .05, ('esmalte', cor), .03)


ILHAS = {1: i1, 2: i2, 3: i3, 4: i4, 5: i5, 6: i6, 7: i7, 8: i8, 9: i9, 10: i10, 11: i11}
