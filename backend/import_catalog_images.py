"""Import model reference images into the local catalogue; no database writes.
Use only images you have permission to use. Apple reference retrieval is opt-in.
Unmatched models retain the labelled illustration; no cross-model substitution.
"""
import argparse
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin,urlparse
from urllib.request import Request,urlopen
from io import BytesIO
import json,re,unicodedata
from PIL import Image,ImageOps

BACKEND=Path(__file__).resolve().parent
ASSETS=BACKEND.parent/'frontend/web/assets'
MODELS=json.loads((BACKEND/'app/catalog_data.json').read_text(encoding='utf-8'))['models']
MARK='// Local reference image manifest; populated by import_catalog_images.py.'
APPLE='https://support.apple.com/en-us/'
PAGES={'Smartphones':'108044','Tablets':'108043','Smartwatches':'108056','Audio & Headphones':'109525'}
HOSTS={'support.apple.com','cdsassets.apple.com','support.apple.com','www.apple.com','store.storeimages.cdn-apple.com','www.apple.com.cn'}

def page_for(m):
    i=m['id'];category=m['category']
    if i.startswith('homepod'):return APPLE+'101609'
    for prefix,page in [('mba-','102869'),('mbp-','108052'),('mac-mini','102852'),('imac-','108054'),('mac-studio','102231'),('mac-pro','102887')]:
        if i.startswith(prefix):return APPLE+page
    return APPLE+PAGES[category] if category in PAGES else m['source']


def norm(s):
    return re.sub(r'[^a-z0-9]+','',unicodedata.normalize('NFKC',s).lower())


def aliases(m):
    name=m['name']; i=m['id']; names=[name]
    # Exact known alternative headings only; never use loose substring matches.
    extra={'mba-m3-13':['MacBook Air (13-inch, M3, 2024)'],'mba-m3-15':['MacBook Air (15-inch, M3, 2024)'],
    'mbp-m4pro-14':['MacBook Pro (14-inch, 2024, M4 Pro or M4 Max)'],'mbp-m4pro-16':['MacBook Pro (16-inch, 2024)'],
    'mac-mini-m4':['Mac mini (2024)'],'imac-m4':['iMac (24-inch, 2024, Four ports)','iMac (24-inch, 2024, Two ports)'],
    'mac-studio-m4max':['Mac Studio (2025)'],'mac-pro-m2ultra':['Mac Pro (2023)'],
    'watch-s10-42':['Apple Watch Series 10'],'watch-s10-46':['Apple Watch Series 10'],
    'watch-se2-40':['Apple Watch SE (2nd generation)'],'watch-se2-44':['Apple Watch SE (2nd generation)'],
    'airpods-4-anc':['AirPods 4 (ANC)'],'airpods-pro2-usbc':['AirPods Pro 2 with MagSafe Charging Case (USB-C)'],
    'airpods-max-usbc':['AirPods Max (USB-C)'],'homepod-2':['HomePod (2nd generation)']}
    return {norm(n) for n in names+extra.get(i,[])}


class Sections(HTMLParser):
    def __init__(self):super().__init__(convert_charrefs=True);self.head=None;self.heading='';self.current='';self.images={}
    def handle_starttag(self,tag,attrs):
        if tag in {'h1','h2','h3','h4','h5'}:self.head=tag;self.heading=''
        if tag=='img' and self.current:
            a=dict(attrs);src=a.get('data-src') or a.get('src') or '';self.images.setdefault(self.current,[]).append(src)
    def handle_data(self,data):
        if self.head:self.heading+=data
    def handle_endtag(self,tag):
        if tag==self.head:self.current=norm(self.heading);self.head=None


def fetch(url,limit):
    def allowed(u):
        p=urlparse(u);return p.scheme=='https' and p.hostname in HOSTS and not p.username and not p.password
    if not allowed(url):raise ValueError('Unapproved source host')
    with urlopen(Request(url,headers={'User-Agent':'Mozilla/5.0 (SecondLife educational catalogue)'}),timeout=15) as response:
        if not allowed(response.geturl()):raise ValueError('Unexpected redirect host')
        data=response.read(limit+1)
        if len(data)>limit:raise ValueError('Source too large')
        return data


