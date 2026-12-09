"""Headless check of public/index.html. Usage: python3 tests/run.py "$(cat tests/steps/ui.json)"
Steps: "js:<expr>", "wait<ms>", "until:<expr>", "shot", "shotfull", "vp:WxH", "sq:#board:e2", or a CSS selector to click.
Needs: pip install playwright && playwright install chromium; cd tests && npm i stockfish@17.1.0 onnxruntime-web@1.31.1 maia3-js@0.2.0 @fontsource-variable/archivo
Env: DARK=1, NOSF17=1, NOFULL=1, MAIA404=1, HOOK=1, INJECT=<js> (appended inside the app's script block, to reach its private state when profiling, e.g. INJECT='window.__x={G:()=>G}'), CLOUD=1 (switches accounts on against a fake Firebase; extra steps: "dev:<name>" opens or switches to another device, "mock:uid=<id>" sets who signs in next, "mock:dump" prints what the fake account storage holds; also needs npm i firebase@13.4.0). All network is mocked; nothing leaves the machine."""
import sys, json, os, time
from playwright.sync_api import sync_playwright
T=os.path.dirname(os.path.abspath(__file__))+'/'; F=T+'fixtures/'; NM=os.environ.get('NM',T+'node_modules/'); H=open(T+'../public/index.html',encoding='utf-8').read(); os.makedirs(T+'shots',exist_ok=True)
if os.environ.get('HOOK'): H=H.replace('const maiaMir=','window.__maia=(...a)=>maiaPredict(...a);const maiaMir=',1); assert 'window.__maia' in H
if os.environ.get('INJECT'): _i=H.rfind('\n}\n</script>'); assert _i>0; H=H[:_i]+'\n'+os.environ['INJECT']+H[_i:]
CNT={}
import base64, gzip, re
CLOUD=bool(os.environ.get('CLOUD')); DB={}; MOCK={'uid':'u1','reads':0,'writes':0}
if CLOUD:
    H,nsub=re.subn(r"const FBCFG=(null|\{[^}]*\});","const FBCFG={apiKey:'test-key',authDomain:'cll-test.firebaseapp.com',projectId:'cll-test',appId:'1:1:web:1'};",H,count=1); assert nsub==1
    for x,y in [("M.signInWithPopup(CL.auth,new M.GoogleAuthProvider())","M.signInAnonymously(CL.auth)"),
                ("CL_WAIT=20000","CL_WAIT=1200"),("CL_AN_RUN=150000","CL_AN_RUN=3000"),("CL_AN_IDLE=8000","CL_AN_IDLE=1200")]:
        assert x in H, x
        H=H.replace(x,y)
CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,PATCH,DELETE,OPTIONS'}
def now(): return time.strftime('%Y-%m-%dT%H:%M:%S',time.gmtime())+'.000000Z'
def jwt(uid):
    b=lambda o: base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
    t=int(time.time()); return b({'alg':'none','typ':'JWT'})+'.'+b({'iss':'https://securetoken.google.com/cll-test','aud':'cll-test','user_id':uid,'sub':uid,'iat':t,'auth_time':t,'exp':t+3600,'firebase':{'identities':{},'sign_in_provider':'anonymous'}})+'.x'
def tok_uid(req):
    try:
        t=req.headers.get('authorization','').split(' ')[-1].split('.')[1]; return json.loads(base64.urlsafe_b64decode(t+'=='))['user_id']
    except Exception: return None
