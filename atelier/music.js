// An original 16-bar study for felt keys. Schedule on the audio clock.
function winterMusic(){
  let ctx, master, bus, next, bar, job, on=false, volume=.42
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
    playing:()=>on,volume:()=>volume,
    adjust(v){volume=v;if(ctx)master.gain.setTargetAtTime(v,ctx.currentTime,.05)},
    async toggle(){
      setup()
      if(on){clearInterval(job);await ctx.suspend();on=false}
      else{await ctx.resume();next=next??ctx.currentTime+.1;bar=bar??0;schedule();job=setInterval(schedule,800);on=true}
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
