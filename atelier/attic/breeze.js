// A5 artboard units. A gust enters by the right eave, then loses energy
// as it crosses the desk. Each moving part has a different response time.
function atticBreeze(c, room) {
  const {sin,cos,exp,PI}=Math
  const pulse=(t,width)=>exp(-(t*t)/(width*width))
  function wind(t){
    return .37*sin(t*1.32)+.21*sin(t*2.45+.7)+
      .85*pulse((t+16)%17-2,1.18)+.69*pulse((t+6)%17-2,1.64)
  }
  function stroke(path,color,width){
    c.strokeStyle=color;c.lineWidth=width;c.stroke(path)
  }

  // Follow the points of light already painted in the black surround.
  const lights=[[37,36],[124,22],[207,166],[136,214],[92,275],[39,231],
    [433,26],[549,33],[664,36],[750,20],[892,49],[1012,28],[1197,34],
    [1243,75],[1360,133],[1401,150],[1499,200],[1510,275],[1489,343],
    [1543,389],[1502,584],[1528,657],[1539,725],[1497,821],[1397,856],
    [1422,920],[1335,902],[1246,925],[1158,949],[984,959],[481,943],
    [366,950],[200,935],[156,878],[96,856],[35,727],[45,653],[35,530]]
  function starSprite(){
    const el=document.createElement('canvas')
    el.width=el.height=60
    const g=el.getContext('2d')
    g.translate(30,30)
    const halo=g.createRadialGradient(0,0,0,0,0,29)
    for(const [r,color] of [[0,'#fffce5'],[.1,'#ffe399c0'],[.33,'#ffb24442'],[.68,'#ffae3012'],[1,'#ff8c0900']])halo.addColorStop(r,color)
    g.fillStyle=halo;g.fillRect(-30,-30,60,60)
    g.fillStyle='#fff4d1'
    for(let i=0;i<4;i++){
      g.beginPath();g.moveTo(-2,0);g.quadraticCurveTo(0,-5,0,-24)
      g.quadraticCurveTo(.3,-5,2,0);g.fill();g.rotate(PI/2)
    }
    return el
  }
  const spark=starSprite()
  const shade=document.createElement('canvas')
  shade.width=shade.height=32
  const mask=shade.getContext('2d')
  const dim=mask.createRadialGradient(16,16,2,16,16,16)
  dim.addColorStop(0,'black');dim.addColorStop(1,'transparent')
  mask.fillStyle=dim;mask.fillRect(0,0,32,32)
  function sparkle(t){
    c.save()
    lights.forEach(([x,y],i)=>{
      const wave=.5+.5*cos(t*(1.25+.59*sin(i*71))+i*2.39996)
      const bright=wave**5*(.76+.23*sin(.84*t+i))
      c.globalAlpha=(1-wave)*.78
      c.drawImage(shade,x-16,y-16)
      const r=4+bright*(14+5*sin(i))
      c.globalAlpha=bright
      c.drawImage(spark,x-r,y-r,2*r,2*r)
    })
    c.restore()
  }

  // Vary the age of each parcel along the plume. Older vapour is wider,
  // fainter and carries the velocity that the room had when it rose.
  const mist=document.createElement('canvas')
  mist.width=mist.height=64
  const brush=mist.getContext('2d')
  const falloff=brush.createRadialGradient(32,32,0,32,32,32)
  falloff.addColorStop(0,'#fff9ef');falloff.addColorStop(.48,'#fff5df80');falloff.addColorStop(1,'#fff4e600')
  brush.fillStyle=falloff;brush.fillRect(0,0,64,64)
  function coffee(t){
    c.save();c.globalCompositeOperation='screen'
    for(let j=0;j<3;j++){
      for(let i=0;i<65;i++){
        const age=i/65, born=t-age*3.2
        const phase=born*2.35+j*2.2
        const x=805+(j-1)*6-19*age*wind(born-.18)
          +(1+age*10)*sin(phase)+age*5*sin(phase*1.6+j)
        const y=448-age*(79+7*j)
        const r=2.2+age*(12+4*sin(phase*.8))
        c.globalAlpha=(.08+.04*cos(born*3+j))*(1-age)**1.35
        c.drawImage(mist,x-r,y-r*1.5,2*r,3*r)
      }
    }
    c.restore()
  }

  // Project a paper corner curled about an oblique crease. The book pins
  // the opposite edge. The carpet underneath is visible only as it lifts.
  function corner(t){
    const dt=(t+1.5)%17
    const lift=pulse(dt-4,.67)+.32*pulse(dt-5.08,.37)+.79*pulse(dt-13.5,.92)
    if(lift<.006)return
    c.save()
    const cover=new Path2D('M791 785L840 774L831 797L794 792Z')
    c.save();c.clip(cover);c.drawImage(room,791,815,60,26,791,775,60,26);c.restore()
    const dx=lift*9,dy=lift*19
    const curl=new Path2D()
    curl.moveTo(840,776)
    curl.quadraticCurveTo(812,782,794+dx,787-dy)
    curl.quadraticCurveTo(814+dx*.28,792-dy*.12,838,797)
    curl.lineTo(853,779);curl.closePath()
    c.shadowColor='#24160d88';c.shadowBlur=2+4*lift;c.shadowOffsetY=1+4*lift
    const ivory=c.createLinearGradient(802,779,839,795)
    ivory.addColorStop(0,'#fff4d9');ivory.addColorStop(.38,'#e5c8ab');ivory.addColorStop(1,'#efdbc5')
    c.fillStyle=ivory;c.fill(curl);c.shadowColor='transparent'
    c.clip(curl)
    c.globalAlpha=1-.83*lift
    c.drawImage(room,790,773,65,28,790,773,65,28)
    c.globalAlpha=.7*lift
    stroke(curl,'#fff3d3',1.6)
    c.restore()
  }

  // Lower-right corner of the clothespin memo above the laptop lifts slightly
  // when the desk gust passes, giving a quiet physical cue without UI chrome.
  function wallNote(t){
    const dt=(t+2.4)%17
    const lift=.82*pulse(dt-3.4,.62)+.55*pulse(dt-12.8,.84)
    if(lift<.008)return
    c.save()
    const under=new Path2D('M773 380L792 383L793 365Z')
    c.save();c.clip(under);c.fillStyle='#2a160c';c.fillRect(770,362,26,24);c.restore()
    const dx=lift*4.2,dy=lift*6.8
    const flap=new Path2D()
    flap.moveTo(772,380)
    flap.quadraticCurveTo(783,378,791-dx,382-dy)
    flap.quadraticCurveTo(792-dx*.3,373-dy*.2,793,365)
    flap.closePath()
    c.shadowColor='#160b0599';c.shadowBlur=2+3*lift;c.shadowOffsetY=1+2.5*lift
    const paper=c.createLinearGradient(774,366,792,382)
    paper.addColorStop(0,'#ead2b5');paper.addColorStop(1,'#fff2dc')
    c.fillStyle=paper;c.fill(flap);c.shadowColor='transparent'
    c.globalAlpha=.55*lift
    stroke(flap,'#fff4db',1.1)
    c.restore()
  }

  // A suspended knitted panel modelled as a chain of constant-length
  // links. The upper fold is fixed and the lower edge moves out of plane.
  function scarf(t){
    c.save()
    const backing=new Path2D('M523 521L575 521L586 641L586 677L578 677L578 689L571 689L571 679L548 677L510 660L509 623Z')
    c.save();c.clip(backing)
    const wood=c.createLinearGradient(505,0,588,0)
    wood.addColorStop(0,'#321810');wood.addColorStop(.5,'#160c07');wood.addColorStop(1,'#452314')
    c.fillStyle=wood;c.fillRect(500,510,90,174)
    c.drawImage(room,513,674,41,26,509,642,78,48)
    c.fillStyle='#180d08a0';c.fillRect(507,640,83,50)
    c.restore()
    let x=0,y=0,z=0
    const start=520, length=130
    const gust=wind(t-.48)
    const edge=[[0,0]]
    for(let k=0;k<=length;k++){
      const u=k/length
      const angle=u*(.099*sin(t*1.9-u*1.8)-.127*gust-.045*sin(3*t-u*3))
      const forward=u*.114*cos(t*1.8-1.5*u)
      x+=sin(angle);z+=sin(forward);y+=cos(angle)*cos(forward)
      const off=y-k-1-z*.27
      edge.push([x,off])
    }
    // Render each projected fabric segment using the knit in the room
    // as its surface texture. Clip the oblique edge before the loose yarn.
    const panel=new Path2D('M518 520L576 520L585 645L569 644L512 621L513 600Z')
    for(let i=0;i<125;i+=5){
      const [dx,dy]=edge[i], [ex,ey]=edge[i+5]
      const row=start+i
      c.save()
      c.translate(dx,dy+row)
      c.transform(1,0,(ex-dx)/5,1+(ey-dy)/5,0,0)
      c.translate(0,-row)
      c.clip(panel)
      c.drawImage(room,509,row,80,5.5,509,row,80,5.5)
      c.restore()
    }
    for(let i=0;i<12;i++){
      const h=619+Math.min(23,2.42*i)
      const [dx,dy]=edge[Math.round(h-start)]
      const xx=513+i*6.29+dx, yy=h+dy
      const sway=2.7*sin(t*2.7+i*.32)+dx*.28-2*gust
      const thread=new Path2D()
      thread.moveTo(xx,yy)
      thread.bezierCurveTo(xx+sway*.35,yy+18,xx+sway-1,yy+26,xx+sway,yy+33+4*sin(i*8.43))
      c.lineCap='round'
      stroke(thread,'#5b3423',3.8)
      stroke(thread,i%3?'#dfb082':'#c69268',2.5)
      stroke(thread,'#ffe6bf99',.85)
    }
    c.restore()
  }

  // Each flexible stem is fixed at its base. The two sides of its blade
  // catch different amounts of light as it turns towards the desk lamp.
  const blade=new Path2D('M0 1 Q-9 -5 -13 2 L-9 5 Q-16 6 -18 15 L-8 12 Q-9 19 0 30 Q3 21 8 12 L16 16 Q16 6 9 5 L13 1 Q6 -3 0 1Z')
  const veins=new Path2D('M0 0 Q-1 13 0 29 M0 4Q-9 6 -16 14 M0 4Q10 7 15 15 M0 13L-5 16 M0 3L9 2')
  function leaf(x,y,angle,size,turn){
    c.save();c.translate(x,y);c.rotate(angle)
    c.scale(size*(.83+.16*cos(turn)),size)
    const light=c.createLinearGradient(-12,0,11,14)
    light.addColorStop(0,'#a7a433');light.addColorStop(.48,'#596319')
    light.addColorStop(.52,'#444915');light.addColorStop(1,'#b8aa34')
    c.fillStyle=light;c.fill(blade);stroke(blade,'#f5c863ac',.8)
    stroke(veins,'#ffee9488',.72)
    c.restore()
  }
  // x,y: root; dx,dy: resting vector; bend: travel at the tip
  const stems=[
    [158,537,-15,43,7],[135,489,-17,29,5],[183,442,-23,25,5],
    [220,357,29,25,4],[277,273,31,11,5],[376,156,36,-14,5],
    [1388,603,4,-75,8],[1401,602,30,-41,6],[1402,652,36,-21,4],
    [1384,618,-32,-44,6],[230,745,28,-35,4],[202,749,-30,-31,4]
  ]
  function foliage(t){
    c.save()
    stems.forEach(([x,y,dx,dy,bend],i)=>{
      const phase=t+x*.00065-1.2
      const tilt=wind(phase)+.32*sin(t*2.35+i*11)
      const tipX=x+dx-bend*tilt,tipY=y+dy+Math.sign(dy)*bend*.33*sin(t*2+i*13)
      const branch=new Path2D()
      branch.moveTo(x,y);branch.quadraticCurveTo(x+dx*.24,y+dy*.65,tipX,tipY)
      stroke(branch,'#856125',1.55)
      leaf(tipX,tipY,(i%2?-.74:.43)+.32*tilt,.65+.15*sin(i),phase+i)
      if(i%3===0)leaf(tipX+3,tipY-3,-.8+.29*tilt,.64,phase*.7)
    })
    for(let i=0;i<5;i++){
      const sway=wind(t-.47)*6+2*sin(t*1.8+i)
      const xx=893+(i-2)*16+sway,yy=346+6*(i-2)**2+sin(i*2+t)*2
      const stem=new Path2D()
      stem.moveTo(894,417);stem.quadraticCurveTo(893+(i-2)*2,393,xx,yy)
      stroke(stem,'#989433',1.25)
      for(let n=0;n<9;n++){
        const px=xx+sin(n*3.8)*3-(xx-893)*n*.034,py=yy+n*2.36
        c.fillStyle=n%2?'#a461a5':'#d5a0db'
        c.beginPath();c.ellipse(px,py,1.9,1.23,n,0,2*PI);c.fill()
      }
    }
    c.restore()
  }
  return t=>{
    if(!room.complete||!room.naturalWidth)return
    sparkle(t)
    scarf(t)
    foliage(t)
    wallNote(t)
    corner(t)
    coffee(t)
  }
}
