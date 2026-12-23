# Beaver.flow: diorama de mesa em 3D (GDD: "dioramas de rios, madeira, vegetação e estações modulares").
# Kit de materiais de maquete feita à mão: musgo estático, madeira com veio, rio de resina e bichos de feltro agulhado.
# Só gera imagens (pacote bpy do Blender, Cycles); o jogo não usa nada disto em tempo de execução. Ver gerar_maquete.py.
import bpy, math, random
import numpy as np
from mathutils import Vector, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree

COR = dict(musgo='#7FAE66', musgo2='#A0C274', musgo3='#639555', mata='#4F8558', mata2='#3E6E4E', madeira='#BE8E58', madeira2='#97683A', madeira3='#6A4527', miolo='#E6C590', terra='#7A5636', terra2='#5C3F29', areia='#D9BE8E',
           agua='#4F9DB5', agua2='#7CC0D0', espuma='#F2FAFA', pedra='#A3A79B', pedra2='#7F867E', creme='#F1EEE1', palha='#D6AE62', telha='#B5563A', floresta='#29463F', floresta2='#3B6257', bronze='#B9763A', silver='#B9C7CB', gold='#E5B13C',
           pelo='#8A5631', pelo2='#6B3F22', barriga='#D8AE7C', focinho='#E9CDA5', rabo='#3B2B22', preto='#17120F', branco='#FFFFFF', capacete='#F0B62E', dente='#F0A94A', azul='#2F6F86', luz='#FFD98A', ferro='#4B5553')


def rgb(c):
    c = COR.get(c, c).lstrip('#'); v = [int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v) + (1,)


_mats = {}


def no(nt, tipo, liga=None, **v):
    n = nt.nodes.new('ShaderNode' + tipo)
    for k, x in v.items():
        k = k.replace('_', ' ')
        if k in n.inputs: n.inputs[k].default_value = x
        else: setattr(n, k.replace(' ', '_'), x)
    return n


