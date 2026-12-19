'use strict'
function entrance(mode='register',name=''){
 const login=mode==='login',guest=mode==='guest'
 const tabs=[['register','创建豚豚'],['login','登录'],['guest','临时使用']].map(([key,title])=>btn('switch',title,{mode:key},mode===key?'active':'plain')).join('')
 const password=(k,label)=>'<label>'+label+'<input name="'+k+'" type="password" autocomplete="'+(login?'current-password':'new-password')+'" placeholder="6 至 32 个字符，不含空格"></label>'
 const data=guest?note('系统分配一个临时豚豚名，可以和同学协商。退出或满 8 小时后无法重进。'):
  '<label>豚豚名<input name="name" value="'+esc(name)+'" autocomplete="username" placeholder="2 至 16 字，不用真实姓名"></label>'+
  password('pin','密码')+(login?'':password('repeat','确认密码'))
 const title=login?'登录我的日记':guest?'使用临时豚豚':'创建我的豚豚'
 return '<section class="cover"><div class="illustration"><div class="stamp">同学互助　/　豚豚手记</div><img src="/dolphin.svg" alt="豚豚"><h1>今天，豚豚替我<br>做了哪些事？</h1>'+note('选一种语气，让豚豚去商量。每个提议、每次改约，都能翻回日记核对。')+'</div>'+
 '<div class="choose"><div class="tabs">'+tabs+'</div><div data-form="auth" data-op="'+mode+'"><h2>'+title+'</h2>'+data+
 (login?note('使用已有豚豚名和密码。旧账号可沿用原数字口令。'):sel('style','说话性格',Rules.styles,0)+'<p id="trial"></p>')+
 '<button class="primary" data-submit data-a="'+mode+'" data-p="{}">'+title+'</button></div>'+note('仅限本机。请使用虚拟身份，不填真实资料。')+'</div></section>'
}
function trial(){
 const t=$('#trial')
 if(t)t.textContent=['我会逐条记录，等你确认。','小伙伴，我会记好每一步，等你慢慢核对。','嘿，每一步我都记好啦，等你点头！'][Number($('[name=style]').value)]
}
const clock=t=>new Date(t+8*3600000).toISOString().slice(11,16)
const eventDay=t=>new Date(t+8*3600000).toISOString().slice(0,10)
const dayView=()=>state.days.find(d=>local.day===d.day)||state.days.find(d=>d.day===state.today)
const findChat=id=>state.chats.find(o=>o.id===id)
const metrics=[['all','协商'],['done','办成'],['declined','拒绝'],['cancelled','取消'],['open','待处理']]
const unread=()=>state.inbox.filter(n=>!n.readAt)
const tasks=()=>state.chats.filter(c=>c.actionable)
const tab=()=>local.tab||'daily'
function guide({u,users,today,days}){
 const d=dayView(),now=d.day===today
 const title=now?'今天的互助手记':d.day+' 手记'
 const short=id=>{const v=Array.from(findChat(id).title);return '「'+(v.length>14?v.slice(0,13).join('')+'…':v.join(''))+'」'}
 const done=d.items.find(i=>i.category==='done'),open=d.items.find(i=>i.category==='open')
 const top=tasks()[0]
 const line=d.items.length?[
   (d.sent?'我替你发了 '+d.sent+' 句话':'我记下了对方的来信')+(d.changes?'，双方提出 '+d.changes+' 次调整':'')+'。',
   done?short(done.id)+(findChat(done.id).other?'已由对方确认收妥。':'已收妥。'):'',
   open?short(open.id)+(now?'':'当天')+open.state+'。':''
 ].join(''):'这一天还没有协商记录。'
 const action=top&&now?btn('nextTask','全部日期 · 待我处理 '+tasks().length+' 件 → '+top.next,{id:top.id},'nudge'):''
 const picks=days.length>1?'<select id="calendar" aria-label="翻阅日期">'+days.map(x=>'<option value="'+x.day+'" '+(d.day===x.day?'selected':'')+'>'+(x.day===today?'今天 · ':'')+x.day+'</option>').join('')+'</select>':'<span>'+d.day+'</span>'
 const bars=metrics.map(([k,name])=>'<button class="metric '+k+(tab()==='daily'&&(local.filter||'all')===k?' active':'')+'" data-a="filter" data-p="'+esc(JSON.stringify({filter:k}))+'">'+name+' <b>'+(k==='all'?d.items.length:d[k])+'</b></button>').join('')
 return '<section class="guide"><div class="hero"><img src="/dolphin.svg" alt=""><div><div class="date">'+picks+'　北京时间</div><h1>'+title+'</h1>'+note(line)+action+'</div></div><div class="heroActions">'+btn('compose','＋ 新提议')+(d.items.length?btn('saveDay','保存当日概览',{},'soft'):'')+'</div><div class="tally">'+bars+'</div></section>'
}
function listView(){
 const d=dayView(),today=d.day===state.today,mode=tab(),filter=local.filter||'all'
 const tabs=[['daily',today?'今天':'当日'],['tasks','待我处理 '+tasks().length],['inbox','消息 '+unread().length]]
 let rows=[],info=''
 if(mode==='daily'){
   info=(today?'同一事项只算一次':'截至当日最后一条消息')+' · '+(metrics.find(x=>x[0]===filter)?.[1]||'协商')
   rows=d.items.filter(i=>filter==='all'||i.category===filter).map(i=>{
     const c=findChat(i.id)
     return {c,t:i.at,day:d.day,status:i.state,desc:today?c.next:''}
   })
 }else if(mode==='tasks'){
   info='所有日期 · 只列轮到你操作的事'
   rows=tasks().map(c=>({c,t:c.diary.updated,status:c.next,desc:c.state}))
 }else{
   info='未读 '+unread().length+' 条 · 打开后标记该事项已读'
   rows=state.inbox.map(n=>({c:findChat(n.chat),t:n.t,status:(n.readAt?'已读':'未读')+' · '+n.op,desc:state.users[n.from],seq:n.seq}))
 }
 const buttons=rows.map(({c,t,day,status,desc,seq})=>{
   const hot=unread().some(n=>n.chat===c.id&&(!seq||seq===n.seq))
   const p=esc(JSON.stringify({id:c.id,day,seq}))
   return '<button class="story-link '+(local.chat===c.id&&!local.compose&&(!seq||seq===(local.message||c.seq))?'current':'')+'" data-a="openStory" data-p="'+p+'"><span>'+(hot?'<i class="dot"></i>':'')+esc(c.title)+'</span><small>'+(day?'':eventDay(t).slice(5)+' ')+clock(t)+'　'+esc(status)+(desc?' · '+esc(desc):'')+'</small></button>'
 }).join('')
 const empty=mode==='tasks'?'暂时没有需要你操作的事。':mode==='inbox'?'还没有收到双人协商通知。':filter==='all'?'填写新提议，让两只豚豚开始商量。':'这一天没有此类记录。'
 return '<section id="activity"><div class="tabs">'+tabs.map(([key,label])=>btn('tab',label,{key},mode===key?'active':'plain')).join('')+'</div>'+note(info)+'<div class="entries">'+(buttons||'<div class="empty">'+empty+'</div>')+'</div>'+
 (mode==='daily'&&filter!=='all'?btn('filter','查看全部协商',{filter:'all'},'plain'):'')+
 (mode!=='tasks'&&!today&&tasks().length?btn('tab','去处理 · '+tasks()[0].next+' →',{key:'tasks'},'soft'):'')+
 (mode!=='inbox'&&unread().length?btn('tab','查看 '+unread().length+' 条未读消息',{key:'inbox'},'soft'):'')+'</section>'
}
const whenFields=(o={})=>row(inp('date','交接日期',o.date||state.today,'date'),inp('when','时间 · 北京时间',o.when||'','time'),inp('points','虚拟积分 · 0 至 50',o.points??0))
const yes=()=>chk('agree','已核对事项、交接方式、日期、时间和积分')
function composer(){
 const {u,users,profile,styles}=state
 const previous=Object.entries(users).filter(([id])=>Number(id)!==u).map(([,s])=>'<option value="'+esc(s)+'"></option>').join('')
 return '<section id="new"><h2>发起同学互助</h2><div data-form="new" data-op="start">'+
 '<div class="row"><label>对方的豚豚名<input list="recent" name="recipient" placeholder="请向同学确认名字"><datalist id="recent">'+previous+'</datalist></label>'+inp('title','请对方帮我')+'</div>'+
 '<small>只发给这位同学。对方可在<a href="/" target="_blank" rel="noopener">独立窗口</a>创建或登录豚豚。</small>'+
 places()+whenFields()+
 '<div data-form="voice" data-op="set" class="voice"><div class="row">'+sel('style','新协商的性格',styles,profile.style)+btn('set','保存性格',{version:profile.v},'soft')+'</div><div id="say"></div><small id="styleState"></small></div>'+
 yes()+btn('start','发出提议',{version:profile.v})+'<small id="sendHint"></small></div></section>'
}
function example(){
 if(!$('#new'))return
 const val=name=>$('#new [name="'+name+'"]').value
 const i=Number(val('style')),style=state.profile.style
 const o=Object.fromEntries(['title','date','points','when'].map(k=>[k,Rules.clean(val(k))||'…']))
 o.place=Rules.points.find(x=>x[0]===val('point'))?.[1]||'待选地点'
 $('#say').innerHTML=val('title').trim()?state.styles.map((s,j)=>'<div class="'+(i===j?'selected':'')+'"><b>'+s+'</b><span>'+esc(phrase(j,'请求',o))+'</span></div>').join(''):note('填入事项后，对照三种说法。')
 $('#styleState').textContent=i===style?'已选'+state.styles[i]+'。原有协商保留开始时的语气。':'请先保存'+state.styles[i]+'，当前仍为'+state.styles[style]+'。'
 $('#sendHint').textContent='请勿填写姓名、联系方式或住址。'
 highlightPoint()
}
function onEdit(x){
 if(x.id==='calendar')return
 const scope=x.closest('[data-form]')
 const agree=scope?.querySelector('[name=agree]')
 if(x.name!=='agree'&&agree)agree.checked=false
 if(x.name==='style')$('#new [name=agree]').checked=false
 example()
}
function afterRender(){
 example()
 if($('#calendar'))$('#calendar').onchange=e=>changeDate(e.target.value)
}
function changeDate(day){
 Object.assign(local,{day:day===state.today?null:day,chat:null,filter:'all',tab:'daily',compose:false})
 remember();render();jumpTo($('.guide'))
}
function screenView(){
 const d=dayView(),filter=local.filter||'all'
 const pool=tab()==='tasks'?tasks():tab()==='inbox'?state.inbox.map(n=>findChat(n.chat)):d.items.filter(i=>filter==='all'||i.category===filter).map(v=>findChat(v.id))
 const c=pool.find(x=>x.id===local.chat)||pool[0]
 const writing=local.compose||(!state.chats.length&&tab()==='daily'&&filter==='all')
 if(c&&!writing)local.chat=c.id
 const content=writing?composer():c?story(c):panel('这一页是空的',note('可翻阅其他日期，或查看跨日待办。'),btn('compose','写个新提议'),btn('tab','查看待办',{key:'tasks'},'soft'))
 return '<div class="layout">'+(writing?'<div id="work">'+content+'</div>':'')+'<aside>'+listView()+'<section class="asideFoot">'+row(bold(state.users[state.u]),tag(state.styles[state.profile.style]))+btn('compose','试说与设置性格',{},'plain')+'</section></aside>'+(!writing?'<div id="work">'+content+'</div>':'')+'</div>'
}
function story(o){
 const p={id:o.id,seq:o.seq},s=o.state,last=o.messages.at(-1),prev=o.messages.at(-2)
 const delta=['改约','再提议'].includes(last.op)&&prev?'<div class="change">原提议 '+(prev.date||'')+' '+prev.at+' · '+prev.points+' 分　→　新提议 '+(last.date||'')+' '+last.at+' · '+last.points+' 分</div>':''
 const selected=dayView(),snapshot=selected.items.find(v=>v.id===o.id)
 const context=tab()==='inbox'&&local.message&&o.messages[local.message-1]?tip('打开的是第 '+local.message+' 条消息 · '+o.messages[local.message-1].op+'，以下为最新状态。'):tab()==='daily'&&snapshot&&selected.day!==state.today?tip(selected.day+' 当天进度 · '+snapshot.state+'　／　最新进度 · '+eventDay(last.t)+' '+s):''
 const person=o.dual?state.users[o.person]:'对方'
 const msgs=o.messages.map(m=>'<div id="m'+m.id+'" class="bubble '+(m.who?'theirs':'ours')+'"><small>#'+m.seq+'　'+eventDay(m.t)+' '+clock(m.t)+'　'+(m.who?esc(person):'我')+' · 豚豚 · '+state.styles[m.style]+'</small>'+note(m.text)+'</div>').join('')
 const respond=s==='待我回应',decide=s==='待主人确认'
 const adjust=respond||decide?fold(respond?'修改日期、时间或积分':'重新提议','<div data-form="offer-'+o.id+'-'+o.seq+'">'+whenFields(o)+yes()+btn(respond?'change':'counter',respond?'建议改约':'提出修改',p)+'</div>'):''
 const instructions={
  '等待回应':'已送到'+person+'的消息里，等对方回应。',
  '待我回应':'请核对条件，选择同意、改约或拒绝。','待主人确认':'你来决定是否约好。交接后还需确认收妥。',
  '等对方确认':'等对方确认，暂时不用交接。','已约定，待履行':o.other?'按约交接后，由对方确认收妥。':'已经约好。实际交接后再确认收妥。'
 }
 const cancel=!o.other&&o.next?fold('取消这次协商',note('取消后不能继续，记录仍可回查。')+btn('cancel','确认取消',p,'warn')):''
 const expired=o.date&&Date.parse(o.date+'T'+o.when+':00+08:00')<=Date.now()
 const due=expired&&(respond||decide)?'<p class="issue">时间已过，请修改安排或结束协商。</p>':''
 const decision=o.next?'<div class="decision">'+bold('下一步 · '+o.next)+note(instructions[s])+due+
 (respond||decide?'<div data-form="accept-'+o.id+'-'+o.seq+'">'+(o.dual||decide?yes():'')+(respond?btn('yes','同意原提议',p)+btn('decline','拒绝提议',p,'warn'):btn('confirm','确认当前约定',p))+'</div>':'')+
 (s==='已约定，待履行'&&!o.other?btn('done','我已收妥，确认完成',p):'')+adjust+cancel+'</div>':''
 const lines=o.diary.lines.map((x,i)=>{
   const m=o.messages[i],d=eventDay(m.t)
   return '<p class="'+(tab()==='inbox'&&local.message===x.seq?'focused':d===selected.day?'':'outside')+'"><a class="ref" href="#m'+x.ref+'">'+d+' '+clock(m.t)+' · #'+x.seq+'</a> '+esc(x.privateText)+'</p>'
 }).join('')
 return '<section id="story">'+row(tag(o.dual?(o.other?'来自':'发给')+person:'个人历史'),tag(state.styles[o.style]),tag(s))+'<h2>'+esc(o.title)+'</h2>'+context+note(o.place+'　·　'+(o.date?o.date+' ':'')+o.when+'　·　'+o.points+ ' 虚拟积分')+delta+decision+
 (o.point&&o.point!=='online'?places(o.point):'')+
 '<div class="paper"><strong>豚豚日记</strong>　<small>点编号核对原话 · 完整经过</small>'+lines+'</div>'+
 '<details id="raw"><summary>查看双方原话 · '+o.seq+' 句</summary><div class="conversation">'+msgs+'</div></details>'+
 '<div id="share">'+note('导出整件事的最新经过。隐藏双方名字、地点、任务原文、具体时刻和积分。')+
 btn('preview','预览图片',p,'soft')+btn('download','保存 PNG',p)+(navigator.share?btn('share','系统分享',p,'soft'):'')+'<div id="image'+o.id+'"></div></div></section>'
}
root.addEventListener('click',e=>{
 const ref=e.target.closest('.ref')
 if(ref){$('#raw').open=true}
})
const destination=a=>['filter','tab'].includes(a)?'#activity':a==='set'?'#say':'#work'
actions.compose=async()=>{local.compose=true}
actions.tab=async p=>Object.assign(local,{tab:p.key,filter:'all',compose:false,chat:null,message:null})
actions.filter=async p=>Object.assign(local,{tab:'daily',filter:p.filter,compose:false,chat:null})
actions.nextTask=async p=>{await actions.openStory(p);local.tab='tasks'}
actions.openStory=async p=>{
 const c=findChat(p.id)
 if(c.dual&&unread().some(n=>n.chat===c.id))await call('read',{id:c.id,seq:c.seq})
 Object.assign(local,{chat:p.id,message:p.seq,compose:false})
}
actions.set=async p=>{await call('set',p);local.compose=true;notify('已保存性格。只影响新协商。')}
for(const op of ['start','change','decline','cancel','confirm','yes','counter','done']){
 actions[op]=async p=>{
   const e=Rules.errors(op,p,{name:state.users[state.u],chat:findChat(p.id)})
   if(op==='start'&&Number($('#new [name=style]').value)!==state.profile.style)e.style='请先保存新性格，再核对安排'
   if(op==='start')p.style=Number($('#new [name=style]').value)
   // 由服务端合并格式、收件人、冲突及权限错误，避免同一表单反复提交。
   let r
   try{r=await call(op,p)}catch(err){
     if(err.fields)err.fields={...e,...err.fields}
     throw err
   }
   Object.assign(local,{day:null,chat:r.id,tab:'daily',filter:'all',compose:false})
   notify(({start:'已发给对方，等待回应。',change:'改约已记录，等发起人决定。',confirm:'约定已确认，等待交接。',decline:'已拒绝，日记已更新。',cancel:'已取消，经过仍可回查。',counter:'已发出新提议。',done:'已收妥，计入今天办成的事。',yes:'已同意，等发起人确认。'})[op])
 }
}
async function picture(p){
 const day=p.day?dayView():null,o=day?null:state.chats.find(c=>c.id===p.id)
 const c=document.createElement('canvas'),g=c.getContext('2d'),font='"Microsoft YaHei UI", sans-serif'
 c.width=960;g.font='31px '+font
 const text=day?[
 '当天共协商 '+day.items.length+' 件，办成 '+day.done+' 件。',
 '拒绝 '+day.declined+' 件，取消 '+day.cancelled+' 件，待处理 '+day.open+' 件。',
 '待处理里，有 '+day.agreed+' 件已约好，仍待交接。',
 '我的豚豚发了 '+day.sent+' 句话，双方提出 '+day.changes+' 次调整。'
 ]:o.messages.map(m=>{
   const event=({请求:'发出互助提议',再提议:'重新提出安排',回应:'同意提议，等发起人确认',拒绝:'拒绝了提议',改约:'建议调整约定',确认:'确认了安排，等待交接',收妥:'确认收妥，互助完成',取消:'取消了这次协商'})[m.op]
   return eventDay(m.t).slice(5)+'  '+['','小伙伴，','嘿，'][o.style]+(m.who?'对方':'我')+event+['。','。','！'][o.style]
 })
 const lines=[]
 for(const [i,line] of text.entries()){
   let s='',num=String(i+1).padStart(2,'0')
   for(const ch of line){if(g.measureText(s+ch).width>664){lines.push({s,num});num='';s=''}s+=ch}
   lines.push({s,num},null)
 }
 c.height=525+lines.length*48
 if(c.height>16000)throw Error('这次协商过长，请改为保存这一天的概览。')
 const colors=[['#e1eef5','#215579'],['#f7e4d9','#9b482f'],['#ffedac','#72531d']][o?.style??0]
 const draw=(txt,x,y,size,color,weight='400')=>{g.fillStyle=color;g.font=weight+' '+size+'px '+font;g.fillText(txt,x,y)}
 const box=(x,y,w,h,r,color)=>{g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 box(0,0,960,c.height,0,colors[0]);box(36,36,888,c.height-72,38,'#fffdf7')
 const im=new Image();im.src='/dolphin.svg';await im.decode();g.drawImage(im,604,56,255,181)
 draw(day?'一天的手记':'校园互助　 /　'+state.styles[o.style],99,118,28,colors[1],'600')
 draw('豚豚日记',94,206,69,'#1c435c','bold')
 draw(day?day.day+'　·　北京时间':eventDay(o.diary.updated)+'　·　北京时间',100,267,26,'#536778')
 box(98,296,760,3,1,colors[0])
 lines.forEach((l,i)=>{if(!l)return
  const y=365+i*48
  if(l.num){box(100,y-35,55,46,14,colors[0]);draw(l.num,111,y-1,24,colors[1],'600')}
  draw(l.s,178,y,31,'#1e3f50')
 })
 box(94,c.height-210,770,76,23,colors[0])
 draw(day?'当天确认完成　'+day.done+' / '+day.items.length+' 件':'进度　·　'+o.state,122,c.height-161,32,colors[1],'bold')
 draw('AI 生成　·　虚拟同学互助　·　仅限第 16 题使用',100,c.height-83,24,'#536778')
 return addSource(await new Promise(r=>c.toBlob(r,'image/png')),crypto.randomUUID())
}
actions.saveDay=async()=>{
 const d=dayView(),p={day:d.day,version:d.items.map(x=>x.id+'-'+x.seq).join(',')}
 const a=document.createElement('a');a.href=URL.createObjectURL(await picture(p))
 try{await call('exportDay',p);a.download='豚豚的一天-'+d.day+'.png';a.click();notify('当天概览已生成，只含日期、件数与状态。')}
 finally{setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
 return false
}
actions.preview=async p=>{const img=new Image();img.src=URL.createObjectURL(await picture(p));await img.decode();$('#image'+p.id).replaceChildren(img);URL.revokeObjectURL(img.src);jumpTo($('#image'+p.id),true);notify('分享图仅含日期、语气和进度。请核对后保存。');return false}
actions.download=async p=>{
 const blob=await picture(p)
 await call('export',p)
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='豚豚日记-'+eventDay(findChat(p.id).diary.updated)+'.png'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);notify('已生成脱敏图片，请检查下载列表。');return false
}
actions.share=async p=>{
 const files=[new File([await picture(p)],'日记.png',{type:'image/png'})]
 if(!navigator.canShare?.({files}))return actions.download(p)
 await call('export',p)
 try{await navigator.share({files});notify('系统分享面板已返回，请自行核对结果。')}
 catch(e){notify(e.name==='AbortError'?'已取消分享':'此设备请使用“保存 PNG”。')}
 return false
}
// 在 IEND 前添加国际文本块。只含虚拟作品 ID 和来源，不含会话内容。
async function addSource(blob,id){
 const bytes=new Uint8Array(await blob.arrayBuffer())
 const enc=new TextEncoder()
 const payload=enc.encode('iTXtAIGC\0\0\0\0\0'+JSON.stringify({Label:'1',ContentProducer:'Tuntun16-Local',ProduceID:id,ReservedCode1:'',ContentPropagator:'Tuntun16-Local',PropagateID:id,ReservedCode2:''}))
 let crc=0xffffffff
 for(const b of payload){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 const u32=n=>{const a=new Uint8Array(4);new DataView(a.buffer).setUint32(0,n);return a}
 return new Blob([bytes.slice(0,-12),u32(payload.length-4),payload,u32(crc^0xffffffff),bytes.slice(-12)],{type:'image/png'})
}
