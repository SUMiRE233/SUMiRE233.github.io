function turntableEffects(){
  let ctx, master, clickBuf, volume=.42
  function setup(){
    if(ctx)return
    ctx=new AudioContext();master=ctx.createGain();master.gain.value=volume;master.connect(ctx.destination)
    try{
      const rate=ctx.sampleRate
      const cLen=Math.floor(rate*.04)
      clickBuf=ctx.createBuffer(1,cLen,rate)
      const cd=clickBuf.getChannelData(0)
      for(let i=0;i<cLen;i++)cd[i]=(Math.random()*2-1)*Math.exp(-i/(rate*.007))
    }catch{}
  }
  function needleCue(mode='drop'){
    if(!ctx)return
    try{
      const t=ctx.currentTime
      if(mode==='drop'){
        const osc=ctx.createOscillator(), lp=ctx.createBiquadFilter(), env=ctx.createGain()
        osc.type='triangle'
        osc.frequency.setValueAtTime(116,t)
        osc.frequency.exponentialRampToValueAtTime(41,t+.086)
        lp.type='lowpass';lp.frequency.value=230
        env.gain.setValueAtTime(.0001,t)
        env.gain.linearRampToValueAtTime(.052,t+.009)
        env.gain.exponentialRampToValueAtTime(.0001,t+.09)
        osc.connect(lp);lp.connect(env);env.connect(master)
        osc.start(t);osc.stop(t+.095)
        if(clickBuf){
          const scratch=ctx.createBufferSource(), bp=ctx.createBiquadFilter(), sEnv=ctx.createGain()
          scratch.buffer=clickBuf
          bp.type='bandpass';bp.frequency.value=1080;bp.Q.value=1.7
          sEnv.gain.setValueAtTime(.016,t+.01)
          sEnv.gain.exponentialRampToValueAtTime(.0001,t+.034)
          scratch.connect(bp);bp.connect(sEnv);sEnv.connect(master)
          scratch.start(t+.01);scratch.stop(t+.038)
        }
      }else{
        const osc=ctx.createOscillator(), env=ctx.createGain()
        osc.type='sine'
        osc.frequency.setValueAtTime(155,t)
        osc.frequency.exponentialRampToValueAtTime(245,t+.044)
        env.gain.setValueAtTime(.0001,t)
        env.gain.linearRampToValueAtTime(.026,t+.005)
        env.gain.exponentialRampToValueAtTime(.0001,t+.048)
        osc.connect(env);env.connect(master)
        osc.start(t);osc.stop(t+.05)
        if(clickBuf){
          const lift=ctx.createBufferSource(), bp=ctx.createBiquadFilter(), lEnv=ctx.createGain()
          lift.buffer=clickBuf
          bp.type='bandpass';bp.frequency.value=1350;bp.Q.value=2.1
          lEnv.gain.setValueAtTime(.01,t)
          lEnv.gain.exponentialRampToValueAtTime(.0001,t+.022)
          lift.connect(bp);bp.connect(lEnv);lEnv.connect(master)
          lift.start(t);lift.stop(t+.026)
        }
      }
    }catch{}
  }
  function key(midi,t,gain,life,engine,destination){
    for(const [ratio,amp] of [[1,1],[2.003,.21],[3.002,.055],[4.012,.023]]){
      const osc=engine.createOscillator(), env=engine.createGain()
      osc.frequency.value=440*ratio*2**((midi-69)/12)
      env.gain.setValueAtTime(0,t)
      env.gain.linearRampToValueAtTime(gain*amp,t+.024)
      env.gain.exponentialRampToValueAtTime(.00001,t+life/Math.sqrt(ratio))
      osc.connect(env);env.connect(destination);osc.start(t);osc.stop(t+life+.02)
    }
  }
  return {
    adjust(v){volume=v;if(ctx)master.gain.setTargetAtTime(v,ctx.currentTime,.05)},
    cue(mode){
      if(!volume || !window.AudioContext)return
      setup();ctx.resume().then(()=>needleCue(mode)).catch(()=>{})
    },
    strum(){
      const guitar=new AudioContext()
      const output=guitar.createGain()
      output.gain.value=volume
      output.connect(guitar.destination)
      ;[40,47,52,55,59,64].forEach((n,i)=>key(n,guitar.currentTime+i*.083,.115,4.4,guitar,output))
      setTimeout(()=>guitar.close(),5100)
    }
  }
}