def material(nome, cor=None, cor2=None):
    """madeira | resina | terra | pedra | fosco | esmalte | feltro | luz | folha (as duas últimas leem a cor da face)"""
    ch = (nome, cor, cor2)
    if ch in _mats: return _mats[ch]
    m = bpy.data.materials.new(str(ch)); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .8
    L = nt.links.new; tc = no(nt, 'TexCoord'); a = rgb(cor or 'madeira'); a2 = rgb(cor2) if cor2 else tuple(x * .55 for x in a[:3]) + (1,)

    def bump(saida, forca, dist=.02):
        bp = no(nt, 'Bump', Strength=forca, Distance=dist); L(saida, bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal'])
    if nome in ('madeira', 'terra', 'pedra', 'fosco', 'esmalte'):
        mp = no(nt, 'Mapping'); L(tc.outputs['Object'], mp.inputs[0]); mp.inputs['Scale'].default_value = {'madeira': (1.2, 9, 9), 'terra': (2, 2, 5)}.get(nome, (3, 3, 3))
        n = no(nt, 'TexNoise', Scale={'madeira': 2.2, 'fosco': 9, 'esmalte': 5}.get(nome, 3.2), Detail=6, Roughness=.62); L(mp.outputs[0], n.inputs[0])
        r = no(nt, 'ValToRGB'); L(n.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].position, e[1].position = .34, .66
        e[0].color, e[1].color = (a2, a) if nome != 'fosco' else (tuple(x * .84 for x in a[:3]) + (1,), a)
        if nome == 'esmalte': e[0].color = tuple(x * .93 for x in a[:3]) + (1,)
        L(r.outputs[0], b.inputs['Base Color']); bump(n.outputs[0], {'madeira': .35, 'terra': .9, 'pedra': .6, 'fosco': .25, 'esmalte': .05}[nome], .05)
        if nome == 'esmalte': b.inputs['Roughness'].default_value = .32; b.inputs['Coat Weight'].default_value = .4
    elif nome == 'resina':
        n = no(nt, 'TexNoise', Scale=1.3, Detail=3); L(tc.outputs['Object'], n.inputs[0]); r = no(nt, 'ValToRGB'); L(n.outputs[0], r.inputs[0]); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .38, .62
        r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = a, a2 if cor2 else rgb('agua2'); L(r.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .09; b.inputs['Coat Weight'].default_value = .6
        o = no(nt, 'TexNoise', Scale=4.5, Detail=2, Distortion=.8); L(tc.outputs['Object'], o.inputs[0]); bump(o.outputs[0], .35, .08)
    elif nome == 'luz':
        b.inputs['Base Color'].default_value = a; b.inputs['Emission Color'].default_value = a; b.inputs['Emission Strength'].default_value = 1.6
    elif nome == 'olho':
        b.inputs['Base Color'].default_value = a; b.inputs['Roughness'].default_value = .06; b.inputs['Coat Weight'].default_value = 1
    else:  # folha e feltro: cor guardada em cada lâmina
        v = no(nt, 'VertexColor', layer_name='cor'); L(v.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .95; b.inputs['Specular IOR Level'].default_value = .15
        b.inputs['Sheen Weight'].default_value = .25 if nome == 'feltro' else 0
    _mats[ch] = m; return m


def acaba(o, mat, liso=True, chanfro=0, sub=0):
    bpy.context.view_layer.objects.active = o; o.data.materials.clear(); o.data.materials.append(mat if not isinstance(mat, (str, tuple)) else material(*(mat if isinstance(mat, tuple) else ('fosco', mat))))
    if chanfro: md = o.modifiers.new('c', 'BEVEL'); md.width = chanfro; md.segments = 3; md.limit_method = 'ANGLE'
    if sub: md = o.modifiers.new('s', 'SUBSURF'); md.levels = md.render_levels = sub
    for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    for p in o.data.polygons: p.use_smooth = liso
    if liso and chanfro: bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.shade_auto_smooth(angle=math.radians(40))
    return o


def malha(v, f, mat, liso=False, **k):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(q) for q in v], [], f); me.validate(); o = bpy.data.objects.new('m', me); bpy.context.collection.objects.link(o); return acaba(o, mat, liso, **k)


def cx(x, y, z, w, d, h, mat, chanfro=.03, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), rotation=rot); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return acaba(o, mat, chanfro=chanfro)


def cil(x, y, z, r, h, mat, r2=None, n=40, chanfro=.03, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=h, location=(x, y, z), rotation=rot); o = bpy.context.object
    if rot == (0, 0, 0): o.location.z += h / 2
    return acaba(o, mat, chanfro=chanfro)


def esf(x, y, z, r, mat, esc=(1, 1, 1), rot=(0, 0, 0), sub=4, irr=0, freq=1.5):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r); o = bpy.context.object
    s = random.uniform(0, 99)
    for v in o.data.vertices:
        if irr: v.co *= 1 + irr * noise.noise(v.co * freq / r + Vector((s, s, s)))
        v.co = Vector((v.co.x * esc[0], v.co.y * esc[1], v.co.z * esc[2]))
    o.location = (x, y, z); o.rotation_euler = rot; return acaba(o, mat)


def anel(x, y, z, R, r, mat, rot=(0, 0, 0), n=48):
    bpy.ops.mesh.primitive_torus_add(location=(x, y, z), rotation=rot, major_radius=R, minor_radius=r, major_segments=n, minor_segments=12); return acaba(bpy.context.object, mat)


def curva(P, n=12):
    """Catmull-Rom pelos pontos (a mesma curva usada em js/cena.js)"""
    P = [Vector(p) for p in P]; S = []
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]; c1, c2 = p1 + (p2 - p0) / 6, p2 - (p3 - p1) / 6
        for k in range(n): t = k / n; S.append(p1 * (1 - t) ** 3 + c1 * 3 * t * (1 - t) ** 2 + c2 * 3 * t * t * (1 - t) + p2 * t ** 3)
    return S + [P[-1]]


