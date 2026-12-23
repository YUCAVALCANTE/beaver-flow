# Os bichos de feltro agulhado: Beaver (castor-americano), Brook (melro-d'água, ave que só vive em rio limpo) e Reed (rã-touro, o alarme da lagoa).
from maquete import *


def olho(x, y, z, r=.085, d=(0, -1, .15)):
    d = Vector(d).normalized(); esf(x, y, z, r, ('olho', 'preto')); q = Vector((x, y, z)) + d * r * .8 + Vector((-r * .3, 0, r * .42)); esf(*q, r * .27, ('luz', 'branco'), sub=2)


def beaver(rabo=True, corpo=True, tronco=True, pisca=False):
    PELO, BAR = ('pelo', 'pelo', '#9A6439', 'pelo2'), ('barriga', '#CFA06B', '#E2BD8E')
    if rabo:  # remo chato, com escamas, apoiado no chão
        P = [(.35, .35, .16), (.8, .42, .13), (1.35, .3, .12), (1.75, .12, .14)]; S = curva(P, 8); v, f = [], []; m = len(S)
        for i, q in enumerate(S):
            t = i / (m - 1); w = .16 + .3 * math.sin(min(1, t * 1.15) * math.pi * .62) if t < .8 else .455 * math.sqrt(max(0, 1 - ((t - .8) / .2) ** 2)) + .01; dy = (S[min(i + 1, m - 1)] - S[max(0, i - 1)]).normalized(); l = Vector((-dy.y, dy.x, 0)).normalized()
            for k in range(14): a = 2 * math.pi * k / 14; v.append(q + l * math.cos(a) * w + Vector((0, 0, math.sin(a) * .085)))
        for i in range(m - 1): f += [(i * 14 + k, i * 14 + (k + 1) % 14, (i + 1) * 14 + (k + 1) % 14, (i + 1) * 14 + k) for k in range(14)]
        malha(v, f, ('esmalte', 'rabo'), True, sub=1)
        for i in range(4, m - 2):
            t = i / (m - 1); w = .3 if t < .3 else .4
            for k in range(-3, 4): q = S[i]; dd = (S[i + 1] - S[i - 1]).normalized(); l = Vector((-dd.y, dd.x, 0)); p = q + l * (k + .5 * (i % 2)) * .115; abs(k * .115) < w * .85 and esf(p.x, p.y, q.z + .078, .062, ('esmalte', '#54402F'), (1, .8, .3), (0, 0, math.atan2(dd.y, dd.x)), 2)
    if not corpo: return
    def ventre(p, n): return BAR if n[1] < -.45 and abs(p[0]) < .42 and .3 < p[2] < 1.32 else None
    c = esf(0, .1, .8, .74, 'pelo', (.98, .88, 1.08), sub=4); feltro(c, PELO, regra=ventre); q = esf(0, .16, .45, .74, 'pelo', (1.08, .92, .62)); feltro(q, PELO, regra=ventre)
    for s in (-1, 1):
        co = esf(s * .52, -.12, .36, .36, 'pelo', (.85, 1.1, .95)); feltro(co, PELO); pe = esf(s * .5, -.6, .09, .25, ('esmalte', 'rabo'), (.95, 1.35, .38))
        for k in (-1, 0, 1): esf(s * .5 + k * .14, -.92 + abs(k) * .04, .075, .075, ('esmalte', 'rabo'), (1, 1.5, .8), sub=2)
    # cabeça larga, bochechas, focinho claro, nariz e dentes alaranjados
    cab = esf(0, -.12, 1.82, .56, 'pelo', (1.1, .98, .92)); feltro(cab, PELO, comp=.065)
    for s in (-1, 1):
        b = esf(s * .3, -.42, 1.64, .27, 'pelo', (1.02, .9, .86)); feltro(b, ('#A8703F', 'pelo', '#B57C48'), comp=.06)
        o = esf(s * .5, .06, 2.14, .14, 'pelo2', (1, .6, 1)); feltro(o, ('pelo2', 'pelo'), comp=.05); esf(s * .5, -.02, 2.14, .08, '#C98F68', (1, .4, 1))
        olho(s * .235, -.63, 1.92, .078, (s * .1, -1, .2)) if not pisca else tubo([(s * .15, -.69, 1.93), (s * .235, -.72, 1.89), (s * .32, -.67, 1.93)], .016, 'preto'); tubo([(s * .14, -.66, 2.08), (s * .24, -.67, 2.12), (s * .33, -.6, 2.08)], [.012, .024, .01], 'pelo2')
        for k in range(3): tubo([(s * .18, -.76, 1.62 + .05 * k), (s * .42, -.84, 1.62 + .1 * k), (s * .62, -.78, 1.58 + .15 * k)], [.007, .005, .002], 'creme', n=5)
    f = esf(0, -.57, 1.68, .24, 'focinho', (1.12, .82, .82)); feltro(f, ('focinho', '#DDB98B'), comp=.04, dens=4200)
    esf(0, -.78, 1.8, .105, ('olho', 'preto'), (1.3, .75, .82)); tubo([(-.1, -.755, 1.6), (0, -.78, 1.56), (.1, -.755, 1.6)], .013, 'pelo2')
    for s in (-1, 1): cx(s * .046, -.735, 1.43, .082, .05, .14, ('esmalte', 'dente'), .02)
    # capacete de obra, com aba e nervura
    cap = esf(0, -.06, 2.13, .53, ('esmalte', 'capacete'), (1.04, 1.02, .82)); corta(cap, 2.13); cil(0, -.06, 2.1, .56, .05, ('esmalte', 'capacete'), .55, chanfro=.02); esf(0, -.46, 2.13, .3, ('esmalte', 'capacete'), (1.25, .75, .1))
    for a in (-.34, 0, .34): tubo([(a * .5, -.56 + abs(a) * .1, 2.24), (a * .8, -.38, 2.44), (a, 0, 2.565 - abs(a) * .22), (a * .8, .34, 2.4)], .035, ('esmalte', '#E3A21F'))
    if tronco:
        tora((-.86, -.78, .98), (.86, -.72, 1.06), .165)
        tubo([(.5, -.74, 1.2), (.56, -.72, 1.38), (.66, -.72, 1.46)], [.035, .028, .02], ('madeira', 'madeira2')); esf(.72, -.72, 1.5, .09, 'musgo2', (1.3, .4, .7), (0, -.5, 0), 2); esf(.6, -.72, 1.54, .07, 'musgo', (.6, .4, 1.1), sub=2)
    for s in (-1, 1):
        B = [(s * .6, -.1, 1.3), (s * .74, -.42, 1.12), (s * .48, -.76, 1.18 if tronco else .95)]; b = tubo(B, [.2, .17, .13], 'pelo'); feltro(b, ('pelo2', 'pelo'), comp=.06)
        for k in (-1, 0, 1): tubo([(s * .46 + k * .07, -.86, 1.2), (s * .45 + k * .075, -.96, 1.12), (s * .44 + k * .07, -.95, 1.0)], [.05, .042, .028], ('esmalte', 'rabo'), n=8)


