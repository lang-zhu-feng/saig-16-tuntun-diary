'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {root,port,host,edition}=require('./config.cjs')
const storage=require('./store.cjs')(root),{run,one,transact}=storage,json=JSON.stringify
const uid=()=>crypto.randomUUID(),hash=x=>crypto.createHash('sha256').update(x).digest('hex')
function check(ok,msg='当前身份或状态不能执行此操作'){if(!ok)throw Object.assign(new Error(msg),{expected:true})}

const accounts=transact(()=>require('./accounts.cjs')(storage,hash))
const app=require('./logic.cjs')({...storage,accounts,check,uid})
function api(p,token){
 const now=Date.now()
 if(['login','register','guest'].includes(p.op))return accounts.sign(p,now)
 const a=one('select who from private_sessions where hash=? and until>?',hash(token),now)
 check(a&&accounts.byId(a.who),'会话已结束，请重新登录')
 const u=a.who
 if(p.op==='logout'){
   const a=accounts.byId(u)
   if(a.until)storage.put('accounts',require('./rules.js').key(a.name),{...a,until:now})
   run('delete from private_sessions where hash=?',hash(token));return {}}
 if(p.op==='state')return {u,...app.view(u,now)}
 check(typeof p.mid==='string'&&/^[a-zA-Z0-9-]{6,80}$/.test(p.mid)&&/^[a-zA-Z]{2,20}$/.test(p.op),'需要合法消息编号和操作')
 const old=one('select * from receipts where mid=?',p.mid),digest=hash(json(p))
 if(old){check(old.who===u&&old.digest===digest,'消息编号已使用');return JSON.parse(old.result)}
 const v=app.act(u,p,now)||{ok:true}
 run('insert into receipts values(?,?,?,?)',p.mid,u,digest,json(v))
 run('insert into audit(at,who,op,mid) values(?,?,?,?)',now,u,p.op,p.mid)
 return v
}
const types={'/rules.js':'rules.js','/places.js':'places.js','/':'index.html','/voice.js':'voice.js','/main.js':'main.js','/ui.js':'ui.js','/style.css':'style.css','/dolphin.svg':'dolphin.svg'}
require('node:http').createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' blob: data:; frame-ancestors 'none'; style-src 'self' 'unsafe-inline'")
 res.setHeader('Content-Type','application/json; charset=utf-8')
 try{
   const h=req.headers.host
   check(['127.0.0.1:'+port,'localhost:'+port].includes(h))
   if(req.method==='GET'){
    if(req.url==='/version')return res.end(json({edition}))
    if(req.url==='/health')return res.end('tuntun16-ready')
    check(Object.hasOwn(types,req.url))
    const f=types[req.url]
    res.setHeader('Content-Type',({html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml'})[f.split('.')[1]]+'; charset=utf-8')
    return res.end(fs.readFileSync(path.join(__dirname,f)))
   }
   check(req.method==='POST'&&req.url==='/api'&&req.headers.origin==='http://'+h&&req.headers['content-type']==='application/json')
   let raw='';req.setEncoding('utf8');for await(const piece of req){raw+=piece;check(raw.length<=24000)}
   const p=JSON.parse(raw)
   res.end(json(transact(()=>api(p,req.headers['x-tuntun-session']||''))))
 }catch(e){if(!e.expected)console.error(e.code||e.name);res.writeHead(400);res.end(json({error:e.expected?e.message:'暂时无法处理，请稍后重试',fields:e.fields}))}
}).listen(port,host,()=>console.log('http://127.0.0.1:'+port))
