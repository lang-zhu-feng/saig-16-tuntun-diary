'use strict'
// 武汉汉口公共点。按纬经度等距圆柱投影，图上东西方向按中心纬度修正。
function places(selected){
 const options=Rules.points.map(([id,title])=>'<option value="'+id+'">'+title+'</option>').join('')
 const pins=Rules.points.slice(1).map(([id,name,lat,lon,title],i)=>{
   const x=((lon-114.273)/0.024*100).toFixed(2)
   const y=((30.590-lat)/0.018*100).toFixed(2)
   const tag=selected?'span':'button'
   return '<'+tag+' class="pin pin'+i+'" data-point="'+id+'" aria-pressed="'+(id===selected)+'" aria-label="'+(selected?'':'选择')+name+'" style="left:'+x+'%;top:'+y+'%"><span>'+title+'</span></'+tag+'>'
 }).join('')
 const controls=selected?'':'<label>交接方式<select name="point"><option value="">选择交接方式</option>'+options+'</select></label>'
 const heading=selected?'查看约定的公共点':'武汉 · 在地图上选择公共点'
 const reference=Rules.points.find(o=>o[0]===selected)
 return controls+
 '<details id="places"><summary>'+heading+'</summary><div class="geo"><div class="map" aria-label="武汉汉口公共交接点地图"><b>汉口</b><small>北 ↑</small><div class="scale">500 米</div>'+pins+'</div>'+
 '<p id="pointDetail">'+(reference?describePoint(reference):'')+'</p><small>公共点坐标来自维基百科各地点条目。北向上，比例尺约 500 米。标记指向车站或场馆参考位置。距离为直线估算，不能用作步行路线。</small>'+
 '<button type="button" id="locate" class="soft">按我的位置比较距离</button><p id="locationNote" role="status">位置仅在此页计算，未授权也能选点。</p><div id="distance"></div></div></details>'
}
function describePoint(o){
 return o[2]?o[1]+' · 北纬 '+o[2].toFixed(4)+'°，东经 '+o[3].toFixed(4)+'°':'线上交接，无需选点'
}
function highlightPoint(){
 const current=$('[name=point]')?.value
 if(current===undefined)return
 const item=Rules.points.find(x=>x[0]===current)
 $('#pointDetail').textContent=item?describePoint(item):'点地图上的名称选择公共点。'
 for(const b of root.querySelectorAll('[data-point]'))b.setAttribute('aria-pressed',String(current===b.dataset.point))
}
function localDistances(){
 const msg=$('#locationNote'),box=$('#distance')
 box.replaceChildren()
 const fallback=s=>{msg.textContent=s+'。请直接点地图或从交接方式中选择。'}
 if(!isSecureContext)return fallback('当前地址不支持安全定位，请用本机地址打开')
 if(!navigator.onLine)return fallback('设备离线，无法更新定位')
 if(!navigator.geolocation)return fallback('浏览器不支持定位')
 msg.textContent='正在请求定位权限…'
 navigator.geolocation.getCurrentPosition(({coords:c})=>{
   if(!box.isConnected)return
   const rad=Math.PI/180
   const items=Rules.points.slice(1).map(([id,title,lat,lon])=>{
    const h=Math.sin((lat-c.latitude)*rad/2)**2+Math.cos(c.latitude*rad)*Math.cos(lat*rad)*Math.sin((lon-c.longitude)*rad/2)**2
    return {id,title,km:12742*Math.asin(Math.sqrt(Math.min(1,h)))}
   }).sort((a,b)=>a.km-b.km)
   msg.textContent='按直线距离排序 · 设备精度约 '+Math.round(c.accuracy)+' 米。可手动选点。'
   if(!document.querySelector('[name=point]')){
     const chosen=items.find(o=>o.id===document.querySelector('.pin[aria-pressed=true]')?.dataset.point)
     if(chosen)msg.textContent='到约定公共点的直线距离约 '+chosen.km.toFixed(2)+' 公里，设备精度约 '+Math.round(c.accuracy)+' 米。'
     return
   }
   box.innerHTML=items.map(o=>'<button class="plain" data-point="'+o.id+'">'+o.title+' · '+o.km.toFixed(2)+' 公里</button>').join('')
   highlightPoint()
 },e=>fallback(({1:'未获定位授权',2:'无法获取位置',3:'定位超时'})[e.code]||'定位失败'),{timeout:8000,maximumAge:0,enableHighAccuracy:false})
}
root.addEventListener('click',e=>{
 if(e.target.closest('#locate'))localDistances()
 const pin=e.target.closest('[data-point]')
 if(!pin||!pin.matches('button'))return
 const x=$('[name=point]')
 x.value=pin.dataset.point;x.dispatchEvent(new Event('input',{bubbles:true}));highlightPoint()
 $('#locationNote').textContent='已选 '+x.selectedOptions[0].textContent+'。分享图隐藏地点。'
})
