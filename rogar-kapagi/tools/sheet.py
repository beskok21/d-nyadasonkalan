import sys,glob
from PIL import Image
fs=sys.argv[2:]; out=sys.argv[1]; n=len(fs); cols=min(6,n); rows=(n+cols-1)//cols; w,h=270,480
S=Image.new('RGB',(cols*w,rows*h),'#222')
for i,f in enumerate(fs): S.paste(Image.open(f).convert('RGB').resize((w,h)),((i%cols)*w,(i//cols)*h))
S.save(out)
