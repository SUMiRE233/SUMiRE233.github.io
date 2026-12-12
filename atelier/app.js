const $=id=>document.getElementById(id)
const drawer=$('drawer'), panel=drawer.querySelector('section'), reader=$('reader'), paper=$('paper')
const article=paper.querySelector('article'), records=window.library, player=winterMusic()
const attic=mountAttic(openPlace,player.playing)
const escapeHTML=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function row(label,action,n=''){
  return '<button class="row" data-go="'+action+'"><em>↗</em>'+(n?'<i>'+n+'</i>':'')+label+'</button>'
}
function show(overline,title,body){
  panel.innerHTML='<div class="kicker">'+overline+'</div><h2>'+title+'</h2>'+body
  if(!drawer.open)drawer.showModal()
  drawer.scrollTop=0
}
function shelf(search){
  show('SUMiRE　 /　 2024 — 2026',search?'全文搜索':'书架 · '+records.length+' 篇',
    '<input id="query" type="search" placeholder="搜索标题和正文" aria-label="搜索标题和正文"><div id="results"></div>')
  const field=$('query')
  function filter(){
    let html=''
    const q=field.value.trim().toLowerCase()
    records.forEach((p,i)=>{
      const pos=p.text.toLowerCase().indexOf(q)
      if(pos<0&&!p.title.toLowerCase().includes(q))return
      const snippet=q&&pos>=0?'<br><small>…'+escapeHTML(p.text.slice(Math.max(0,pos-12),pos+34))+'…</small>':''
      html+=row('<time>'+p.date.replaceAll('-',' / ')+'</time>'+escapeHTML(p.title)+snippet,'post'+i)
    })
    $('results').innerHTML=html||'<p>书架里没有找到，换个词试试。</p>'
  }
  field.oninput=filter
  field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('results').querySelector('button')?.click()}
  filter();if(search)field.focus()
}
function openPlace(key){
  if(key.startsWith('post')){read(Number(key.slice(4)));return}
  switch(key){
    case 'menu':
      show('SUMiRE　 /　 WINTER','阁楼',[
        ['最新一篇','latest'],['文章与搜索','books'],['随机翻阅','random'],['留声机','music'],
        ['浏览旧站','desktop'],['访客留言簿','guest'],['寻找房间里的入口','discover']
      ].map(([label,action],i)=>row(label,action,'0'+(i+1))).join('')+
        '<p>滚轮缩放，拖动近看。按 / 搜索，Esc 返回。点击左上角签名回到全景。</p>')
      break
    case 'discover':drawer.close();attic.reset();attic.reveal();break
    case 'books':case 'search':shelf(key==='search');break
    case 'latest':read(0);break
    case 'work':
      show('WORK IN PROGRESS　 /　 01','给博客换间屋子','<p>这间阁楼正在施工。先把旧文搬上书架，再让屋里多一些值得停下来的细节。</p><p>下一处想去的地方，是盛夏的海边车站。</p>'+row('去看看它从前的样子','desktop'))
      break
    case 'random':read(Math.floor(Math.random()*records.length));break
    case 'desktop':
      show('BOOKMARKS　 /　 2024.08.31','旧站博物馆','<p>这台电脑的收藏夹里，还留着以前的博客。</p><a target="_blank" rel="noopener" href="museum.html">Blog of SUMiRE - trashbin　↗</a>'+row('第一篇 · Hello World','post'+(records.length-1)))
      break
    case 'note':
      show('A LOOSE PAGE　 /　 01','夹在书里的话','<p>「既然访客选择来到我的博客寻找我的经历，那么我就应该不在场」</p><p>—— SUMiRE</p>'+row('翻开留言簿','guest'))
      break
    case 'guest':guestbook();break
    case 'guitar':player.strum();break
    case 'music':
      show('SIDE A　 /　 01','雪落在窗沿','<div class="disc"></div><p style="text-align:center">阁楼习作　·　电钢琴</p><button class="play" id="toggle"></button><label>音量<input type="range" min="0" max="1" step="0.01" id="volume"></label>')
      $('toggle').onclick=async()=>{
        await player.toggle()
        updateSound()
      }
      $('volume').value=player.volume()
      $('volume').oninput=e=>player.adjust(Number(e.target.value))
      updateSound();break
  }
}
function updateSound(){
  $('sound').classList.toggle('on',player.playing())
  if($('toggle')){
    $('toggle').textContent=player.playing()?'Ⅱ　暂停':'▶　播放'
    panel.querySelector('.disc').classList.toggle('active',player.playing())
  }
  $('readMusic')?.toggleAttribute('hidden',!player.playing())
}
function guestbook(){
  show('GUEST BOOK　 /　 本机留存','旅人留言簿','<p>用笔或手指留下一笔。只保存在此浏览器，不会对外发送。</p><canvas width="640" height="390" id="leaf" style="width:100%;background:#f6e7d0;touch-action:none;border-radius:5px;cursor:crosshair"></canvas><button id="wipe">重画</button><button id="stamp">盖一朵堇花</button><button id="save">保存这一页</button><p id="saved" role="status"></p>')
  const leaf=$('leaf'), c=leaf.getContext('2d'), img=new Image()
  try{img.onload=()=>c.drawImage(img,0,0);const url=localStorage.getItem('attic.sketch');if(url)img.src=url}catch{}
  c.lineWidth=3;c.lineCap='round';c.strokeStyle='#4d3931'
  function point(e){return [e.offsetX*640/leaf.clientWidth,e.offsetY*390/leaf.clientHeight]}
  leaf.onpointerdown=e=>{leaf.setPointerCapture(e.pointerId);c.beginPath();c.moveTo(...point(e))}
  leaf.onpointermove=e=>{if(leaf.hasPointerCapture(e.pointerId)){c.lineTo(...point(e));c.stroke()}}
  $('stamp').onclick=()=>{
    c.save();c.translate(568,325);c.fillStyle='#785487'
    for(let i=0;i<5;i++){c.rotate(Math.PI*.4);c.beginPath();c.ellipse(0,20,15,21,0,0,7);c.fill()}
    c.fillStyle='#f2c35a';c.beginPath();c.arc(0,0,8,0,7);c.fill();c.restore()
  }
  $('wipe').onclick=()=>{c.clearRect(0,0,640,390);$('saved').textContent='保存后覆盖旧画。'}
  $('save').onclick=()=>{try{localStorage.setItem('attic.sketch',leaf.toDataURL());$('saved').textContent='已保存在本机。'}catch{$('saved').textContent='此浏览器无法保存。'}}
}
let size=18
function read(i){
  const p=records[i]
  article.innerHTML='<div class="kicker">SUMiRE　/　'+p.date.replaceAll('-',' · ')+'</div><h1>'+escapeHTML(p.title)+'</h1><div class="original">'+p.html+'</div><hr><a href="../'+encodeURI(p.path)+'" target="_blank" rel="noopener">旧站原文 ↗</a>　<button id="next">继续读 · '+escapeHTML(records[(i+1)%records.length].title)+'</button>'
  $('next').onclick=()=>read((i+1)%records.length)
  article.querySelectorAll('img').forEach(img=>img.onerror=()=>{
    const link=document.createElement('a');link.href=img.src;link.target='_blank';link.rel='noreferrer';link.textContent='查看原图 · '+img.alt+' ↗';img.replaceWith(link)
  })
  if(!reader.open)reader.showModal()
  paper.scrollTop=0;paper.focus();paper.onscroll()
  document.title=p.title+' · SUMiRE'
}
paper.onscroll=()=>reader.querySelector('progress').value=paper.scrollTop/Math.max(1,paper.scrollHeight-paper.clientHeight)
$('smaller').onclick=()=>article.style.setProperty('--size',(size=Math.max(15,size-1))+'px')
$('larger').onclick=()=>article.style.setProperty('--size',(size=Math.min(27,size+1))+'px')
$('ink').onclick=()=>{$('ink').textContent=reader.classList.toggle('night')?'日读':'夜读'}
reader.onclose=()=>{document.title='阁楼 · SUMiRE'}
panel.onclick=e=>{const el=e.target.closest('[data-go]');if(el)openPlace(el.dataset.go)}
for(const el of [reader,drawer]){
  el.querySelector('.close').onclick=()=>el.close()
  el.onclick=e=>{if(e.target===el&&el===drawer)el.close()}
}
$('search').onclick=()=>openPlace('search')
$('menu').onclick=()=>openPlace('menu')
$('sound').onclick=()=>openPlace('music')
$('readMusic').onclick=async()=>{if(player.playing()){await player.toggle();updateSound()}}
$('quick').onclick=panel.onclick
document.addEventListener('keydown',e=>{
  if(reader.open||drawer.open||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key==='/'){e.preventDefault();openPlace('search')}
  if(e.key==='Escape'||e.key==='0')attic.reset()
  if(e.key==='+'||e.key==='=')attic.zoomBy(1.35)
  if(e.key==='-')attic.zoomBy(.75)
  if(e.key==='?')attic.reveal()
})