def tubo(P, r, mat, n=12, suave=True, res=8):
    """galho, cano ou corda; r pode ser um valor por ponto"""
    if len(P) < 3: P = [Vector(P[0]), (Vector(P[0]) + Vector(P[1])) / 2, Vector(P[1])]
    r = [r] * len(P) if not isinstance(r, (list, tuple)) else list(r); m = len(P)
    while len(r) < m: r.append(r[-1])
    S = curva(P, res) if suave else [Vector(p) for p in P]; R = [r[min(m - 1, int(i / res))] * (1 - (i / res) % 1) + r[min(m - 1, int(i / res) + 1)] * ((i / res) % 1) for i in range(len(S))] if suave else r
    v, f = [], []; ref = Vector((.13, .21, 1)).normalized()
    for i, q in enumerate(S):
        t = (S[min(i + 1, len(S) - 1)] - S[max(i - 1, 0)]).normalized(); a = t.cross(ref if abs(t.dot(ref)) < .95 else Vector((1, 0, 0))).normalized(); b = t.cross(a)
        v += [q + (a * math.cos(2 * math.pi * k / n) + b * math.sin(2 * math.pi * k / n)) * R[i] for k in range(n)]
    for i in range(len(S) - 1): f += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    f += [tuple(range(n))[::-1], tuple(range((len(S) - 1) * n, len(S) * n))]; o = malha(v, f, mat, liso=True); bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.shade_auto_smooth(angle=math.radians(50)); return o


def laminas(P, D, comp, larg, cores, nome='folha', curvatura=.35):
    """milhares de lâminas finas (musgo, agulhas de pinheiro, pelo): P = bases, D = direções, comp = comprimentos, cores = rgb por lâmina"""
    P, D = np.asarray(P, float), np.asarray(D, float); n = len(P)
    if not n: return None
    comp = np.broadcast_to(comp, n)[:, None]; D = D / (np.linalg.norm(D, axis=1, keepdims=True) + 1e-9); q = np.random.normal(size=(n, 3)); lado = np.cross(D, q); lado /= np.linalg.norm(lado, axis=1, keepdims=True) + 1e-9
    dob = np.cross(lado, D) * curvatura; w = np.broadcast_to(larg, n)[:, None]
    V = np.stack([P - lado * w, P + lado * w, P + (D * .55 + dob * .25) * comp + lado * w * .8, P + (D * .55 + dob * .25) * comp - lado * w * .8, P + (D + dob) * comp], 1).reshape(-1, 3)
    i = np.arange(n) * 5; quad = np.stack([i, i + 1, i + 2, i + 3], 1); tri = np.stack([i + 3, i + 2, i + 4], 1)
    me = bpy.data.meshes.new('l'); me.vertices.add(n * 5); me.vertices.foreach_set('co', V.ravel()); me.loops.add(n * 7); me.loops.foreach_set('vertex_index', np.concatenate([quad, tri], 1).ravel().astype('i')); me.polygons.add(n * 2)
    ini = np.stack([np.arange(n) * 7, np.arange(n) * 7 + 4], 1).ravel(); me.polygons.foreach_set('loop_start', ini.astype('i')); me.update(calc_edges=True); me.validate()
    c = np.concatenate([np.asarray(cores)[:, :3], np.ones((n, 1))], 1); som = np.array([.78, .78, .97, .97, .97, .97, 1.1]); lc = np.repeat(c, 7, 0); lc[:, :3] *= np.tile(som, n)[:, None]
    at = me.color_attributes.new('cor', 'FLOAT_COLOR', 'CORNER'); at.data.foreach_set('color', np.clip(lc, 0, 1).ravel()); o = bpy.data.objects.new('l', me); bpy.context.collection.objects.link(o); me.materials.append(material(nome)); return o


