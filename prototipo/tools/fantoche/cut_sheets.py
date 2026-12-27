import sys,os
sys.path.insert(0,'C:/Users/Igor/Desktop/game/prototipo/tools')
import sprites
from PIL import Image
S='C:/Users/Igor/AppData/Local/Temp/claude/s/798132305264/scratchpad/rig/'
os.makedirs(S,exist_ok=True)
for n in sys.argv[1:]:
    fr=sprites.cut(n)
    for i,f in enumerate(fr):
        Image.fromarray(f,'RGBA').save(f'{S}{n}{i}.png');print(n,i,f.shape)