// One persistent media element across the attic, vista and reading desk.
function winterMusic(){
  const tracks = window.atticRecords || []
  const effects = turntableEffects()
  const audio = new Audio()
  audio.preload = 'none'
  const prefs = 'sumire.records.'
  function get(k){try{return localStorage.getItem(prefs+k)}catch{return null}}
  function set(k,v){try{localStorage.setItem(prefs+k,v)}catch{}}
  const volume = Number(get('volume') ?? .34)
  audio.volume = volume>=0 && volume<=1 ? volume : .34
  effects.adjust(audio.volume)
  const channel = typeof BroadcastChannel==='function' ? new BroadcastChannel(prefs+'focus') : null
  const failed = new Set()
  let status='ready', serial=0, notify=()=>{}, message='', key=''
  let updateClock=()=>{}
  audio.ontimeupdate=audio.ondurationchange=()=>updateClock()
  const scene=()=> {
    const now=new Date(), minutes=now.getHours()*60+now.getMinutes()
    return { theme:'attic', weather:'snow', time:minutes>=390&&minutes<1110?'day':'night',
      ...window.atticScene }
  }
  function choose(previous){
    const context=scene()
    let best=-Infinity, options=[]
    for(const track of tracks){
      if(failed.has(track.id))continue
      let score=0
      for(const [tag,weight] of [['theme',4],['time',2],['weather',1]]){
        if(track[tag] && track[tag]!=='any')score+=track[tag]===context[tag]?weight:-weight
      }
      if(score>best){best=score;options=[track]}
      else if(score===best)options.push(track)
    }
    if(!options.length)return null
    return options[(options.findIndex(t=>t.id===previous)+1)%options.length]
  }
  let current=choose(get('last'))
  function change(state,text=''){
    status=state;message=text;notify()
  }
  function pause(manual){
    serial++
    if(manual)set('paused','yes')
    if(status==='playing')effects.cue('lift')
    if(!audio.paused)audio.pause()
    change('paused')
  }
  if(channel)channel.onmessage=()=>{if(!audio.paused||status==='loading')pause(false)}
  function announce(){
    if(audio.paused||!current)return
    channel?.postMessage('playing')
    if(!audio.currentTime || audio.currentTime < .5)effects.cue('drop')
    set('last',current.id)
    change('playing')
  }
  audio.onwaiting=()=>{if(!audio.paused)change('loading','正在读取唱片…')}
  audio.onplaying=announce
  audio.onpause=()=>{if(audio.paused&&!audio.ended&&status==='playing')pause(true)}
  function skipFailed(){
    if(!current||failed.has(current.id))return
    failed.add(current.id)
    const next=choose(current.id)
    if(next)return play(next)
    change('error','没有能播放的唱片，请稍后再试。')
  }
  audio.onerror=()=>{if(status==='loading'||status==='playing')skipFailed()}
  audio.onended=()=>{if(current)play(choose(current.id))}
  async function play(track){
    if(!track)return
    const request=++serial
    current=track
    change('loading','正在落针…')
    if(key!==track.id || audio.error){
      key=track.id
      audio.src=track.src
    }
    try{
      await audio.play()
    }catch(e){
      if(request!==serial)return
      if(e.name==='NotAllowedError')change('blocked','轻触唱片，继续播放。')
      else skipFailed()
    }
  }
  return {
    tracks, scene, current:()=>current, playing:()=>status==='playing',
    status:()=>status,message:()=>message, volume:()=>audio.volume,
    auto:()=>get('auto')==='yes', strum:effects.strum,
    clock:()=>key===current?.id?[audio.currentTime, audio.duration]:[0,NaN],
    onClock:fn=>{updateClock=fn},
    progress:()=>audio.duration>0?audio.currentTime/audio.duration:0,
    adjust(v){audio.volume=v;effects.adjust(v);set('volume',v)},
    select(track){
      if(!tracks.includes(track))return
      const resume=status==='playing'||status==='loading'
      if(track!==current)pause(false)
      current=track
      failed.clear()
      if(resume)return play(track)
      change('ready','已换片，轻触唱片播放。')
    },
    toggle(){
      if(status==='playing'||status==='loading')return pause(true)
      failed.clear()
      set('paused','no')
      return play(current)
    },
    setAuto(enabled){
      set('auto',enabled?'yes':'no')
      if(enabled&&!this.playing()&&status!=='loading')return this.toggle()
    },
    connect(fn,allowResume=true){
      notify=fn
      if(allowResume&&this.auto()&&get('paused')!=='yes'&&audio.volume>0&&!document.hidden)play(current)
    }
  }
}
