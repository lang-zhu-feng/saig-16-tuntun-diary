'use strict'
const phrase=require('./voice.js')
module.exports=({tables,get,put,all,check,uid,accounts})=>{
 tables('profiles chats messages journals exports inbox')
 const R=require('./rules.js'),styles=R.styles
 const date=t=>new Date(t+8*3600000).toISOString().slice(0,10)
 const profile=u=>get('profiles',u)||{style:0,v:0}
 const status={请求:'等待回应',再提议:'等待回应',回应:'待主人确认',改约:'待主人确认',确认:'已约定，待履行',收妥:'已完成',取消:'已取消',拒绝:'对方拒绝'}
 const stage=(s,other)=>other?({'等待回应':'待我回应','待主人确认':'等对方确认','对方拒绝':'我已拒绝'}[s]||s):s
 const category=s=>({'已完成':'done','对方拒绝':'declined','我已拒绝':'declined','已取消':'cancelled'}[s]||'open')
 function next(s,other,dual){
   if(s==='等待回应')return other?'回应提议':dual?'等对方回应':'查看历史'
   if(s==='待主人确认')return other?'等对方确认':'核对约定'
   if(s==='已约定，待履行')return other?'交接后等对方收妥':'交接后确认收妥'
   return ''
 }
 const journalText=(s,m,other=false)=>{
   const terms=(m.date?m.date+' ':'')+m.at+'，'+m.points+' 虚拟积分'
   const versions={
    请求:['我发出提议','我替你礼貌地问了问','我替你发出邀请啦'],
    改约:['对方建议改约','对方想换个安排，等你决定','对方提了个新方案，等你点头'],
    拒绝:['对方拒绝，本次结束','对方没法帮忙，这次没约成','对方这次没法帮忙，没约成'],
    回应:['对方愿意，待你确认','对方愿意帮忙，等你确认','有人愿意帮忙啦，等你点头'],
    再提议:['我转达了你的新提议','我把你想改的安排转达过去了','我带着你的新方案又问了一次'],
    确认:['你已确认约定，待履行','你确认了安排，等交接后再报平安','你拍板啦，还差最后的交接'],
    收妥:['你确认收妥，本次完成','你确认收到，我把这件事记为完成了','你确认收到了，这件事圆满完成'],
    取消:['你已取消','按你的意思，我取消了这次请求','按你的意思，这次先取消啦']
   }
   if(other)Object.assign(versions,{
    请求:['收到对方提议','对方来问你是否方便帮忙','有新邀请啦'],
    再提议:['对方重新提议','对方想再商量一下','对方带来了新提议'],
    回应:['我已同意，等对方确认','我转达了你的同意，等对方确认','你愿意帮忙啦，等对方点头'],
    改约:['我提出改约','我替你问了能否调整安排','我替你发出新方案啦'],
    拒绝:['你已拒绝','我替你婉拒了这次邀请','这次我帮你回绝啦'],
    确认:['对方已确认，待交接','对方已确认，记得按约交接','对方点头啦，接下来去交接'],
    收妥:['对方确认收妥，本次完成','对方已经收到了，谢谢你的帮助','对方收到啦，互助完成'],
    取消:['对方取消了请求','对方取消了这次安排','对方取消啦，这次不用去啦']
   })
   const detail=['请求','改约','回应','确认','再提议'].includes(m.op)?' · '+terms:''
   return ['','小伙伴，','嘿，'][s]+versions[m.op][s]+detail+['。','。','！'][s]
 }

 function diary(o,messages,other){
   const style=other?o.peer:o.style
   const lines=messages.map(m=>{
     const text=journalText(style,m,other)
     return {ref:m.id,seq:m.seq,text,privateText:(m.seq===1?o.title+' · '+o.place+'　':'')+text}
   })
   return {lines,state:stage(o.state,other),updated:messages.at(-1).t}
 }
 function daily(chats,t){
   const today=date(t),days=new Map([[today,[]]])
   for(const o of chats){
    const groups=new Map()
    for(const m of o.messages){
     const d=date(m.t)
     if(!groups.has(d))groups.set(d,[])
     groups.get(d).push(m)
    }
    for(const [d,messages] of groups){
     if(!days.has(d))days.set(d,[])
     const m=messages.at(-1),state=stage(status[m.op],o.other)
     days.get(d).push({id:o.id,seq:m.seq,at:m.t,first:messages[0].seq,state,category:category(state),
       sent:messages.filter(x=>!x.who).length,changes:messages.filter(x=>['改约','再提议'].includes(x.op)).length})
    }
   }
   const data=Array.from(days,([day,items])=>{
     items.sort((a,b)=>b.at-a.at)
     const count=k=>items.filter(v=>v.category===k).length
     const sum=k=>items.reduce((n,v)=>n+v[k],0)
     return {day,items,sent:sum('sent'),changes:sum('changes'),done:count('done'),declined:count('declined'),
       cancelled:count('cancelled'),open:count('open'),
       pending:items.filter(x=>['待主人确认','待我回应'].includes(x.state)).length,
       waiting:items.filter(x=>['等待回应','等对方确认'].includes(x.state)).length,
       agreed:items.filter(x=>x.state==='已约定，待履行').length}
   }).sort((a,b)=>b.day.localeCompare(a.day))
   return {today,days:data}
 }
 const fit=p=>({date:p.date,when:p.when,points:Number(p.points)})
 function conflict(e,terms,parties,except){
   if(e.date||e.when)return
   const busy=all('chats').some(c=>c.id!==except&&c.state==='已约定，待履行'&&
     c.date===terms.date&&c.when===terms.when&&parties.some(id=>id===c.u||id===c.to))
   if(busy)e.when='该时刻已有约定，请换个时间再提议'
 }
 function read(u,id,seq,t){
   for(const n of all('inbox'))if(n.to===u&&n.chat===id&&n.seq<=seq&&!n.readAt)put('inbox',n.id,{...n,readAt:t})
 }
 function act(u,p,t){
   const mine=profile(u)
   if(p.op==='set'){
     R.verify(R.errors('set',p));check(p.version===mine.v,'性格已在其他窗口更新，请同步后重试')
     put('profiles',u,{style:Number(p.style),v:mine.v+1});return
   }
   if(p.op==='exportDay'){
     const d=view(u,t).days.find(x=>x.day===p.day)
     check(d?.items.length&&p.version===d.items.map(x=>x.id+'-'+x.seq).join(','),'当天日记发生变化，请同步后再保存')
     put('exports',uid(),{u,t,day:d.day,version:p.version});return
   }
   let o=get('chats',p.id)
   if(p.op==='start'){
     const me=accounts.byId(u),e=R.errors('start',p,{now:t,name:me.name})
     const target=accounts.lookup(p.recipient,t)
     if(!e.recipient&&!target)e.recipient='未找到对方，请核对豚豚名并确认对方已在本机创建'
     if(p.style!==undefined&&p.style!==mine.style)e.style='请先保存新性格，再核对安排'
     if(p.version!==mine.v)e.style='性格已更新，请同步后重新核对'
     if(target)conflict(e,p,[u,target.id])
     R.verify(e)
     const peer=profile(target.id)
     o={id:uid(),u,to:target.id,style:mine.style,v:mine.v,peer:peer.style,peerV:peer.v,
       title:R.clean(p.title),point:p.point,place:R.points.find(x=>x[0]===p.point)[1],...fit(p),state:'等待回应',seq:0}
   }
   const other=o?.to===u,dual=o?.to!=null
   check(o?.u===u||other,'你没有这个事项的权限，请登录参与协商的账号')
   if(p.op==='read'){
     check(Number.isInteger(p.seq)&&p.seq<=o.seq)
     read(u,o.id,p.seq,t);return
   }
   check(p.op==='start'||o.seq===p.seq,'对话已更新，请同步并重新核对')
   if(p.op==='export'){put('exports',uid(),{u,t,id:o.id,seq:o.seq});return}
   const reply=['decline','yes','change'].includes(p.op)
   check(dual,'旧版个人记录仅可查阅和导出')
   check(reply===other,'你无权替另一方操作，请由对方登录处理')
   if(['change','counter','yes','confirm'].includes(p.op)){
     const e=R.errors(p.op,p,{now:t,chat:o}),editing=['change','counter'].includes(p.op)
     const terms=editing?p:o
     if(!editing&&o.date&&Date.parse(o.date+'T'+o.when+':00+08:00')<=t)e.agree='约定时刻已过，请展开下方修改安排'
     conflict(e,terms,[o.u,o.to],o.id)
     if(!editing&&e.when){e.agree=e.when;delete e.when}
     R.verify(e)
   }
   let op
   if(p.op==='start')op='请求'
   else if(p.op==='cancel'&&['待主人确认','等待回应','已约定，待履行'].includes(o.state))op='取消'
   else if(o.state==='等待回应'&&reply){
     if(p.op!=='decline'&&dual)check(p.agree===true,'请核对安排并勾选同意')
     op={decline:'拒绝',change:'改约',yes:'回应'}[p.op]
   }else if(o.state==='待主人确认'&&['confirm','counter'].includes(p.op)){
     check(p.agree===true,'请核对新条件后再确认')
     op=p.op==='confirm'?'确认':'再提议'
   }else if(o.state==='已约定，待履行'&&p.op==='done')op='收妥'
   else check(false,'进度已变化，请同步后重试')
   if(op==='改约'||op==='再提议'){
     const terms=fit(p)
     
     Object.assign(o,terms)
   }
   o.state=status[op]
   const style=reply?o.peer:o.style
   const m={id:uid(),seq:++o.seq,chat:o.id,who:Number(reply),t,op,style,date:o.date,at:o.when,points:o.points,text:phrase(style,op,o)}
   m.share=journalText(0,m)
   put('messages',m.id,m)
   put('chats',o.id,o)
   const messages=all('messages').filter(m=>m.chat===o.id).reverse()
   put('journals',o.id,diary(o,messages,false))
   if(dual){
     put('journals',o.id+':peer',diary(o,messages,true))
     read(u,o.id,o.seq-1,t)
     put('inbox',m.id,{id:m.id,chat:o.id,seq:m.seq,to:other?o.u:o.to,from:u,t,op,readAt:null})
   }
   return {id:o.id}
 }
 function view(u,t=Date.now()){
   const own=all('chats').filter(o=>o.u===u||o.to===u),byId=new Map(own.map(o=>[o.id,[]]))
   for(const m of all('messages').reverse())byId.get(m.chat)?.push(m)
   const chats=own.map(o=>{
     const other=o.to===u,dual=o.to!=null,action=dual?next(o.state,other,dual):''
     const messages=byId.get(o.id)
     const mine=diary(o,messages,other)
     return {id:o.id,person:other?o.u:o.to,date:o.date,title:o.title,point:o.point,place:o.place,when:o.when,points:o.points,seq:o.seq,other,dual,
       style:other?o.peer:o.style,state:mine.state,next:action,
       actionable:!!action&&(other?o.state==='等待回应':(!dual||o.state!=='等待回应')),
       messages:messages.map(({share,...m})=>({...m,who:other?1-m.who:m.who})),diary:mine}
   }).sort((a,b)=>b.diary.updated-a.diary.updated)
   const inbox=all('inbox').filter(n=>n.to===u)
   const me=accounts.byId(u),users={[u]:me.name}
   for(const c of chats)if(c.dual)users[c.person]=accounts.byId(c.person)?.name||'同学'
   return {users,guest:!!me.until,styles,profile:profile(u),chats,inbox,...daily(chats,t)}
 }
 return {act,view}
}