def cloud(route):
    req=route.request; u=req.url
    if req.method=='OPTIONS': return route.fulfill(status=204,headers=CORS)
    J=lambda o,st=200: route.fulfill(status=st,body=json.dumps(o),content_type='application/json',headers=CORS)
    body=json.loads(req.post_data or '{}') if req.post_data else {}
    if 'accounts:signUp' in u:
        uid=MOCK['uid']; return J({'kind':'identitytoolkit#SignupNewUserResponse','idToken':jwt(uid),'refreshToken':'r.'+uid,'expiresIn':'3600','localId':uid})
    if 'accounts:lookup' in u:
        uid=json.loads(base64.urlsafe_b64decode(body['idToken'].split('.')[1]+'=='))['user_id']
        return J({'kind':'identitytoolkit#GetAccountInfoResponse','users':[{'localId':uid,'displayName':'Test Player '+uid,'email':uid+'@example.com','lastLoginAt':str(int(time.time()*1000)),'createdAt':'1700000000000','providerUserInfo':[]}]})
    if 'accounts:delete' in u:
        MOCK['deleted']=MOCK.get('deleted',0)+1; return J({'kind':'identitytoolkit#DeleteAccountResponse'})
    if 'securetoken.googleapis.com' in u:
        uid=(body.get('refresh_token') or 'r.u1').split('.',1)[1]; t=jwt(uid)
        return J({'access_token':t,'id_token':t,'expires_in':'3600','token_type':'Bearer','refresh_token':'r.'+uid,'user_id':uid,'project_id':'1'})
    if 'firestore.googleapis.com' in u:
        uid=tok_uid(req)
        if MOCK.get('fail',0)>0:
            MOCK['fail']-=1; return J({'error':{'code':503,'message':'The service is currently unavailable.','status':'UNAVAILABLE'}},503)
        def ok(name): return uid and ('/documents/users/'+uid+'/') in name
        if ':batchGet' in u:
            out=[]
            for n in body.get('documents',[]):
                if not ok(n): return J({'error':{'code':403,'message':'Missing or insufficient permissions.','status':'PERMISSION_DENIED'}},403)
                MOCK['reads']+=1
                if os.environ.get('VERBOSE'): print('  read ',n.split('/documents/')[1],'hit' if n in DB else 'miss')
                out.append({'found':{'name':n,'fields':DB[n],'createTime':now(),'updateTime':now()},'readTime':now()} if n in DB else {'missing':n,'readTime':now()})
            return J(out)
        if ':commit' in u:
            res=[]
            for w in body.get('writes',[]):
                n=w.get('delete') or w['update']['name']
                if not ok(n): return J({'error':{'code':403,'message':'Missing or insufficient permissions.','status':'PERMISSION_DENIED'}},403)
                MOCK['writes']+=1
                if os.environ.get('VERBOSE'): print('  write',n.split('/documents/')[1],'delete' if 'delete' in w else '')
                if 'delete' in w: DB.pop(n,None)
                else:
                    f=w['update'].get('fields',{})
                    if len(json.dumps(f))>1400000: return J({'error':{'code':400,'message':'Document too large','status':'INVALID_ARGUMENT'}},400)
                    if 'updateMask' in w:   # setDoc(..., {merge:true}): only the listed field paths change
                        doc=DB.setdefault(n,{})
                        for path in w['updateMask'].get('fieldPaths',[]):
                            assert '`' not in path, path
                            segs=path.split('.'); src=f; dst=doc; ok=True
                            for sg in segs[:-1]:
                                src=src.get(sg,{}).get('mapValue',{}).get('fields',{}) if ok else {}
                                dst=dst.setdefault(sg,{'mapValue':{'fields':{}}})['mapValue'].setdefault('fields',{})
                            if segs[-1] in src: dst[segs[-1]]=src[segs[-1]]
                            else: dst.pop(segs[-1],None)
                    else: DB[n]=f
                res.append({'updateTime':now()})
            return J({'writeResults':res,'commitTime':now()})
    print('UNMOCKED cloud call',req.method,u[:120]); return route.abort()
def dump():
    out={}
    for n,f in sorted(DB.items()):
        short=n.split('/documents/')[1]; info={}
        if 'b' in f and 'bytesValue' in f['b']:
            raw=gzip.decompress(base64.b64decode(f['b']['bytesValue'])); o=json.loads(raw); info={'gz':len(base64.b64decode(f['b']['bytesValue'])),'raw':len(raw),'keys':len(o)}
            if short.endswith('/s/kv'): info['kv']={k:(v['v'][:200]) for k,v in o.items()}
        elif 'c' in f: info={'chunks':{k:{a:(b.get('integerValue') or b.get('stringValue')) for a,b in v.get('mapValue',{}).get('fields',{}).items()} for k,v in f['c'].get('mapValue',{}).get('fields',{}).items()}}
        out[short]=info
    return {'docs':out,'reads':MOCK['reads'],'writes':MOCK['writes'],'deleted':MOCK.get('deleted',0)}
def handler(route):
    u=route.request.url
    if u.startswith('https://app.test/'): return route.fulfill(body=H,content_type='text/html')
    if 'gstatic.com/firebasejs/' in u:
        f=u.rsplit('/',1)[-1]; CNT[f]=CNT.get(f,0)+1
        return route.fulfill(path=NM+'firebase/'+f,content_type='application/javascript',headers={'Access-Control-Allow-Origin':'*'})
    if CLOUD and ('identitytoolkit.googleapis.com' in u or 'securetoken.googleapis.com' in u or 'firestore.googleapis.com' in u): return cloud(route)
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
    b=p.chromium.launch(); errs=[]; DEV={}
    def device(name):
        if name not in DEV:
            ctx=b.new_context(viewport={'width':1280,'height':900},color_scheme=('dark' if os.environ.get('DARK') else 'light')); ctx.route('**/*',handler)
            q=ctx.new_page(); q.on('pageerror',lambda e:errs.append(name+':'+str(e))); q.on('console',lambda m: errs.append(name+':console:'+m.text) if m.type=='error' else None)
            q.goto('https://app.test/'); q.wait_for_timeout(800); DEV[name]=q
        return DEV[name]
    pg=device('A')
    n=0
    seen=0
    for s in steps:
        if os.environ.get('VERBOSE') and len(errs)>seen: print('  errors before step',repr(s[:70]),':',errs[seen:seen+3]); seen=len(errs)
        if s.startswith('dev:'): pg=device(s[4:]); print('DEV>',s[4:])
        elif s.startswith('mock:uid='): MOCK['uid']=s[9:]
        elif s.startswith('mock:fail='): MOCK['fail']=int(s[10:])
        elif s=='mock:dump': print('MOCK>',json.dumps(dump()))
        elif s=='reload': pg.reload(); pg.wait_for_timeout(800)
        elif s.startswith('wait'): pg.wait_for_timeout(int(s[4:]))
        elif s.startswith('shot'): n+=1; pg.screenshot(path=f'{T}shots/s{n}.png',full_page=s=='shotfull')
        elif s.startswith('vp:'):
            w,h=s[3:].split('x'); pg.set_viewport_size({'width':int(w),'height':int(h)})
        elif s.startswith('js:'):
            try: print('JS>',pg.evaluate(s[3:]))
            except Exception as e: print('JS> (failed: '+str(e).splitlines()[0][:90]+')')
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
