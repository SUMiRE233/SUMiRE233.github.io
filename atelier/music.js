// An original 16-bar study for felt keys. Schedule on the audio clock.
function winterMusic(){
  let ctx, master, bus, surfaceGain, clickBuf, next, bar, job, on=false, volume=.42, pending=null
  const chords=[[38,45,52,53,60],[34,41,50,53,57],[41,48,55,57,60],[36,43,50,52,55],
    [38,45,53,57,60],[31,43,50,53,58],[34,41,48,53,57],[36,43,50,55,60]]
  const tune=[[69,72,76],[74,69],[67,69,72],[67],[65,69,76],[74,70,69],[65,67],[64],
    [76,77,81],[79,77],[76,72,69],[67,64],[65,69,72],[70,69,65],[62,65,69],[67,64]]
  function setup(){
    if(ctx)return
    ctx=new AudioContext();master=ctx.createGain();master.gain.value=volume;master.connect(ctx.destination)
    const delay=ctx.createDelay(),echo=ctx.createGain()
    delay.delayTime.value=.49;echo.gain.value=.21
    bus=ctx.createGain();bus.connect(master);bus.connect(delay);delay.connect(echo);echo.connect(master);echo.connect(delay)
    try{
      const rate=ctx.sampleRate, len=Math.floor(rate*3.6)
      const buf=ctx.createBuffer(1,len,rate), data=buf.getChannelData(0)
      let brown=0
      for(let i=0;i<len;i++){
        const white=Math.random()*2-1
        brown=(brown+.028*white)/1.028
        const dust=Math.random()>.9992?(Math.random()-.5)*.22:0
        data[i]=brown*2.4+white*.06+dust
      }
      const src=ctx.createBufferSource(), hp=ctx.createBiquadFilter(), lp=ctx.createBiquadFilter()
      src.buffer=buf;src.loop=true
      hp.type='highpass';hp.frequency.value=135
      lp.type='lowpass';lp.frequency.value=980;lp.Q.value=.6
      surfaceGain=ctx.createGain();surfaceGain.gain.value=.00001
      src.connect(hp);hp.connect(lp);lp.connect(surfaceGain);surfaceGain.connect(master)
      src.start()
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
        if(surfaceGain){
          surfaceGain.gain.cancelScheduledValues(t)
          surfaceGain.gain.setValueAtTime(.0001,t)
          surfaceGain.gain.linearRampToValueAtTime(.0038,t+.16)
        }
      }else{
        if(surfaceGain){
          surfaceGain.gain.cancelScheduledValues(t)
          surfaceGain.gain.setValueAtTime(Math.max(.0001,surfaceGain.gain.value),t)
          surfaceGain.gain.exponentialRampToValueAtTime(.00001,t+.036)
        }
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
  function key(midi,t,gain,life,engine=ctx,destination=bus){
    for(const [ratio,amp] of [[1,1],[2.003,.21],[3.002,.055],[4.012,.023]]){
      const osc=engine.createOscillator(), env=engine.createGain()
      osc.frequency.value=440*ratio*2**((midi-69)/12)
      env.gain.setValueAtTime(0,t)
      env.gain.linearRampToValueAtTime(gain*amp,t+.024)
      env.gain.exponentialRampToValueAtTime(.00001,t+life/Math.sqrt(ratio))
      osc.connect(env);env.connect(destination);osc.start(t);osc.stop(t+life+.02)
    }
  }
  function schedule(){
    while(next<ctx.currentTime+3.7){
      const chord=chords[bar%8]
      ;[0,1,2,3,4,2].forEach((n,i)=>key(chord[n],next+i*.51,.09-i*.007,4.6))
      tune[bar].forEach((n,i)=>key(n,next+[.035,1.04,1.83][i],.105,4))
      next+=3.06;bar=(bar+1)%16
    }
  }
  return {
    playing:()=>on,volume:()=>volume,needleCue,
    adjust(v){volume=v;if(ctx)master.gain.setTargetAtTime(v,ctx.currentTime,.05)},
    async toggle(){
      if(pending)await pending
      pending=(async()=>{
        setup()
        if(on){
          clearInterval(job);on=false
          needleCue('lift')
          await new Promise(r=>setTimeout(r,52))
          if(!on)await ctx.suspend()
        }else{
          await ctx.resume()
          needleCue('drop')
          next=Math.max(next??0,ctx.currentTime+.14)
          bar=bar??0;schedule();job=setInterval(schedule,800);on=true
        }
      })()
      try{await pending}finally{pending=null}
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
