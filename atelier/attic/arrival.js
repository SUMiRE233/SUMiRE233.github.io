// The first needle drop. All positions track the live, letterboxed A5 artboard.
window.welcomeToAttic = function(player, stage, attic) {
  const root = document.documentElement
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const dialog = document.createElement('dialog')
  dialog.id = 'arrival'
  dialog.setAttribute('aria-label','初见阁楼')
  dialog.innerHTML = `
    <canvas aria-hidden="true"></canvas>
    <button class="instrument" aria-label="轻触留声机播放音乐" tabindex="-1">
      <img src="attic/gramophone.webp" draggable="false" alt="">
      <svg viewBox="0 0 1254 1254" aria-hidden="true">
        <defs>
          <linearGradient id="introBrass" x1="0" x2=".12" y1="0" y2="1">
            <stop stop-color="#492006"/><stop offset=".28" stop-color="#ebae54"/>
            <stop offset=".43" stop-color="#fff1b4"/><stop offset=".65" stop-color="#b16928"/>
            <stop offset="1" stop-color="#512305"/>
          </linearGradient>
        </defs>
        <g transform="translate(630 769) scale(1 .252)">
          <g class="label-ring" fill="#ffd278">
            <circle r="98" fill="none" stroke="#f7ce8c" stroke-width="4" opacity=".7"/>
            <path d="M70 -18L74 -5 89 0 74 5 70 18 66 5 51 0 66 -5Z"/>
            <circle cx="-75" cy="0" r="8"/>
          </g>
        </g>
        <g class="tonearm">
          <path d="M1027 766 Q951 727 877 774 L851 788" fill="none" stroke="#361906" stroke-width="24"/>
          <path d="M1027 766 Q951 727 877 774 L851 788" fill="none" stroke="url(#introBrass)" stroke-width="17"/>
          <ellipse cx="851" cy="786" rx="24" ry="22" fill="url(#introBrass)" stroke="#552709" stroke-width="4"/>
          <ellipse cx="851" cy="786" rx="15" ry="14" fill="#362211" stroke="#fecb75" stroke-width="3"/>
          <path d="M846 805l-4 12" stroke="#ffdf99" stroke-width="4"/>
        </g>
        <circle cx="1027" cy="766" r="19" fill="url(#introBrass)" stroke="#69330c" stroke-width="3"/>
      </svg>
    </button>
    <div class="invite">
      <div class="track"></div>
      <button class="play" autofocus>落针，进入阁楼</button>
    </div>
    <button class="quiet">安静进入</button>`
  document.body.append(dialog)
  const el = selector => dialog.querySelector(selector)
  const machine = el('.instrument'), invite = el('.invite'), play = el('.play'), quiet = el('.quiet')
  const track = player.current()
  el('.track').textContent = track ? track.artist + '　·　' + track.title : 'SUMiRE'
  const canvas = el('canvas'), c = canvas.getContext('2d')
  const stars = Array.from({length:230},()=>({
    x:Math.random(), y:Math.random(), z:Math.random(), phase:Math.random()*6.28
  }))
  const clamp = n => Math.min(1,Math.max(0,n))
  const smooth = n => { const u=clamp(n); return u*u*(3-2*u) }
  let state='waiting', raf, first=0, width, height, size, centerY, target, last=-100, timeout
  function resize(){
    width=canvas.width=dialog.clientWidth
    height=canvas.height=dialog.clientHeight
    size=machine.offsetWidth
    centerY=machine.offsetTop+size*.114
    // The stage does not apply its centering transform until the first frame.
    const box=stage.getBoundingClientRect()
    target={x:width/2+box.width*(274/1586-.5),y:height/2+box.height*(592/992-.5),scale:box.width*170/1586/size}
  }
  function finish(){
    if(state==='done')return
    if(state==='loading' && player.status()==='loading')player.toggle()
    state='done'
    cancelAnimationFrame(raf)
    clearTimeout(timeout)
    window.removeEventListener('resize',resize)
    root.classList.remove('arriving','revealing')
    dialog.close()
    dialog.remove()
    try {localStorage.setItem('sumire.arrived','1')}catch{}
    attic.showHint()
  }
  function halo(x,y,r,opacity){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,'rgba(255,174,85,'+opacity+')')
    g.addColorStop(1,'rgba(146,69,20,0)')
    c.fillStyle=g
    c.fillRect(x-r,y-r,r*2,r*2)
  }
  function draw(now){
    raf=requestAnimationFrame(draw)
    if(now-last<30 && state!=='running')return
    last=now
    const elapsed=state==='running' ? now-first : 0
    const light=smooth(elapsed/1550)
    const flight=smooth((elapsed-1520)/1600)
    const reveal=smooth((elapsed-2900)/1720)
    const arc=Math.sin(flight*Math.PI)
    const dx=target.x-width/2, dy=target.y-centerY
    const mx=width/2+dx*flight, my=centerY+dy*flight-arc*height*.077
    if(state==='running'){
      machine.style.transform='translate('+ (mx-width/2)+'px,'+(my-centerY)+'px) scale('+
        (1+(target.scale-1)*flight)+') rotate('+(-arc*5)+'deg)'
      machine.style.opacity=1-smooth((elapsed-3000)/590)
    }
    c.clearRect(0,0,width,height)
    c.fillStyle='black'
    c.fillRect(0,0,width,height)
    halo(mx,my-size*.18*(1-flight),size*.87,.11+.13*light)
    for(const star of stars){
      const x=star.x*width, y=star.y*height
      const wake=smooth((elapsed-210-Math.hypot(star.x-.52,star.y-.36)*1190)/960)
      const base=star.z>.84?.15:0
      const intensity=(base+wake*.81)*(.69+.31*Math.sin(now*.0018+star.phase))
      if(intensity<.01)continue
      const r=.55+star.z**4*1.22
      if(star.z>.83)halo(x,y,9*r,.38*intensity)
      c.globalAlpha=intensity
      c.fillStyle='#ffe1ac'
      c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
      if(star.z>.97){
        c.fillRect(x-5*r,y-.4,10*r,.8)
        c.fillRect(x-.4,y-5*r,.8,10*r)
      }
      c.globalAlpha=1
    }
    if(reveal>0){
      // Cut light into the dark curtain, starting exactly at the resting disc.
      const r=Math.hypot(width,height)*(reveal*1.3+.035)
      const iris=c.createRadialGradient(target.x,target.y,0,target.x,target.y,r)
      iris.addColorStop(0,'rgba(0,0,0,'+smooth((elapsed-2900)/510)+')')
      iris.addColorStop(.74,'rgba(0,0,0,'+smooth(reveal*1.7)+')')
      iris.addColorStop(1,'rgba(0,0,0,0)')
      c.globalCompositeOperation='destination-out'
      c.fillStyle=iris;c.fillRect(0,0,width,height)
      c.globalCompositeOperation='source-over'
      canvas.style.opacity=1-smooth((elapsed-4020)/600)
    }
    if(elapsed>=4620)finish()
  }

  function start(){
    if(state!=='loading' && state!=='waiting')return
    clearTimeout(timeout)
    if(reduced.matches){finish();return}
    resize()
    root.classList.add('revealing')
    state='running';first=performance.now()
    machine.classList.add('flying')
    invite.classList.add('leaving')
    play.disabled=machine.disabled=true
    quiet.textContent='跳过动画'
    quiet.classList.add('skipping')
    quiet.focus({preventScroll:true,focusVisible:false})
  }
  async function listen(){
    if(state!=='waiting')return
    if(!track){start();return}
    state='loading'
    play.textContent='正在落针…'
    dialog.classList.add('rolling')
    timeout=setTimeout(()=>{
      if(state==='loading' && player.status()==='loading')player.toggle()
      start()
    },6000)
    try {await player.toggle()}catch{}
    if(state!=='loading')return
    if(!player.playing()){
      dialog.classList.remove('rolling')
      play.textContent='暂时无法播放，安静进入'
      await new Promise(resolve=>setTimeout(resolve,900))
    }
    start()
  }
  quiet.onclick=()=>state==='waiting'?start():finish()
  machine.onclick=play.onclick=listen
  dialog.oncancel=e=>{e.preventDefault();finish()}
  el('img').onerror=finish
  const instrument=el('img')
  if(!instrument.complete){
    machine.style.animationPlayState=invite.style.animationPlayState='paused'
    instrument.onload=()=>{
      machine.style.animationPlayState=invite.style.animationPlayState='running'
    }
  }
  dialog.showModal()
  dialog.addEventListener('keydown',()=>dialog.classList.add('keyboard'),{once:true})
  resize()
  window.addEventListener('resize',resize)
  draw(performance.now())
  if(reduced.matches)cancelAnimationFrame(raf)
}
