// Central coordinator for SUMiRE's winter attic: 3D skylight vista, tactile book pickup, and diegetic room props.
const $ = id => document.getElementById(id)
const records = window.library || []
const player = winterMusic()

const homeEl = $('home')
const cameraEl = $('camera')
const stageEl = $('stage')

let attic = null

function updateSound() {
  $('sound')?.classList.toggle('on', player.playing())
  books.syncSound()
  props.syncSound()
}

const vista = window.createWindowVista({
  onExit() {
    updateSound()
  }
})

const books = window.createBookExperience({
  records,
  player,
  onSoundChange: updateSound
})

const props = window.createDiegeticProps({
  player,
  recordsCount: records.length,
  onSoundChange: updateSound,
  onNavigate(action) {
    openPlace(action)
  }
})

function closeOthers(except) {
  if (except !== 'vista' && vista.isOpen()) vista.exit()
  if (except !== 'books' && books.isOpen()) books.close()
  if (except !== 'props' && props.isOpen()) props.close()
}

function read(index, originRect, originType = 'latest') {
  const safeIdx = Math.max(0, Math.min(records.length - 1, Number(index) || 0))
  closeOthers('books')
  const rect = originRect || attic?.getSpotRect(originType === 'random' ? 'random' : 'latest')
  books.openPost(safeIdx, {
    originRect: rect,
    originType,
    player
  })
  updateSound()
}

function openPlace(key, originRect) {
  if (!key) return
  if (key.startsWith('post')) {
    read(Number(key.slice(4)), originRect || attic?.getSpotRect('books'), 'shelf')
    return
  }

  switch (key) {
    case 'window':
      closeOthers('vista')
      vista.enter({ stageEl, cameraEl, homeEl })
      break

    case 'discover':
      closeOthers(null)
      attic?.reset()
      attic?.reveal()
      break

    case 'books':
    case 'search':
      closeOthers('books')
      books.openShelf({
        focusSearch: key === 'search',
        originRect: originRect || attic?.getSpotRect('books')
      })
      break

    case 'latest':
      read(0, originRect || attic?.getSpotRect('latest'), 'latest')
      break

    case 'random':
      read(Math.floor(Math.random() * records.length), originRect || attic?.getSpotRect('random'), 'random')
      break

    case 'guitar':
      player.strum()
      break

    case 'music':
    case 'note':
    case 'guest':
    case 'desktop':
    case 'work':
    case 'whispers':
    case 'menu': {
      closeOthers('props')
      const spotKey = key === 'guest' ? 'note' : key
      const fallbackEl = key === 'menu' ? $('menu') : null
      const rect = originRect || attic?.getSpotRect(spotKey) || fallbackEl?.getBoundingClientRect()
      props.open(key, { originRect: rect })
      updateSound()
      break
    }
  }
}

attic = mountAttic(openPlace, player.playing)

$('search').onclick = e => openPlace('search', e.currentTarget.getBoundingClientRect())
$('menu').onclick = e => openPlace('menu', e.currentTarget.getBoundingClientRect())
$('sound').onclick = () => openPlace('music', attic.getSpotRect('music'))
$('quick').onclick = e => {
  const el = e.target.closest('[data-go]')
  if (el) openPlace(el.dataset.go)
}

document.addEventListener('keydown', e => {
  if (document.querySelector('#arrival[open]') || vista.isOpen() || books.isOpen() || props.isOpen() || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === '/') {
    e.preventDefault()
    openPlace('search')
  }
  if (e.key === 'Escape' || e.key === '0') attic.reset()
  if (e.key === '+' || e.key === '=') attic.zoomBy(1.35)
  if (e.key === '-') attic.zoomBy(0.75)
  if (e.key === '?') attic.reveal()
})

window.read = read
window.openPlace = openPlace
const firstVisit = document.documentElement.classList.contains('arriving') && window.welcomeToAttic
player.connect(updateSound, !firstVisit)
if (firstVisit) {
  try { window.welcomeToAttic(player, stageEl, attic) }
  catch (error) {
    document.getElementById('arrival')?.remove()
    document.documentElement.classList.remove('arriving')
    console.warn('跳过入场动画', error)
  }
} else document.documentElement.classList.remove('arriving')