def corta(o, z):
    """tira a metade de baixo de uma esfera"""
    import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z - o.location.z), plane_no=(0, 0, -1), clear_outer=True); bm.to_mesh(o.data); bm.free()


def brook():
    """melro-d'água: corpo redondo cinza-ardósia, peito branco, rabinho curto e empinado, colete de inspeção e frasco de amostra"""
    ARD = ('#57504B', '#6B625B', '#443E3A'); PEITO = ('creme', '#FFFFFF', '#E6DFCF')
    def r(p, n): return PEITO if n[1] < -.25 and .62 < p[2] < 1.62 and abs(p[0]) < .6 else ('#8A4F33', '#7A452D') if n[1] < -.2 and .4 < p[2] <= .62 else None
    c = esf(0, .05, .98, .72, '#57504B', (1, 1.08, .95), (.15, 0, 0)); feltro(c, ARD, regra=r, comp=.085); k = esf(0, -.22, 1.68, .45, '#57504B', (1.02, 1, .95)); feltro(k, ('#7A6A5E', '#6B5C52', '#57504B'), regra=lambda p, n: PEITO if n[1] < -.2 and p[2] < 1.55 else None, comp=.06)
    tubo([(0, -.6, 1.68), (0, -.82, 1.67), (0, -1.0, 1.63)], [.085, .05, .012], ('esmalte', '#2F2A28'))
    for s in (-1, 1):
        olho(s * .25, -.56, 1.78, .07, (s * .3, -1, .2)); anel(s * .25, -.55, 1.78, .085, .016, 'creme', (math.radians(80), 0, s * .4))
        a = esf(s * .66, .12, 1.02, .45, '#57504B', (.32, 1.2, .78), (.25, 0, s * .12)); feltro(a, ('#443E3A', '#57504B', '#6B625B'), comp=.11)
        tubo([(s * .2, -.05, .4), (s * .24, -.12, .22), (s * .22, -.14, .04)], .035, ('esmalte', '#B98A6A'), n=8)
        for d in (-.13, 0, .13): tubo([(s * .22, -.14, .045), (s * .22 + d * .7, -.27, .04), (s * .22 + d * 1.3, -.4, .03)], [.03, .026, .012], ('esmalte', '#B98A6A'), n=8)
    for d in (-.12, 0, .12): cx(d, .85, 1.2, .16, .62, .05, '#443E3A', .02, (.85, 0, d))
    # frasco com amostra de água, seguro pela asa
    feltro(tubo([(.6, -.05, 1.2), (.74, -.42, 1.1), (.62, -.76, 1.0)], [.18, .15, .08], '#57504B'), ARD, comp=.08); cil(.56, -.92, .72, .15, .44, ('esmalte', 'agua2')); cil(.56, -.92, 1.16, .1, .1, ('madeira', 'miolo')); cx(.56, -1.075, .84, .16, .02, .16, 'creme', .01); tubo([(.5, -1.092, .92), (.545, -1.092, .87), (.62, -1.092, .97)], .012, 'floresta2', suave=False)


