# Gera as imagens de img/maquete/ (diorama do rio, 11 ilhas, margem e jangada das lições, bichos, pacotes e ícones).
# Preparar:  python3.11 -m venv /tmp/bl && /tmp/bl/bin/pip install bpy==5.0.1 pillow numpy
# Usar:      /tmp/bl/bin/python ferramentas/arte/gerar_maquete.py [diorama | ilhas | 1..11 | margem | bichos | pacotes | represa | estacoes | comportas | oficina | torre | corredeiras | cais]
# RASCUNHO=.5 renderiza menor, para conferir rápido. As letras das placas usam FONTE (padrão: DejaVu Sans Bold).
import io, os, sys, tempfile, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from maquete import *
import bichos, cenario, represa
from PIL import Image, ImageOps

IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img'); SAIDA = os.path.join(IMG, 'maquete'); os.makedirs(SAIDA, exist_ok=True)
K = float(os.environ.get('RASCUNHO', 1)); cenario.FONTE = os.environ.get('FONTE', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')


def grava(nome, w, h, amostras=48, q=84, **k):
    t = os.path.join(tempfile.gettempdir(), f'bv-{nome}.png'); render(t, int(w * K), int(h * K), max(12, int(amostras * K)), **k); im = Image.open(t); im.save(os.path.join(SAIDA, nome + '.webp'), quality=q, method=6); print('ok', nome, flush=True); return im


def luz_dia(): sol(d=(.45, .7, -.8)); area(-6, -8, 7, 500, 6, '#FFF3DE')


def diorama():  # mesma projeção de js/cena.js: viewBox 800 x 520
    limpa(5); cenario.diorama(); sol(d=(.35, .75, -.75)); area(0, -14, 9, 500, 8, '#FFF3DE', (5, -5, 0)); camera((6.222, -6.222, 0), 800 / cenario.S, azim=45); grava('diorama', 1600, 1040, 48, 82)
    # máscara do rio visível: os pacotes somem atrás da ponte e das casas
    for m in bpy.data.materials:
        rio = 'resina' in m.name or "'areia'" in m.name; nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (1, 1, 1, 1) if rio else (0, 0, 0, 1); nt.links.new(e.outputs[0], nt.nodes.new('ShaderNodeOutputMaterial').inputs[0])
    t = os.path.join(tempfile.gettempdir(), 'bv-masc.png'); render(t, 800, 520, 12, transparente=False, mundo=0); Image.open(t).convert('L').save(os.path.join(SAIDA, 'rio-mascara.webp'), quality=70)


def ilha(n):  # viewBox 260 x 175
    limpa(n + 2); cenario.ILHAS[n](); luz_dia(); camera((0, 0, .21), 260 / 24); grava(f'ilha-{n}', 680, 458, 48, 82)


def margem():
    limpa(4); cenario.margem(); sol(d=(.45, .7, -.8)); area(0, -14, 9, 700, 12, '#FFF3DE'); camera((0, 0, -1.93), 32); im = grava('margem', 2560, 852, 40, 80)
    # azulejo de água para o rio do mapa: um pedaço da água espelhado nos dois sentidos, sem emenda
    q = im.convert('RGB').crop([int(v * K) for v in (1000, 400, 1360, 550)]); w, h = q.size; t = Image.new('RGB', (w * 2, h * 2))
    for i, a in enumerate((q, ImageOps.mirror(q), ImageOps.flip(q), ImageOps.flip(ImageOps.mirror(q)))): t.paste(a, (i % 2 * w, i // 2 * h))
    t.save(os.path.join(SAIDA, 'agua.webp'), quality=72, method=6)
    limpa(6); grupo(cenario.jangada, gira=-14); luz_dia(); camera((0, 0, .42), 3.9); grava('jangada', 520, 320, 48, 84)


def estacao(nome):  # estações do nível avançado, na mesma moldura das ilhas
    n, f = represa.ESTACOES[nome]; limpa(n + 2); f(); luz_dia(); camera((0, 0, .21), 260 / 24); grava(f'estacao-{nome}', 680, 458, 48, 82)


def panorama():
    limpa(21); represa.panorama(); sol(d=(.45, .7, -.8)); area(0, -14, 9, 700, 12, '#FFF3DE'); camera((0, 0, 1.62), 30); grava('represa', 2200, 860, 40, 80); fechar_vaos()


def fechar_vaos():
    """abaixo da passarela nada é céu: a fresta ao lado das quedas vira madeira na sombra"""
    f = os.path.join(SAIDA, 'represa.webp'); im = Image.open(f).convert('RGBA'); y = int(im.height * .44)
    baixo = im.crop((0, y, im.width, im.height)); fundo = Image.new('RGBA', baixo.size, '#4A3220'); fundo.alpha_composite(baixo); im.paste(fundo, (0, y)); im.save(f, quality=84, method=6)


def estudio(alvo, larg, elev=12): sol(3.4, d=(.5, .6, -.8)); area(-5, -6, 5, 420, 4, '#FFF3DE', (0, 0, 1)); area(5, 2, 5, 300, 3, '#CFE6FF', (0, 0, 1)); camera(alvo, larg, elev=elev)


def grupo_bichos():
    def b(nome, w, h, **k): limpa(); grupo(bichos.beaver, gira=-14, **k); estudio((.28, 0, 1.3), 3.9); return grava(nome, w, h, 56, 86)
    b('beaver-rabo', 640, 640, corpo=False); a = b('beaver', 640, 640, rabo=False); p = b('beaver-pisca', 640, 640, rabo=False, pisca=True);
    # só a faixa dos olhos fechados, para a piscada
    m = Image.new('RGBA', p.size); cx0 = [int(v * p.width / 640) for v in (178, 222, 316, 264)]; m.paste(p.crop(cx0), cx0[:2]); m.save(os.path.join(SAIDA, 'beaver-pisca.webp'), quality=86, method=6)
    for n in ('brook', 'reed'): limpa(); grupo(getattr(bichos, n), gira=-14); estudio((0, 0, 1.05), 2.9); grava(n, 480, 480, 56, 86)
    # ícone: o rosto do castor sobre a água
    limpa(); grupo(bichos.beaver, gira=-14, tronco=False); estudio((.02, 0, 1.86), 1.95, 8); t = grava('beaver-rosto', 512, 512, 56, 88)
    im = Image.new('RGBA', t.size, '#77B3C7'); im.alpha_composite(t)
    for l in (512, 180): im.convert('RGB').resize((l, l), Image.LANCZOS).save(os.path.join(IMG, f'icone-{l}.png'), optimize=True)
    f = io.BytesIO(); t.resize((128, 128), Image.LANCZOS).save(f, 'WEBP', quality=84); d = base64.b64encode(f.getvalue()).decode()
    open(os.path.join(IMG, 'icone.svg'), 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><clipPath id="c"><rect width="64" height="64" rx="15"/></clipPath></defs><g clip-path="url(#c)"><rect width="64" height="64" fill="#77B3C7"/><image width="64" height="64" href="data:image/webp;base64,{d}"/></g></svg>\n')


def pacotes():
    for n, c in (('cru', '#6B4C33'), ('bronze', 'bronze'), ('silver', 'silver'), ('gold', 'gold'), ('repetido', 'telha')): limpa(); grupo(cenario.pacote, c, gira=28); estudio((0, 0, .32), 1.75, 28); grava('pacote-' + n, 84, 72, 48, 88)


G = dict(diorama=diorama, margem=margem, bichos=grupo_bichos, pacotes=pacotes, ilhas=lambda: [ilha(n) for n in cenario.ILHAS], represa=panorama,
         estacoes=lambda: [estacao(n) for n in represa.ESTACOES], **{n: (lambda n=n: estacao(n)) for n in represa.ESTACOES})
if __name__ == '__main__':
    for a in sys.argv[1:] or ('diorama', 'margem', 'bichos', 'pacotes', 'ilhas', 'represa', 'estacoes'): ilha(int(a)) if a.isdigit() else G[a]()
