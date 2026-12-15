// The theme owns the cursor artwork. Keep hit testing and movement native.
(() => {
  const root = document.documentElement
  const home = document.querySelector('#home')
  const themes = {
    attic: {
      edge:'#422234', metal:'#f4ae54', light:'#fff3c6', jewel:'#9864b4',
      dust:['#ffce83','#ffe9c5','#dec4ff'],
      shape:'M2 2 21 8 24 16 16 24 8 21Z',
      facet:'M2 2 21 8 24 16 16 14Z',
      lines:'M2 2 13 13 M9 21 21 9 M13 23 23 13',
      gem:'M12 12a2.5 2.5 0 1 0 .1 0Z',
      mote:'M6 0Q6.6 5.4 12 6Q6.6 6.6 6 12Q5.4 6.6 0 6Q5.4 5.4 6 0'
    },
    coast: {
      edge:'#143f56', metal:'#77d8ca', light:'#f6fff8', jewel:'#fc997b',
      dust:['#bcfff6','#fff9de','#80e5f3'],
      shape:'M2 2Q16 5 24 11L18 15Q24 21 22 25L13 19 9 25Z',
      facet:'M2 2Q16 5 24 11L18 15Z',
      lines:'M2 2 13 19M2 2 18 15M2 2 15 14',
      gem:'M16 14a2.4 2.4 0 1 0 .1 0Z',
      mote:'M6 1a5 5 0 1 1-.01 0 M6 2.4a3.6 3.6 0 1 0 .01 0 M4 3a1 1 0 1 1-.01 0'
    }
  }
  function art(t, state) {
    const active = state==='link'
    const snow = state==='snow'
    const metal = snow?'#a6d5fc':t.metal
    const tail = snow
      ? '<path d="M25 17v14m-6-10 12 6m-12 0 12-6" stroke="#244564" stroke-width="3"/><path d="M25 17v14m-6-10 12 6m-12 0 12-6" stroke="#ecfbff" stroke-width="1.6"/>'
      : active
      ? '<path d="M24 13Q25 22 32 23Q25 24 24 31Q23 24 16 23Q23 22 24 13" fill="'+t.light+'" stroke="'+t.edge+'"/><circle cx="25" cy="23" r="2" fill="'+metal+'"/>'
      : '<path d="M18 22 22 18 28 24 24 28Z" fill="'+t.jewel+'" stroke="'+t.edge+'"/><path d="M22 26l4-4" stroke="'+t.light+'"/>'
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <defs><linearGradient id="g" x2=".8" y2=".9"><stop stop-color="#fff"/><stop offset=".48" stop-color="${t.light}"/><stop offset=".78" stop-color="${metal}"/><stop offset="1" stop-color="${t.light}"/></linearGradient></defs>
      <g stroke-linejoin="round"><path d="${t.shape}" fill="url(#g)" stroke="${t.edge}" stroke-width="2.5"/>
      <path d="${t.facet}" fill="${active?t.jewel:metal}"/>
      <path d="${t.lines}" stroke="${t.edge}" stroke-width="1.2" fill="none"/>
      <path d="${t.gem}" fill="${active?'white':t.jewel}" stroke="${t.edge}"/>
      <path d="M4 6 9 19" stroke="white" fill="none"/>${tail}</g></svg>`
    return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'") 2 2'
  }
  const sheet=document.createElement('style')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const fine=matchMedia('(any-pointer: fine)')
  const contrast=matchMedia('(forced-colors: active)')
  const live=new Set()
  let theme, last, down
  function clear(){
    last=down=null
    for(const el of live) el.remove()
    live.clear()
  }
  function install(){
    clear()
    theme=themes[root.dataset.theme] || null
    sheet.textContent=''
    if(!theme || !fine.matches || contrast.matches) return
    const normal=art(theme,'normal'), link=art(theme,'link')
    sheet.textContent=`
      #home,#home #stage,#arrival {cursor:${normal},auto}
      #home #stage:active {cursor:grabbing}
      #home button:enabled,#arrival button:enabled,
      #prop-stage button:enabled,#book-stage button:enabled,
      #prop-stage a[href],#book-stage a[href] {cursor:${link},pointer}
      #home #vista:not([data-edge="1"]),#home #stage [data-spot="window"] {cursor:${art(theme,'snow')},pointer}
    `
  }
  document.head.append(sheet)
  install()
  new MutationObserver(install).observe(root,{attributes:true,attributeFilter:['data-theme']})
  for(const q of [fine,contrast,reduced]) q.addEventListener('change',install)
  function allowed(e){
    return theme && fine.matches && e.pointerType==='mouse' && !reduced.matches &&
      !contrast.matches && home.contains(e.target) && !e.target.closest('#vista, input, textarea, #leaf, #book-stage, #prop-stage')
  }
  // Animate only the small marks left behind, never the pointer itself.
  function mark(x,y,dx,dy,size,color,ms,ring=false){
    if(live.size>=14 || !Element.prototype.animate) return
    const el=document.createElement('i')
    el.setAttribute('aria-hidden','true')
    el.style.cssText=`position:fixed;pointer-events:none;z-index:8;left:${x-size/2}px;top:${y-size/2}px;width:${size}px;height:${size}px;color:${color};filter:drop-shadow(0 0 3px currentColor)`
    if(ring) el.style.cssText+=';border:1px solid;border-radius:50%'
    else el.innerHTML=`<svg width="100%" height="100%" viewBox="0 0 12 12" style="display:block"><path fill="currentColor" d="${theme.mote}"/></svg>`
    document.body.append(el)
    live.add(el)
    const anim=el.animate([
      {transform:'scale(.25)',opacity:.25},
      {transform:`translate(${dx*.4}px,${dy*.25}px) scale(${ring ? .62 : 1})`,opacity:ring ? .45 : .95,offset:.24},
      {transform:`translate(${dx}px,${dy}px) scale(${ring?1.3:.12})`,opacity:0}
    ],{duration:ms,easing:'ease-out'})
    anim.onfinish=anim.oncancel=()=>{el.remove();live.delete(el)}
  }
  function spark(e,burst){
    const cold=e.target.closest('[data-spot="window"]')
    const colors=cold?['#c8e8ff','#fff']:theme.dust
    const sea=theme===themes.coast
    if(burst && sea) mark(e.clientX,e.clientY,0,0,32,colors[0],570,true)
    for(let i=0;i<(burst?5:1);i++){
      const a=i*1.257+Math.random()*.5, r=14+Math.random()*15
      mark(e.clientX,e.clientY,burst?Math.cos(a)*r:Math.random()*12-6,
        burst?Math.sin(a)*r:sea?-19:13, (burst?6:3)+Math.random()*5,
        colors[Math.floor(Math.random()*colors.length)],440+Math.random()*280)
    }
  }
  document.addEventListener('pointermove',e=>{
    if(!allowed(e)){last=null;return}
    if(e.buttons){
      if(down && Math.hypot(e.clientX-down.x,e.clientY-down.y)>6) down=null
      last=null;return
    }
    if(last && (e.timeStamp-last.t<45 || Math.hypot(e.clientX-last.x,e.clientY-last.y)<23)) return
    if(last && e.timeStamp-last.t<280) spark(e,false)
    last={x:e.clientX,y:e.clientY,t:e.timeStamp}
  },{passive:true})
  document.addEventListener('pointerdown',e=>{
    down=allowed(e)&&e.button===0?{x:e.clientX,y:e.clientY}:null
  },true)
  document.addEventListener('pointerup',e=>{
    if(down && allowed(e) && Math.hypot(e.clientX-down.x,e.clientY-down.y)<=6) spark(e,true)
    down=last=null
  },true)
  document.addEventListener('pointercancel',clear)
  document.addEventListener('visibilitychange',clear)
  window.addEventListener('blur',clear)
})()
