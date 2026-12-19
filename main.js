'use strict'
const $=s=>document.querySelector(s),root=$('#root')
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const btn=(a,s,p={},alt='')=>'<button class="'+alt+'" data-a="'+a+'" data-p="'+esc(JSON.stringify(p))+'">'+esc(s)+'</button>'
const inp=(k,l,v='',type='text')=>'<label>'+esc(l)+'<input name="'+k+'" type="'+type+'" value="'+esc(v)+'"></label>'
const sel=(k,l,opts,v)=>'<label>'+esc(l)+'<select name="'+k+'">'+opts.map((s,i)=>'<option value="'+i+'" '+(i===Number(v)?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>'
const chk=(k,l,v=false)=>'<label class="check"><input name="'+k+'" type="checkbox" '+(v?'checked':'')+'>'+esc(l)+'</label>'
const row=(...xs)=>'<div class="row">'+xs.join('')+'</div>',panel=(s,...xs)=>'<section><h2>'+esc(s)+'</h2>'+xs.join('')+'</section>'
const tag=s=>'<em>'+esc(s)+'</em>',block=(...xs)=>'<article>'+xs.join('')+'</article>',note=s=>'<p>'+esc(s)+'</p>',bold=s=>'<strong>'+esc(s)+'</strong>'
const grid=(l,r)=>'<div class="grid"><div>'+l+'</div><div>'+r+'</div></div>'
const fold=(s,b)=>'<details><summary>'+esc(s)+'</summary>'+b+'</details>',time=t=>new Date(t).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})
let state,local={},busy=false,last='',token=sessionStorage.tuntun||'',actions={},ready=false
let offline=false
const jumpTo=(node,focus=false)=>{
 if(!node)return
 if(focus){node.tabIndex=-1;node.focus({preventScroll:true})}
 node.scrollIntoView({block:'start'})
}
function notify(s){
 const bar=$('#notice')
 bar.textContent=s
 if(token&&/请同步|点「同步」|连接中断/.test(s))bar.insertAdjacentHTML('beforeend',btn('sync','立即同步'))
}
const tip=s=>'<p class="next">'+esc(s)+'</p>'
const pendingKey='steps-r3-'+location.port
async function call(op,p={}){
 const mutation=!['register','login','guest','logout','state'].includes(op)&&!p.mid
 const mid=crypto.randomUUID()
 let id=mid
 if(mutation){
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([token,op,p]))))).join('-')
  const previous=JSON.parse(sessionStorage.getItem(pendingKey)||'{}')
  id=previous[digest]||mid;previous[digest]=id
  sessionStorage.setItem(pendingKey,JSON.stringify(previous))
  try{return await request(op,p,id)}
  finally{if(!offline){delete previous[digest];sessionStorage.setItem(pendingKey,JSON.stringify(previous))}}
 }
 return request(op,p,id)
}
async function request(op,p,mid){
 const controller=new AbortController(),alarm=setTimeout(()=>controller.abort(),10000)
 let a
 try{
  const r=await fetch('/api',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json','X-Tuntun-Session':token},body:JSON.stringify({op,mid,...p})})
  a=await r.json()
  if(offline){offline=false;notify('连接已恢复。请先核对进度，再决定是否重试。')}
 }catch{
  offline=true
  if(!token)throw Error('连接中断，请检查本机服务后重试。如已创建成功，请选择登录。')
  throw Error('连接中断。请保留此页，恢复后同步核对。同样内容再次提交会沿用原编号。')
 }finally{clearTimeout(alarm)}
 if(a.error)throw Object.assign(Error(a.error),{fields:a.fields});return a
}
function draftKey(u=state.u){return 'r3-form-'+location.port+'-'+u}

function fieldKey(x){return x.closest('[data-form]')?.dataset.form+':'+x.name}
function remember(){
 if(!state)return
 const data=JSON.parse(sessionStorage.getItem(draftKey())||'{}').data||{}
 for(const x of root.querySelectorAll('[data-form] [name]')){
  if(x.type==='checkbox'||x.type==='password')continue
  if(x.dataset.dirty)data[fieldKey(x)]=x.value
  else delete data[fieldKey(x)]
 }
 sessionStorage.setItem(draftKey(),JSON.stringify({data,local}))
}
function restore(){
 const saved=JSON.parse(sessionStorage.getItem(draftKey())||'{}')
 for(const x of root.querySelectorAll('[data-form] [name]')){
  const v=saved.data?.[fieldKey(x)]
  if(v!==undefined&&x.type!=='checkbox'&&x.type!=='password'){x.value=v;x.dataset.dirty='1'}
 }
}
function render(){
 const {u,users}=state
 $('#me').innerHTML=row(tag(users[u]+(state.guest?' · 临时':'')),btn('sync','同步',{},'soft'),btn('logout','退出',{},'plain'))
 root.innerHTML=guide(state)+screenView(state)
 restore();ready=true;afterRender()
}
async function load(force=false){
 if(!token){
  $('#me').innerHTML='<span>私人手记</span>'
  root.innerHTML=entrance();trial()
  ready=true
  return
 }
 const next=await call('state'),key=JSON.stringify(next)
 if(force||key!==last){
  if(!force&&root.querySelector('input:focus,select:focus,[data-dirty],#share img,details[open],[aria-invalid=true]')){
   notify('有新进度。点「同步」保留文字并刷新，勾选项需重新确认。');return
  }
  if(!state)local=JSON.parse(sessionStorage.getItem(draftKey(next.u))||'{}').local||{}
  state=next;last=key;render()
 }
}
let errIndex=0
function clearIssue(x){
 if(!x)return
 document.getElementById(x.getAttribute('aria-describedby'))?.remove()
 x.removeAttribute('aria-invalid');x.removeAttribute('aria-describedby')
}
function fields(box){
 const p={}
 if(box)for(const x of box.querySelectorAll('[name]')){
  if(x.closest('[data-form]')===box)p[x.name]=x.type==='checkbox'?x.checked:x.value
 }
 return p
}
function mark(box,errors,button){
 if(!box||!errors)return false
 box.querySelectorAll('[aria-invalid]').forEach(clearIssue)
 let first,count=0
 for(const x of box.querySelectorAll('[name]')){
   if(!errors[x.name])continue
   clearIssue(x)
   const info=document.createElement('small')
   info.id='issue'+(++errIndex);info.className='issue';info.textContent=errors[x.name]
   const label=x.closest('label')
   if(label.classList.contains('check'))label.after(info)
   else label.append(info)
   x.setAttribute('aria-invalid','true');x.setAttribute('aria-describedby',info.id)
   first??=x;count++
 }
 if(!first)return false
 for(let el=first.parentElement;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true
 notify('有 '+count+' 处需要修改。'+(/同步/.test(errors[first.name])?errors[first.name]:'请按下方提示修正。'))
 first.focus({preventScroll:true});first.scrollIntoView({block:'center'})
 return true
}
root.oninput=e=>{
 const x=e.target,box=x.closest('[data-form]')
 if(!box||!x.name)return
 box.querySelector('.submission')?.remove()
 const op=box.dataset.op||box.querySelector('button[data-a]')?.dataset.a
 const p=fields(box)
 if(state){x.dataset.dirty='1';onEdit(x);remember()}
 else trial()
 const issues=Rules.errors(op,p,{name:state?.users[state.u],chat:findByBox(box)})
 for(const name of [x.name,...(x.name==='pin'?['repeat']:x.name==='date'||x.name==='points'?['when']:[])]){
  if(!issues[name])clearIssue(box.querySelector('[name="'+name+'"]'))
 }
 const count=root.querySelectorAll('[aria-invalid]').length
 if($('#notice').textContent.includes('需要修改'))notify(count?'还有 '+count+' 处需要修改。':'')
}
function findByBox(box){return state?.chats.find(c=>box?.dataset.form.endsWith(c.id+'-'+c.seq))}
root.onkeydown=e=>{
 if(e.key==='Enter'&&e.target.matches('input:not([type=checkbox])')&&!state){
  e.preventDefault();e.target.closest('[data-form]').querySelector('[data-submit]').click()
 }
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-a]');if(!b)return
 if(busy){if(window.polling){await window.polling;if(b.isConnected)b.click()}return}
 busy=true
 const a=b.dataset.a,p=JSON.parse(b.dataset.p),box=b.closest('[data-form]')
 Object.assign(p,fields(box))
 try{
  notify('')
  if(a==='switch'){
   const name=$('[name=name]')?.value||''
   root.innerHTML=entrance(p.mode,name);trial();$('[name=name]')?.focus();return
  }
  if(a==='login'||a==='guest'||a==='register'){
   if(a==='guest')Rules.verify(Rules.errors(a,p))
   sessionStorage.tuntun=token=(await call(a,p)).token
   history.replaceState(null,'',location.pathname);root.replaceChildren();notify(a==='register'?'专属豚豚已创建。填写对方的豚豚名，发起第一次协商。':a==='guest'?'临时豚豚已创建。退出或会话到期后无法找回。':'已登录，可以继续处理待办。')
  }else if(a==='logout'){
   await call('logout');sessionStorage.removeItem(draftKey());clearSession()
  }else if(a!=='sync'){
   if(await actions[a](p,b)===false)return
   if(box)for(const x of box.querySelectorAll('[data-dirty]'))delete x.dataset.dirty
   remember()
  }
  await load(true)
  if(['register','guest','login','logout'].includes(a)){window.scrollTo(0,0);return}
  if(a==='sync'){notify('已同步。请重新核对勾选项。');return}
  const target=destination(a,p)
  if(target)jumpTo(root.querySelector(target),true)
 }catch(err){
  if(err.message.includes('重新登录')){clearSession();await load();notify(err.message)}
  else if(!mark(box,err.fields,b)){
    notify(err.message)
    if(box){
      box.querySelector('.submission')?.remove()
      const info=document.createElement('p');info.className='issue submission';info.textContent=err.message
      b.after(info)
    }
  }
 }
 finally{busy=false}
})
function clearSession(){sessionStorage.removeItem(pendingKey);token='';state=null;last='';ready=false;local={};sessionStorage.removeItem('tuntun')}
async function refresh(){
 if(busy)return;busy=true
 try{if(token||!ready)await load(!ready)}
 catch(e){
  if(e.message.includes('重新登录')){clearSession();root.replaceChildren();$('#me').replaceChildren();await load();notify('会话已结束，请重新登录。')}
  else notify('连接中断，请检查本机服务。恢复后会自动同步。')
 }
 finally{busy=false}
}
window.addEventListener('load',()=>{refresh();setInterval(()=>{if((token||!ready)&&!busy){window.polling=refresh().finally(()=>window.polling=null)}},1600)})
