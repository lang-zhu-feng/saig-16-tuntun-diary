'use strict'
const crypto=require('node:crypto'),R=require('./rules.js')
module.exports=function accounts({get,put,run,one,all},hash){
 // 保留旧版已经设置口令的主人，未绑定的旧记录不会分配给新账号。
 for(const [id,name] of ['小溪','阿禾'].entries()){
   if(get('locks',id)&&!get('accounts',R.key(name)))put('accounts',R.key(name),{id,name})
 }
 function lookup(name,now){
   const a=get('accounts',R.key(name))
   return a&&(!a.until||a.until>now)?a:null
 }
 function byId(u){return all('accounts').find(a=>a.id===u)}
 function sign(p,now){
   const e=R.errors(p.op,p,{now})
   let name=R.clean(p.name),account=lookup(name,now)
   if(p.op==='guest'){
     do{name='小豚'+crypto.randomBytes(3).toString('hex')}while(get('accounts',R.key(name)))
     account=null
   }else if(p.op==='register'&&get('accounts',R.key(name)))e.name='这个豚豚名已使用，请换一个，或选择登录'
   R.verify(e)
   if(p.op==='login'&&(!account||account.until))R.verify({name:'找不到可登录的豚豚，请核对名字或先创建'})
   const who=account?.id??(one('select max(cast(json_extract(body,\'$.id\') as integer)) as n from accounts').n??1)+1
   const id=account?who:Math.max(2,who)
   const until=now+28800000
   if(p.op!=='guest'){
     const lock=get('locks',id)
     if(account&&!lock)R.verify({name:'该账号不能使用密码登录'})
     if(lock?.until>now)R.verify({pin:'请等待 '+Math.ceil((lock.until-now)/1000)+' 秒再试'})
     const salt=lock?.salt||crypto.randomBytes(16).toString('hex')
     const key=crypto.scryptSync(p.pin,salt,32)
     if(lock&&!crypto.timingSafeEqual(Buffer.from(lock.key,'hex'),key)){
       lock.errors=(lock.errors||0)+1
       if(lock.errors>=5){lock.errors=0;lock.until=now+60000}
       put('locks',id,lock)
       const error=lock.until>now?'连续输错 5 次，请等一分钟再试':'密码不正确，请重新输入'
       return {error,fields:{pin:error}}
     }
     put('locks',id,{salt,key:key.toString('hex')})
   }
   if(!account){
     put('accounts',R.key(name),{name,id,...(p.op==='guest'?{until}:{})})
     put('profiles',id,{style:Number(p.style),v:1})
   }
   const token=crypto.randomBytes(24).toString('hex')
   run('delete from private_sessions where until<=?',now)
   run('insert into private_sessions values(?,?,?)',hash(token),id,until)
   return {token}
 }
 return {sign,lookup,byId}
}