def mistura(cores, n, varia=.14):
    c = np.array([rgb(x)[:3] for x in cores])[np.random.randint(0, len(cores), n)]; return np.clip(c * np.random.uniform(1 - varia, 1 + varia, (n, 1)), 0, 1)


def espalha(o, n):
    """n pontos sorteados na superfície do objeto, no espaço do mundo, com a normal"""
    me = o.data; me.calc_loop_triangles(); T = me.loop_triangles; M = np.array(o.matrix_basis); V = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    t = np.empty(len(T) * 3, 'i'); T.foreach_get('vertices', t); t = t.reshape(-1, 3); A, B, C = V[t[:, 0]], V[t[:, 1]], V[t[:, 2]]; N = np.cross(B - A, C - A); ar = np.linalg.norm(N, axis=1); k = np.random.choice(len(t), n, p=ar / ar.sum())
    r1, r2 = np.sqrt(np.random.rand(n, 1)), np.random.rand(n, 1); return A[k] * (1 - r1) + B[k] * r1 * (1 - r2) + C[k] * r1 * r2, N[k] / (ar[k][:, None] + 1e-9)


def feltro(o, cores, dens=5200, comp=.07, larg=.0032, desce=.95, regra=None):
    """pelo curto de feltro agulhado sobre a forma; regra(ponto, normal) -> lista de cores, para manchas"""
    ar = sum(p.area for p in o.data.polygons) * abs(o.scale.x) ** 2; n = max(300, int(ar * dens)); P, N = espalha(o, n); D = N * .75 + np.random.normal(size=P.shape) * .26 + np.array([0, 0, -desce])
    c = mistura(cores, n)
    if regra:
        for i in range(n):
            g = regra(P[i], N[i])
            if g: c[i] = mistura(g, 1)[0]
    return laminas(P, D, comp * np.random.uniform(.6, 1.3, n), larg, c, 'feltro', .5)


def tufos(P, cores, alt=.2, larg=.012, por=1):
    """musgo estático em cada ponto (x, y, z)"""
    P = np.repeat(np.asarray(P, float), por, 0); n = len(P); D = np.random.normal(size=(n, 3)) * .34; D[:, 2] = 1; return laminas(P, D, alt * np.random.uniform(.5, 1.25, n), larg, mistura(cores, n))


def pinheiro(x, y, z=0, a=2.2, cores=('mata', 'mata2', 'musgo3')):
    tubo([(x, y, z - .05), (x + random.uniform(-.03, .03), y, z + a * .5), (x, y, z + a * .97)], [a * .045, a * .03, a * .008], ('madeira', 'madeira3')); P, D, C = [], [], []
    n = int(4200 * a / 2.2)
    for k in range(n):
        t = random.random() ** .8; galho = int(t * 9) / 9; t2 = galho + random.random() * .055; r = a * .3 * (1 - t2) ** .85 * math.sqrt(random.random()); an = random.uniform(0, 2 * math.pi)
        h = z + a * (.16 + .82 * t2) - r * .42; P.append((x + r * math.cos(an), y + r * math.sin(an), h)); D.append((math.cos(an), math.sin(an), .15 + .6 * t2))
    laminas(P, D, a * .055 * np.random.uniform(.6, 1.3, n), a * .0075, mistura(cores, n, .2))


def copa(x, y, z=0, a=1.7, cores=('musgo', 'musgo2', 'musgo3')):
    """árvore redonda de espuma de maquete"""
    tubo([(x, y, z - .05), (x + .05 * a, y, z + a * .35), (x, y, z + a * .62)], [a * .055, a * .04, a * .03], ('madeira', 'madeira2')); P, D = [], []
    for dx, dy, dz, r in ((0, 0, .72, .27), (-.19, .03, .6, .18), (.2, -.03, .58, .19), (.03, -.13, .55, .17), (.05, .06, .9, .16)):
        for _ in range(int(5200 * r * a)):
            d = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized(); q = Vector((x + dx * a, y + dy * a, z + dz * a)) + d * r * a * random.uniform(.8, 1.03); P.append(q); D.append(d + Vector((0, 0, .3)))
    laminas(P, D, .075 * np.random.uniform(.6, 1.3, len(P)), .026, mistura(cores, len(P), .2), curvatura=.6)


