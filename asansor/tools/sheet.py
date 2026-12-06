import sys
from PIL import Image, ImageDraw
out=sys.argv[1]; files=sys.argv[2:]; w,h=270,480; cols=min(len(files),6); rows=(len(files)+cols-1)//cols
S=Image.new('RGB',(cols*w,rows*h),(20,20,20))
for i,f in enumerate(files):
    im=Image.open(f).convert('RGB').resize((w,h)); S.paste(im,((i%cols)*w,(i//cols)*h)); ImageDraw.Draw(S).text(((i%cols)*w+4,(i//cols)*h+4),f.split('_')[-1][:-4],fill=(255,255,0))
S.save(out)