def reed():
    """rã-touro: olhos no alto, tímpano, papo creme, boné de operador e sino de alerta"""
    V = ('#6E8F3E', '#82A348', '#5A7A35'); P = ('#EADFAF', '#F3EBC8', '#DCCB8E')
    esf(0, .12, .72, .74, ('esmalte', '#7C9C45'), (1.08, 1, .9), (.2, 0, 0)); esf(0, -.12, .72, .64, ('esmalte', '#EADFAF'), (1, .92, .86)); esf(0, -.18, 1.38, .62, ('esmalte', '#7C9C45'), (1.18, .92, .66)); esf(0, -.32, 1.17, .5, ('esmalte', '#EADFAF'), (1.2, .92, .6))
    tubo([(-.62, -.46, 1.34), (-.32, -.76, 1.27), (0, -.84, 1.25), (.32, -.76, 1.27), (.62, -.46, 1.34)], .024, '#4A5F28')
    for s in (-1, 1):
        esf(s * .36, -.28, 1.76, .215, ('esmalte', '#7C9C45')); esf(s * .37, -.4, 1.79, .16, ('olho', '#E9B53C')); esf(s * .375, -.53, 1.8, .075, ('olho', 'preto'), (1.35, .5, 1)); esf(s * .35 - .03, -.575, 1.85, .024, ('luz', 'branco'), sub=2); esf(s * .1, -.745, 1.46, .018, '#4A5F28', sub=2)
        cil(s * .68, -.2, 1.36, .115, .03, '#5A7A35', rot=(0, math.radians(90), s * .3), chanfro=.01)
        esf(s * .72, .12, .4, .42, ('esmalte', '#7C9C45'), (.7, 1.25, .85), (0, 0, s * .25)); tubo([(s * .82, .3, .12), (s * .9, -.25, .1), (s * .8, -.62, .07)], [.13, .1, .08], ('esmalte', '#6E8F3E'))
        for d in (-.2, 0, .2): tubo([(s * .8, -.6, .06), (s * .8 + d, -.86, .05), (s * .8 + d * 1.25, -1.0, .05)], [.05, .035, .05], ('esmalte', '#6E8F3E'), n=8)
        for k in range(3): esf(s * (.38 + .15 * k), .1 + .17 * k, 1.28 - .2 * k, .075, ('esmalte', '#566F2E'), (1, 1, .5), sub=2)
    tubo([(-.6, -.25, .95), (-.72, -.62, .62), (-.5, -.86, .4), (-.42, -.92, .08)], [.13, .1, .08, .07], ('esmalte', '#7C9C45')); tubo([(.6, -.25, .95), (.86, -.58, .92), (.8, -.86, 1.12)], [.13, .1, .075], ('esmalte', '#7C9C45'))
    for d in (-.09, 0, .09): tubo([(.8, -.86, 1.1), (.8 + d, -.95, 1.17), (.8 + d * .8, -.93, 1.27)], [.04, .03, .035], ('esmalte', '#6E8F3E'), n=8); tubo([(-.42, -.9, .06), (-.42 + d * 1.6, -1.04, .04), (-.42 + d * 2, -1.12, .04)], [.04, .03, .035], ('esmalte', '#6E8F3E'), n=8)
    tubo([(.8, -.93, 1.1), (.8, -.95, 1.42), (.8, -.93, 1.52)], .03, ('madeira', 'madeira2')); cil(.8, -.93, 1.5, .2, .24, ('esmalte', 'gold'), .1, chanfro=.03); esf(.8, -.93, 1.5, .055, ('esmalte', 'bronze')); anel(.8, -.93, 1.78, .045, .016, ('esmalte', 'gold'), (math.radians(90), 0, 0))
    cap = esf(0, -.12, 1.8, .36, ('fosco', 'azul'), (1.05, 1, .62)); corta(cap, 1.84); cil(0, -.12, 1.8, .37, .09, ('fosco', '#245768'), .38, chanfro=.02); esf(0, -.5, 1.84, .24, ('esmalte', 'floresta'), (1.1, .8, .12)); esf(0, -.51, 1.9, .06, ('esmalte', 'gold'), (1, .4, 1), sub=2)