def juncos(x, y, z=0, n=7, a=.8):
    for _ in range(n):
        px, py, h = x + random.gauss(0, .13), y + random.gauss(0, .09), a * random.uniform(.6, 1.1); lx = random.uniform(-.14, .14); tubo([(px, py, z - .05), (px + lx * .3, py, z + h * .6), (px + lx, py, z + h)], [.018, .015, .009], 'musgo3', n=6, res=4)
        if random.random() < .55: tubo([(px + lx * .82, py, z + h * .84), (px + lx * .9, py, z + h * .93), (px + lx * 1.0, py, z + h * 1.03)], .042, 'madeira3', n=8, res=3)


def pedra(x, y, z=0, r=.25, c='pedra'): return esf(x, y, z + r * .25, r, ('pedra', c), (1, .85, .68), (0, 0, random.uniform(0, 6)), 4, .5, 1.3)


def tora(a, b, r=.12, c='madeira2'):
    """tronco com casca e miolo claro nas duas pontas"""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); tubo([a, (a + b) / 2 + Vector((0, 0, random.uniform(-.01, .02))), b], [r, r * .97, r * .94], ('madeira', c, 'madeira3'), n=18)
    for p, s in ((a, -1), (b, 1)):
        q = d.to_track_quat('Z', 'Y').to_euler(); cil(*(p + d * s * .008), r * .84, .02, ('esmalte', 'miolo'), n=24, chanfro=0, rot=tuple(q) if tuple(q) != (0, 0, 0) else (0, .0001, 0)); anel(*(p + d * s * .02), r * .45, r * .035, 'madeira', tuple(q), 24)


def limpa(semente=3):
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(); [bpy.data.meshes.remove(m) for m in list(bpy.data.meshes) if not m.users]; random.seed(semente); np.random.seed(semente)


def grupo(fn, *a, x=0, y=0, z=0, gira=0, esc=1, **k):
    antes = set(bpy.data.objects); r = fn(*a, **k); bpy.context.view_layer.update(); M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(gira), 4, 'Z') @ Matrix.Scale(esc, 4)
    for o in set(bpy.data.objects) - antes: o.matrix_world = M @ o.matrix_world
    return r


def area(x, y, z, watts, tam, cor='#FFFFFF', alvo=(0, 0, 0)):
    d = bpy.data.lights.new('a', 'AREA'); d.energy = watts; d.size = tam; d.color = rgb(cor)[:3]; o = bpy.data.objects.new('a', d); bpy.context.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = (Vector(alvo) - o.location).to_track_quat('-Z', 'Y').to_euler(); return o


def sol(forca=4.1, cor='#FFE9C8', d=(-.55, .35, -.8), macio=9):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = forca; l.angle = math.radians(macio); l.color = rgb(cor)[:3]; o = bpy.data.objects.new('s', l); bpy.context.collection.objects.link(o); o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()


def camera(alvo, larg, azim=0, elev=26.744, dist=40):
    a, e = math.radians(azim), math.radians(elev); d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))); c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = larg; c.clip_end = 200
    o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = Vector(alvo) + d * dist; o.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.camera = o


def render(arq, w, h, amostras=48, transparente=True, mundo=.85, cor='#DCEAF0'):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = amostras; s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.render.resolution_x, s.render.resolution_y = w, h; s.render.resolution_percentage = 100
    s.render.film_transparent = transparente; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    if not s.world: s.world = bpy.data.worlds.new('w')
    s.world.use_nodes = True; bg = s.world.node_tree.nodes.get('Background') or s.world.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = rgb(cor); bg.inputs[1].default_value = mundo; s.render.filepath = arq; bpy.ops.render.render(write_still=True)
