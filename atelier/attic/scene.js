// Coordinates are in the 1586 x 992 artboard. Public actions belong to the blog.
function mountAttic(open, playing) {
  const get = id => document.getElementById(id)
  const home=get('home'), stage=get('stage'), sky=get('sky'), ctx=get('weather').getContext('2d')
  const stars=sky.getContext('2d'), reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  const air=atticBreeze(ctx,get('room'))
  let lamp=true, zoom=1, x=0,y=0, z=1, tx=0,ty=0,scale, drag, moved=false, last=-100, timer
  const clamp=(n,r)=>Math.max(-r,Math.min(r,n))
  const spots=new Map()
  function bounds(){
    tx=clamp(tx,Math.max(0,(1586*scale*zoom-innerWidth)*.5))
    ty=clamp(ty,Math.max(0,(992*scale*zoom-innerHeight)*.5))
    get('back').hidden=zoom<=1
    home.classList.toggle('near',zoom>1)
  }
  function resize(){
    sky.width=innerWidth; sky.height=innerHeight
    scale=Math.min(innerWidth/1586,innerHeight/992)
    stage.style.width=1586*scale+'px'; stage.style.height=992*scale+'px'
    bounds()
  }
  function aim(cx=793,cy=496,k=1){
    zoom=k;tx=(793-cx)*scale*k;ty=(496-cy)*scale*k;bounds()
  }
  function magnify(r,px,py){
    const old=zoom
    zoom=Math.min(3.8,Math.max(1,old*r))
    tx=px-(px-tx)*zoom/old;ty=py-(py-ty)*zoom/old;bounds()
  }
  resize(); addEventListener('resize',resize)
  get('sign').onclick=get('back').onclick=()=>aim()
  stage.onwheel=e=>{
    if(home.dataset.mode==='vista')return
    e.preventDefault()
    magnify(Math.exp(-clamp(e.deltaY,180)*.0018),e.clientX-innerWidth/2,e.clientY-innerHeight/2)
  }
  const pointers=new Map()
  function distance(){
    const [a,b]=pointers.values()
    return b?Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY):0
  }
  stage.onpointerdown=e=>{
    if(e.button!==0||home.dataset.mode==='vista')return
    pointers.set(e.pointerId,e); moved=pointers.size>1
    drag={x:e.clientX,y:e.clientY,tx,ty,d:distance()}
    e.target.setPointerCapture(e.pointerId)
  }
  stage.onpointermove=e=>{
    if(!drag||!pointers.has(e.pointerId))return
    pointers.set(e.pointerId,e)
    if(pointers.size>1){
      const d=distance()
      if(drag.d)magnify(d/drag.d,0,0)
      drag.d=d;return
    }
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(Math.hypot(dx,dy)>6)moved=true
    if(moved){tx=drag.tx+dx;ty=drag.ty+dy;bounds()}
  }
  stage.onpointerup=stage.onpointercancel=e=>{
    pointers.delete(e.pointerId);drag=null
  }
  function message(str){
    clearTimeout(timer);get('toast').textContent=str;get('toast').classList.add('show')
    timer=setTimeout(()=>get('toast').classList.remove('show'),2800)
  }
  function getSpotRect(key){
    const el=spots.get(key)
    return el?el.getBoundingClientRect():null
  }
  const list=[
    ['books','翻阅书架',208,289,295,176],['music','留声机',182,462,171,195],
    ['latest','桌上新稿',665,470,221,64],['desktop','打开电脑',658,382,134,86],
    ['random','随手翻一本',952,673,156,95],['lamp','台灯',515,328,107,135],
    ['window','看雪',937,250,225,163],['cat','轻一点',344,730,210,108],
    ['violet','一株“堇”',153,649,130,125],['sofa','靠窗坐坐',1050,507,175,163],
    ['work','最近在做',813,561,110,131],
    ['whispers','墙上便签',654,296,186,84],
    ['guitar','琴弦',1240,480,108,216],['note','纸片',795,765,157,66]
  ]
  let pets=0
  for(const [i,[key,label,a,b,w,h]] of list.entries()){
    const el=document.createElement('button')
    el.className='spot'+(i<5||key==='window'?' main':'')
    el.dataset.spot=key
    el.setAttribute('aria-label',label)
    el.style.cssText='left:'+a/15.86+'%;top:'+b/9.92+'%;width:'+w/15.86+'%;height:'+h/9.92+'%'
    el.innerHTML='<span>'+label+'</span>'
    spots.set(key,el)
    el.onclick=e=>{
      if(e.detail && moved)return
      if(key==='violet'){message(label);return}
      if(key==='lamp'){lamp=!lamp;return}
      if(key==='cat'){
        if(++pets===4){get('toast').classList.remove('show');open('note',getSpotRect('note'));pets=0;return}
        message(['睡着了。','嘘。','它爪子底下好像压着张纸。'][pets-1])
        const sleep=document.createElement('b')
        sleep.className='sleep';sleep.textContent='z ᶻ'
        el.append(sleep);setTimeout(()=>sleep.remove(),1800);return
      }
      if(key==='sofa'){
        const settle=zoom<=1.8
        aim(a+w/2,b+h/2,settle?2.24:1)
        if(settle)message('靠窗歇会儿。点上方天窗可推窗看雪。')
        return
      }
      open(key,el.getBoundingClientRect())
    }
    get('places').append(el)
  }
  home.ondblclick=e=>{if(e.target.id==='places'&&home.dataset.mode!=='vista')aim()}
  function reveal(){
    home.classList.add('discover')
    setTimeout(()=>home.classList.remove('discover'),4000)
  }
  const panes=new Path2D('M868 229L1006 245L1054 319L930 308Z M1027 248L1161 263L1203 333L1074 321Z M941 324L1064 337L1117 428L1002 413Z M1085 339L1211 351L1274 448L1138 432Z')
  const points=n=>Array.from({length:n},()=>({x:Math.random(),y:Math.random(),d:.22+.78*Math.random(),p:Math.random()*6.28}))
  const dust=points(47), snow=points(165), field=points(145)
  function dot(c,x,y,r,a,col='#fff4cf'){
    c.globalAlpha=Math.min(1,Math.max(0,a));c.fillStyle=col
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  function glow(x,y,r,color){
    const g=ctx.createRadialGradient(x,y,1,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,'transparent')
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
  }
  function paint(t){
    const hour=new Date().getHours()+new Date().getMinutes()/60
    const day=Math.max(0,Math.cos((hour-12)*Math.PI/12))
    ctx.clearRect(0,0,1586,992)
    if(!reduce)air(t)
    ctx.save();ctx.clip(panes)
    ctx.fillStyle='rgba(200,228,255,'+day*.32+')';ctx.fillRect(830,200,500,300)
    for(const f of snow){
      const sy=197+(f.y*280+t*(9+27*f.d))%280
      dot(ctx,850+f.x*455+12*Math.sin(t*.7+f.p)+7*Math.sin(sy/51+f.p),sy,.45+f.d*1.52,.35+f.d*.55,'#f4faff')
    }
    ctx.restore()
    ctx.save();ctx.globalCompositeOperation='screen'
    glow(1100,360,300,'rgba(149,203,255,'+(.05+day*.24)+')')
    if(lamp)glow(566,389,190,'rgba(255,181,88,'+(.19+Math.sin(t*1.6)*.025)+')')
    glow(1341,680,96,'rgba(255,175,65,'+(.19+Math.cos(t)*.08)+')')
    for(const p of dust){
      dot(ctx,260+p.x*1030+Math.sin(p.p+t*.22)*30,683-((p.y*470+t*p.d*6)%470),p.d*1.6,.25+.24*Math.sin(t+p.p))
    }
    if(playing()) {
      ctx.translate(274,592);ctx.scale(1,.18);ctx.rotate(t*3.49)
      dot(ctx,10,0,2.6,1);dot(ctx,-35,0,4,.58)
    }
    ctx.restore()
    if(!lamp)glow(565,371,344,'rgba(15,14,32,.86)')
    stars.clearRect(0,0,sky.width,sky.height)
    for(const f of field){
      dot(stars,f.x*sky.width+Math.sin(t*.12+f.p)*6,f.y*sky.height,f.d*1.5,.38+.35*Math.sin(t*f.d+f.p))
    }
  }
  let lastPaint=-500
  function render(now){
    const k=reduce||drag?1:1-Math.exp(-Math.min(80,now-last)/95);last=now
    x+=(tx-x)*k;y+=(ty-y)*k;z+=(zoom-z)*k
    if(Math.abs(tx-x)+Math.abs(ty-y)+Math.abs(z-zoom)>.001||stage.dataset.pose!==[tx,ty,zoom].join()){
      stage.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px) scale('+z+')'
      stage.style.setProperty('--inverse',1/z)
      if(Math.abs(tx-x)+Math.abs(ty-y)+Math.abs(z-zoom)<.001)stage.dataset.pose=[tx,ty,zoom].join()
      else stage.dataset.pose=''
    }
    const v=get('vista')
    const vistaOpaque=v&&!v.hidden&&v.dataset.state==='open'
    if(now-lastPaint>(reduce?500:30)&&!vistaOpaque){paint(reduce?0:now/1000);lastPaint=now}
    requestAnimationFrame(render)
  }
  requestAnimationFrame(render)
  const hint=get('hint')
  if(matchMedia('(pointer:coarse)').matches)hint.textContent='轻触物件探索　·　双指缩放'
  function showHint(){
    const timer=setTimeout(()=>hint.classList.add('show'),1300)
    const stop=()=>{clearTimeout(timer);hint.classList.remove('show')}
    for(const event of ['pointerdown','wheel','keydown'])document.addEventListener(event,stop,{once:true,passive:true})
    setTimeout(stop,6100)
  }
  if(!document.documentElement.classList.contains('arriving'))showHint()
  return {reset:()=>aim(),reveal,zoomBy:n=>magnify(n,0,0),getSpotRect,showHint}
}
