'use strict'
// 双端共用，不把定位结果作为业务输入。
const Rules=(()=>{
 const points=[
  ['online','线上交接'],
  ['art','武汉美术馆（汉口馆）正门外',30.586528,114.287611,'美术馆'],
  ['metro','江汉路站站厅公共区',30.58208,114.28711,'江汉路站'],
  ['customs','江汉关博物馆正门外',30.57873611,114.29207889,'江汉关'],
  ['bridge','六渡桥站站厅公共区',30.5766694,114.2769611,'六渡桥站']
 ]
 const clean=v=>typeof v==='string'?v.trim().normalize('NFKC'):''
 const key=v=>clean(v).toLowerCase()
 const styles=['简洁','温柔','活泼']
 const validName=v=>/^[\u4e00-\u9fffA-Za-z0-9_-]{2,16}$/.test(clean(v))&&!/\d{7}/.test(clean(v))
 const nameTip='用 2 至 16 个汉字、字母、数字、短横线或下划线，避免连续 7 位数字'
 const beijing=t=>new Date(t+28800000).toISOString()
 function errors(op,p,ctx={}){
   const e={},now=ctx.now??Date.now()
   if(op==='register'||op==='login'){
     if(!validName(p.name))e.name='请填写豚豚名。'+nameTip
     if(typeof p.pin!=='string'||!/^\S{6,32}$/u.test(p.pin))e.pin='请输入 6 至 32 个字符，不含空格'
     if(op==='register'&&(!p.repeat||p.repeat!==p.pin))e.repeat='请再次输入相同的密码'
   }
   if(['register','guest','set'].includes(op)&&![0,1,2,'0','1','2'].includes(p.style))e.style='请选择一种性格'
   if(op==='start'){
     if(!validName(p.recipient))e.recipient='请填对方的豚豚名。'+nameTip
     else if(key(p.recipient)===key(ctx.name))e.recipient='不能发给自己，请填写另一只豚豚的名字'
     const title=clean(p.title)
     if(!title||title.length>120)e.title='请填写 1 至 120 字的互助事项'
     else if(/[\u0000-\u001f<>@]|(?:\d[\s-]*){7}|https?:/i.test(title))e.title='请去掉联系方式、网址、尖括号及长串数字'
     if(!points.some(x=>x[0]===p.point))e.point='请选择线上交接或地图上的公共点'
   }
   if(['start','change','counter'].includes(op)){
     const day=p.date,at=p.when
     if(typeof day!=='string'||!/^[1-9]\d{3}-\d\d-\d\d$/.test(day)||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day)e.date='请选择有效的交接日期'
     else if(day<beijing(now).slice(0,10))e.date='日期已过，请选择今天或以后'
     if(typeof at!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(at))e.when='请填写 00:00 至 23:59 的时间'
     else if(!e.date&&Date.parse(day+'T'+at+':00+08:00')<=now)e.when='时间已过，请改为稍后的北京时间'
     if(!['string','number'].includes(typeof p.points)||!/^\d{1,6}(\.\d{1,2})?$/.test(String(p.points))||Number(p.points)>50)e.points='请填 0 至 50 虚拟积分，最多两位小数'
     const c=ctx.chat
     if(c&&!e.when&&!e.date&&!e.points&&day===c.date&&at===c.when&&Number(p.points)===c.points)e.when='安排未改变，请修改日期、时间或积分，也可直接同意原安排'
   }
   if(['start','yes','change','confirm','counter'].includes(op)&&p.agree!==true)e.agree='请核对本次安排，勾选后再提交'
   return e
 }
 function verify(e){
   if(Object.keys(e).length)throw Object.assign(new Error(Object.values(e).join('。')),{expected:true,fields:e})
 }
 return {points,styles,errors,verify,clean,key,beijing}
})()
if(typeof module!=='undefined')module.exports=Rules