def convert(data,destination):
    with Image.open(BytesIO(data)) as img:
        if img.width<100 or img.height<100:raise ValueError('Image too small')
        img=ImageOps.exif_transpose(img).convert('RGBA');img.thumbnail((720,720))
        background=Image.new('RGB',img.size,'white');background.paste(img,mask=img.getchannel('A'));background.save(destination,'WEBP',quality=84)


def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--apple-reference',action='store_true',help='Fetch model reference images only if authorized to use them.');parser.add_argument('--approved-folder',type=Path,help='Folder containing approved images named by catalogue model id and sources.json.');a=parser.parse_args()
    if not a.apple_reference and not a.approved_folder:print('No image retrieval requested. Use --apple-reference only with permission, or --approved-folder.');return
    out=ASSETS/'catalog-images';out.mkdir(exist_ok=True);manifest_path=out/'sources.json'
    manifest=json.loads(manifest_path.read_text(encoding='utf-8')) if manifest_path.exists() else {}; pages={}
    if a.approved_folder:
        local=json.loads((a.approved_folder/'sources.json').read_text(encoding='utf-8'))
        for m in MODELS:
            i=m['id'];record=local.get(i)
            if not isinstance(record,dict):continue
            for key,r in [('model',record.get('model'))]+list((record.get('colors') or {}).items()):
                if not isinstance(r,dict) or (key!='model' and key not in m['colors']):continue
                file=r.get('file',''); source=r.get('source',''); permission=r.get('permission','')
                if Path(file).name!=file or not file or not source or not permission:raise ValueError('Local image needs safe filename, source and permission')
                name=i+('' if key=='model' else '-'+norm(key))+'.webp';convert((a.approved_folder/file).read_bytes(),out/name)
                entry=dict(file=name,source=source,permission=permission)
                if key=='model':manifest.setdefault(i,{})['model']=entry
                else:manifest.setdefault(i,{}).setdefault('colors',{})[key]=entry
    if a.apple_reference:
        for m in MODELS:
            i=m['id'];page=page_for(m)
            if manifest.get(i,{}).get('model'):continue
            try:
                if page not in pages:
                    pages[page]=None
                    html=fetch(page,8_000_000).decode('utf-8','replace');parsed=Sections();parsed.feed(html);pages[page]=parsed.images
                matches=pages[page] or {}; candidates=[urljoin(page,src) for heading,srcs in matches.items() if heading in aliases(m) for src in srcs if src]
                # Only an unambiguous exact-heading image is accepted.
                candidates=list(dict.fromkeys(u for u in candidates if urlparse(u).hostname=='cdsassets.apple.com'))
                if len(candidates)!=1: print('UNMATCHED:',i);continue
                name=i+'.webp';convert(fetch(candidates[0],12_000_000),out/name);manifest.setdefault(i,{})['model']=dict(file=name,source=candidates[0],page=page,permission='User must verify reuse rights');print('IMPORTED:',i)
            except Exception as exc:print('UNAVAILABLE:',i,type(exc).__name__)
    # Keep only valid known models and actual local images; no external hotlinks.
    clean={}
    for m in MODELS:
        i=m['id'];entry=manifest.get(i,{})
        model=entry.get('model');colors=entry.get('colors',{});r={}
        if model and (out/model['file']).is_file():r['model']=model
        if colors:r['colors']={k:v for k,v in colors.items() if k in m['colors'] and (out/v['file']).is_file()}
        if r:clean[i]=r
    manifest_path.write_text(json.dumps(clean,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    js=ASSETS/'catalog-data.js';base=js.read_text(encoding='utf-8').split(MARK)[0];js.write_text(base+MARK+'\ncatalogData.images = '+json.dumps(clean,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
    count=sum('model' in v for v in clean.values());print(f'REFERENCE IMAGE IMPORT: {count}/{len(MODELS)} models with local model images. Unmatched entries keep labelled illustrations.')
    print('Sources:',manifest_path)

if __name__=='__main__':main()
