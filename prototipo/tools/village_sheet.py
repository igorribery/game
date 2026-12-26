# Monta a folha de exemplos da vila. uso: python tools/village_sheet.py   (depois de village_art.py)
import re
from PIL import Image, ImageDraw, ImageFont
ART, NEW = '../public/assets/novo/vila/', 'img/novos/'
data = open('../client/src/novo/village-data.ts', encoding='utf-8').read()
FOOT = {n: (int(x), int(y)) for n, x, y in re.findall(r'"([\w-]+)": \{ foot: \[(\d+), (\d+)\]', data)}
font = lambda s, bold=1: ImageFont.truetype('C:/Windows/Fonts/' + ('verdanab.ttf' if bold else 'verdana.ttf'), s)
def village():
    items = [(n + '-1', int(x), int(y)) for n, x, y in re.findall(r'^  (\w+): \[(\d+), (\d+)\],', data, re.M)]
    items += [(n, int(x), int(y)) for n, x, y in re.findall(r'\["(\w+)", (-?\d+), (\d+)\]', data)]
    out = Image.open(ART + 'chao.png').convert('RGBA')
    for n, x, y in sorted(items, key=lambda i: i[2]):
        im = Image.open(f'{ART}{n}.png'); out.paste(im, (x - FOOT[n][0], y - FOOT[n][1]), im)
    return out
def page(w, h, title, note):
    im = Image.new('RGBA', (w, h), (18, 54, 59, 255)); d = ImageDraw.Draw(im); d.text((40, 26), title, (241, 230, 203), font(38)); d.text((42, 80), note, (201, 214, 207), font(20, 0)); return im, d
def buildings():
    names = [('temple', 'Templo central'), ('forge', 'Forja'), ('training', 'Centro de Treinamento'), ('alchemy', 'Alquimia'), ('depot', 'Depósito'), ('gate', 'Portão')]
    rows = [365, 275, 235, 320, 230, 310]; im, d = page(1500, 150 + sum(rows) + 40, 'Prédios da vila', 'Como cada um muda: fase 1, fase 2 e fase 3'); y = 130
    for (n, label), h in zip(names, rows):
        d.rectangle((30, y, 1470, y + h - 12), (74, 128, 74)); d.text((48, y + 14), label, (255, 255, 255), font(22), stroke_width=3, stroke_fill=(18, 13, 24))
        for k in range(3): a = Image.open(f'{ART}{n}-{k + 1}.png'); im.paste(a, (420 + k * 410 - a.width // 2, y + h - 26 - a.height), a)
        y += h
    return im
def people():
    im, d = page(1500, 1010, 'Vocações novas e elementos', 'Provisórios: adaptei os heróis atuais. Parado, andando e atacando.')
    for r, (n, label) in enumerate((('sacerdote', 'Sacerdote'), ('mago-das-trevas', 'Mago das Trevas'), ('besteiro', 'Besteiro'))):
        y = 130 + r * 230; d.rectangle((30, y, 1470, y + 215), (74, 128, 74)); d.text((48, y + 14), label, (255, 255, 255), font(22), stroke_width=3, stroke_fill=(18, 13, 24)); a = Image.open(f'{NEW}{n}.png').convert('RGBA'); w = a.width // 10
        for c, k in enumerate((0, 3, 5, 8, 9)): f = a.crop((k * w, 0, k * w + w, a.height)).resize((w * 2, a.height * 2), 0); im.paste(f, (400 + c * 215 - w, y + 206 - f.height), f)
    for c, (n, label) in enumerate((('fisico', 'Físico'), ('fogo', 'Fogo'), ('raio', 'Raio'), ('gelo', 'Gelo'), ('luz', 'Luz'), ('terra', 'Terra'), ('trevas', 'Trevas'))):
        a = Image.open(f'{NEW}elemento-{n}.png').resize((96, 96), 0); x = 80 + c * 200; im.paste(a, (x, 840), a); d.text((x + 48, 948), label, (241, 230, 203), font(20), anchor='ma')
    return im
village().convert('RGB').save('exemplos-vila-1-mapa.png'); buildings().convert('RGB').save('exemplos-vila-2-predios.png'); people().convert('RGB').save('exemplos-vila-3-vocacoes.png')
