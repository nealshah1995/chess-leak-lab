"""Headless check of public/index.html. Usage: python3 tests/run.py "$(cat tests/steps/ui.json)"
Steps: "js:<expr>", "wait<ms>", "until:<expr>", "shot", "shotfull", "vp:WxH", "sq:#board:e2", or a CSS selector to click.
Needs: pip install playwright && playwright install chromium; cd tests && npm i stockfish@17.1.0 onnxruntime-web@1.31.1 maia3-js@0.2.0 @fontsource-variable/archivo
Env: DARK=1, NOSF17=1, NOFULL=1, MAIA404=1, HOOK=1. All network is mocked; nothing leaves the machine."""
import sys, json, os, time
from playwright.sync_api import sync_playwright
T=os.path.dirname(os.path.abspath(__file__))+'/'; F=T+'fixtures/'; NM=os.environ.get('NM',T+'node_modules/'); H=open(T+'../public/index.html',encoding='utf-8').read(); os.makedirs(T+'shots',exist_ok=True)
if os.environ.get('HOOK'): H=H.replace('const maiaMir=','window.__maia=(...a)=>maiaPredict(...a);const maiaMir=',1); assert 'window.__maia' in H
CNT={}
def handler(route):
    u=route.request.url
    if u.startswith('https://app.test/'): return route.fulfill(body=H,content_type='text/html')
    if 'chess.js' in u: return route.fulfill(path=F+'chess.min.js',content_type='application/javascript')
    if 'fonts.googleapis.com' in u: return route.fulfill(body="@font-face{font-family:'Archivo';font-style:normal;font-weight:100 900;font-stretch:62% 125%;src:url(https://fonts.gstatic.com/n.woff2) format('woff2')}@font-face{font-family:'Archivo';font-style:italic;font-weight:100 900;font-stretch:62% 125%;src:url(https://fonts.gstatic.com/i.woff2) format('woff2')}",content_type='text/css',headers={'Access-Control-Allow-Origin':'*'})
    if 'fonts.gstatic.com' in u: return route.fulfill(path=NM+'@fontsource-variable/archivo/files/archivo-latin-wdth-'+('italic' if u.endswith('i.woff2') else 'normal')+'.woff2',content_type='font/woff2',headers={'Access-Control-Allow-Origin':'*'})
    if 'stockfish@17' in u:
        CNT[u.rsplit('/',1)[-1]]=CNT.get(u.rsplit('/',1)[-1],0)+1
        if u.endswith('.wasm') and (os.environ.get('NOSF17') or (os.environ.get('NOFULL') and '-part-' in u)): return route.abort()
        return route.fulfill(path=NM+'stockfish/src/'+u.rsplit('/',1)[-1],content_type='application/wasm' if u.endswith('.wasm') else 'application/javascript',headers={'Access-Control-Allow-Origin':'*'})
    if 'onnxruntime-web@' in u:
        f=u.rsplit('/',1)[-1].split('?')[0]; CNT[f]=CNT.get(f,0)+1
        return route.fulfill(path=NM+'onnxruntime-web/dist/'+f,content_type='application/wasm' if f.endswith('.wasm') else 'application/javascript',headers={'Access-Control-Allow-Origin':'*'})
    if u.endswith('maia3_5m.onnx'):
        CNT[u.split('/')[2]]=CNT.get(u.split('/')[2],0)+1
        if os.environ.get('MAIA404') and 'jsdelivr' in u: return route.fulfill(status=403,body='too large',headers={'Access-Control-Allow-Origin':'*'})
        return route.fulfill(path=NM+'maia3-js/models/maia3_5m.onnx',content_type='application/octet-stream',headers={'Access-Control-Allow-Origin':'*'})
    if 'stockfish' in u: return route.fulfill(path=F+'sf.js',content_type='application/javascript')
    if 'lichess.org/api/puzzle/next' in u: return route.fulfill(body=json.dumps({"game":{"id":"x","pgn":"e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7"},"puzzle":{"id":"abcde","rating":1420,"initialPly":8,"solution":["g5g2","h1f1","g2e4","c4e2","d4f3"],"themes":["fork"]}}),content_type='application/json',headers={'Access-Control-Allow-Origin':'*'})
    if 'tablebase.lichess.ovh' in u: return route.fulfill(body=json.dumps({"category":"win","dtm":17,"moves":[{"uci":"e1e2","san":"Ke2","category":"loss"}]}),content_type='application/json',headers={'Access-Control-Allow-Origin':'*'})
    if 'games/archives' in u: return route.fulfill(path=F+'archives.json',content_type='application/json',headers={'Access-Control-Allow-Origin':'*'})
    if 'api.chess.com' in u:
        m=u.rsplit('/',2); return route.fulfill(path=F+m[-2]+'-'+m[-1]+'.json',content_type='application/json',headers={'Access-Control-Allow-Origin':'*'})
    return route.abort()
steps=json.loads(sys.argv[1]) if len(sys.argv)>1 else []
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1280,'height':900},color_scheme=('dark' if os.environ.get('DARK') else 'light')); ctx.route('**/*',handler)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append('console:'+m.text) if m.type=='error' else None)
    pg.goto('https://app.test/'); pg.wait_for_timeout(800)
    n=0
    for s in steps:
        if s.startswith('wait'): pg.wait_for_timeout(int(s[4:]))
        elif s.startswith('shot'): n+=1; pg.screenshot(path=f'{T}shots/s{n}.png',full_page=s=='shotfull')
        elif s.startswith('vp:'):
            w,h=s[3:].split('x'); pg.set_viewport_size({'width':int(w),'height':int(h)})
        elif s.startswith('js:'): print('JS>',pg.evaluate(s[3:]))
        elif s.startswith('until:'):
            t0=time.time()
            while time.time()-t0<240 and not pg.evaluate(s[6:]): pg.wait_for_timeout(1000)
        elif s.startswith('sq:'):
            _,sel,sqr=s.split(':')
            pg.locator(sel).scroll_into_view_if_needed(); bb=pg.locator(sel+' cg-board').bounding_box(); flip=pg.evaluate(f"document.querySelector('{sel}').classList.contains('orientation-black')")
            f='abcdefgh'.index(sqr[0]); r=int(sqr[1])-1; sz=bb['width']/8
            x=(7-f if flip else f)*sz+sz/2; y=(r if flip else 7-r)*sz+sz/2
            pg.mouse.click(bb['x']+x,bb['y']+y); pg.wait_for_timeout(120)
        else: pg.click(s)
    print('progress:',pg.inner_text('#progT') if pg.query_selector('#progT') else '')
    print('ERRORS:',errs[:10]); b.close()
print('CNT',json.dumps(CNT))
