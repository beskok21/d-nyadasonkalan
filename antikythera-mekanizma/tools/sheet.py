import sys,glob
from PIL import Image
fs=sys.argv[2:]; out=sys.argv[1]; w=400; h=711
im=Image.new('RGB',(w*min(len(fs),4),h*((len(fs)+3)//4)))
for i,f in enumerate(fs): im.paste(Image.open(f).convert('RGB').resize((w,h)),((i%4)*w,(i//4)*h))
im.save(out)
