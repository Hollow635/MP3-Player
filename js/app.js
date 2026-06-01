const fileInput = document.createElement('input')
fileInput.type = 'file'
fileInput.accept = 'audio/*'
fileInput.multiple = true

const imageInput = document.createElement('input')
imageInput.type = 'file'
imageInput.accept = 'image/*'

const uploadBtn = document.querySelector('.upload-btn')

const playlistContainer =
  document.querySelector('.card-container')

const libraryContainer =
  document.getElementById('libraryContainer')

const favoritesContainer =
  document.getElementById('favoritesContainer')

const playlistSongsContainer =
  document.getElementById('playlistSongsContainer')

const playlistList =
  document.getElementById('playlistList')

// player

const playBtn =
  document.querySelectorAll('.controls button')[1]

const prevBtn =
  document.querySelectorAll('.controls button')[0]

const nextBtn =
  document.querySelectorAll('.controls button')[2]

const progressBar =
  document.querySelector('.progress-area input')

const volumeBar =
  document.querySelector('.volume-area input')

const currentTimeEl =
  document.querySelector('.progress-area span:first-child')

const durationEl =
  document.querySelector('.progress-area span:last-child')

const songTitle =
  document.querySelector('.song-details h4')

const songArtist =
  document.querySelector('.song-details p')

const playerCover =
  document.querySelector('.song-info .song-cover')

const menuItems =
  document.querySelectorAll('.menu li')

const pages =
  document.querySelectorAll('.page')

let library = []

let currentSongIndex = 0

let isPlaying = false

let pendingCoverSongId = null

let selectedPlaylistId = null

const audio = new Audio()

const coverMap = {}

let favorites =
  JSON.parse(localStorage.getItem('favorites') || '[]')

let playlists =
  JSON.parse(localStorage.getItem('playlists') || '[]')

let genres =
  JSON.parse(localStorage.getItem('genres') || '[]')

async function init() {

  await initDB()

  await restoreLibrary()

  renderAll()

}

init()

async function restoreLibrary() {

  const [savedSongs, savedCovers] =
    await Promise.all([
      loadSongs(),
      loadAllCovers()
    ])

  savedCovers.forEach(c => {

    coverMap[c.songId] =
      URL.createObjectURL(c.blob)

  })

  const meta =
    JSON.parse(
      localStorage.getItem('songsMeta') || '{}'
    )

  library = savedSongs.map(item => ({

    id: item.id,

    name: item.name,

    artist:
      meta[item.id]?.artist ||
      'Archivo local',

    blob: item.blob,

    coverUrl:
      coverMap[item.id] || null,

    favorite:
      favorites.includes(item.id),

    genreId:
      meta[item.id]?.genreId || null

  }))

}

function saveMeta() {

  const meta = {}

  library.forEach(song => {

    meta[song.id] = {

      genreId: song.genreId,

      artist: song.artist

    }

  })

  localStorage.setItem(
    'songsMeta',
    JSON.stringify(meta)
  )

}

uploadBtn.addEventListener(
  'click',
  () => fileInput.click()
)

fileInput.addEventListener(
  'change',
  async e => {

    const files =
      [...e.target.files]
        .filter(f =>
          f.type.startsWith('audio/')
        )

    if (files.length === 0) return

    for (const file of files) {

      const song = {

        id: Date.now() + Math.random(),

        name:
          removeExtension(file.name),

        artist: 'Archivo local',

        blob: file,

        coverUrl: null,

        favorite: false,

        genreId: null

      }

      library.push(song)

      await saveSong(song)

    }

    saveMeta()

    renderAll()

    fileInput.value = ''

  }
)

imageInput.addEventListener(
  'change',
  async e => {

    const file = e.target.files[0]

    if (!file) return

    const song =
      getSongById(pendingCoverSongId)

    if (!song) return

    await saveCover(song.id, file)

    if (coverMap[song.id]) {
      URL.revokeObjectURL(
        coverMap[song.id]
      )
    }

    const url =
      URL.createObjectURL(file)

    coverMap[song.id] = url

    song.coverUrl = url

    if (
      library[currentSongIndex]?.id === song.id
    ) {

      updatePlayerCover(url)

    }

    renderAll()

    imageInput.value = ''

  }
)

function openImagePicker(songId) {

  pendingCoverSongId = songId

  imageInput.click()

}

function renderAll() {

  renderHome()

  renderLibrary()

  renderFavorites()

  renderPlaylists()

}

function renderHome() {

  playlistContainer.innerHTML = ''

  const recent =
    [...library]
      .reverse()
      .slice(0, 6)

  if (recent.length === 0) {

    playlistContainer.innerHTML = `
      <p style="color:#b3b3b3">
        No hay canciones.
      </p>
    `

    return

  }

  recent.forEach(song => {

    const card =
      document.createElement('div')

    card.className = 'music-card'

    const coverStyle =
      song.coverUrl
        ? `
          background-image:url('${song.coverUrl}');
          background-size:cover;
          background-position:center;
        `
        : ''

    card.innerHTML = `
      <div class="cover"
        style="${coverStyle}">
      </div>

      <h4>${song.name}</h4>

      <p>${song.artist}</p>
    `

    card.addEventListener(
      'click',
      () => {

        const idx =
          library.findIndex(
            s => s.id === song.id
          )

        playSong(idx)

      }
    )

    playlistContainer.appendChild(card)

  })

}

function renderLibrary() {

  libraryContainer.innerHTML = ''

  if (library.length === 0) {

    libraryContainer.innerHTML = `
      <p style="color:#b3b3b3">
        No hay canciones.
      </p>
    `

    return

  }

  library.forEach(song => {

    libraryContainer.appendChild(
      createSongCard(song)
    )

  })

}

function createSongCard(song) {

  const idx =
    library.findIndex(
      s => s.id === song.id
    )

  const card =
    document.createElement('div')

  card.className = 'song-card'

  if (
    idx === currentSongIndex &&
    isPlaying
  ) {

    card.classList.add('playing')

  }

  const coverStyle =
    song.coverUrl
      ? `
        background-image:url('${song.coverUrl}');
        background-size:cover;
        background-position:center;
      `
      : ''

  const genreOptions =
    genres.map(g => `
      <option
        value="${g.id}"
        ${song.genreId === g.id ? 'selected' : ''}
      >
        ${g.icon} ${g.name}
      </option>
    `).join('')

  card.innerHTML = `
    <div class="song-cover"
      style="${coverStyle}">
    </div>

    <div class="song-content">
      <h4>${song.name}</h4>
      <p>${song.artist}</p>
    </div>

    <div class="song-actions">

      <button class="play-song-btn">
        ▶
      </button>

      <button class="img-btn">
        🖼
      </button>

      <button class="fav-btn">
        ${song.favorite ? '❤️' : '🤍'}
      </button>

      <button class="playlist-btn">
        📁
      </button>

      <select class="genre-select">
        <option value="">
          📂 Sin categoría
        </option>

        ${genreOptions}
      </select>

      <button class="del-btn">
        🗑
      </button>

    </div>
  `

  card.querySelector('.play-song-btn')
    .addEventListener(
      'click',
      () => playSong(idx)
    )


  card.querySelector('.img-btn')
    .addEventListener(
      'click',
      () => openImagePicker(song.id)
    )

  card.querySelector('.fav-btn')
    .addEventListener(
      'click',
      () => toggleFavorite(song.id)
    )


  card.querySelector('.playlist-btn')
    .addEventListener(
      'click',
      () => openPlaylistPicker(song.id)
    )


  card.querySelector('.genre-select')
    .addEventListener(
      'change',
      e => {

        assignGenre(
          song.id,
          e.target.value || null
        )

      }
    )

  card.querySelector('.del-btn')
    .addEventListener(
      'click',
      () => deleteSong(song.id)
    )

  return card

}

function renderFavorites() {

  favoritesContainer.innerHTML = ''

  const favSongs =
    library.filter(s => s.favorite)

  if (favSongs.length === 0) {

    favoritesContainer.innerHTML = `
      <p style="color:#b3b3b3">
        No hay favoritos.
      </p>
    `

    return
  }

  favSongs.forEach(song => {

    favoritesContainer.appendChild(
      createSongCard(song)
    )

  })
}

function toggleFavorite(songId) {

  const song =
    getSongById(songId)

  if (!song) return

  song.favorite = !song.favorite

  if (song.favorite) {

    if (!favorites.includes(songId)) {
      favorites.push(songId)
    }

  } else {

    favorites =
      favorites.filter(
        id => id !== songId
      )

  }

  localStorage.setItem(
    'favorites',
    JSON.stringify(favorites)
  )

  renderFavorites()

  renderLibrary()

}

function renderPlaylists() {

  playlistList.innerHTML = ''

  playlists.forEach(pl => {

    const li =
      document.createElement('li')

    li.className = 'playlist-item'

    if (
      pl.id === selectedPlaylistId
    ) {

      li.classList.add('active')

    }

    li.innerHTML = `
      <span>🎵 ${pl.name}</span>

      <button class="delete-playlist-btn">
        🗑
      </button>
    `

    li.addEventListener(
      'click',
      () => {

        selectedPlaylistId = pl.id

        openPlaylistPage()

        renderSelectedPlaylist()

        renderPlaylists()

      }
    )

    li.querySelector(
      '.delete-playlist-btn'
    ).addEventListener(
      'click',
      e => {

        e.stopPropagation()

        deletePlaylist(pl.id)

      }
    )

    playlistList.appendChild(li)

  })

  renderSelectedPlaylist()

}

function renderSelectedPlaylist() {

  playlistSongsContainer.innerHTML = ''

  const playlist =
    playlists.find(
      p => p.id === selectedPlaylistId
    )

  if (!playlist) {

    playlistSongsContainer.innerHTML = `
      <p style="color:#b3b3b3">
        Seleccioná una playlist.
      </p>
    `

    return

  }

  document.querySelector(
    '.playlist-data h2'
  ).textContent = playlist.name

  document.querySelector(
    '.playlist-data p'
  ).textContent =
    `${playlist.songs.length} canciones`

  const songs =
    library.filter(song =>
      playlist.songs.includes(song.id)
    )

  if (songs.length === 0) {

    playlistSongsContainer.innerHTML = `
      <p style="color:#b3b3b3">
        Playlist vacía.
      </p>
    `

    return

  }

  songs.forEach(song => {

    const card =
      createSongCard(song)

    const removeBtn =
      document.createElement('button')

    removeBtn.textContent = '❌'

    removeBtn.addEventListener(
      'click',
      () => {

        removeSongFromPlaylist(
          playlist.id,
          song.id
        )

      }
    )

    card.querySelector(
      '.song-actions'
    ).appendChild(removeBtn)

    playlistSongsContainer
      .appendChild(card)

  })

}

function createPlaylist(name) {

  playlists.push({

    id: Date.now(),

    name,

    songs: []

  })

  savePlaylists()

  renderPlaylists()

}

function deletePlaylist(playlistId) {

  const confirmed =
    confirm('¿Eliminar playlist?')

  if (!confirmed) return

  playlists =
    playlists.filter(
      p => p.id !== playlistId
    )

  if (
    selectedPlaylistId === playlistId
  ) {

    selectedPlaylistId = null

  }

  savePlaylists()

  renderPlaylists()

}

function addSongToPlaylist(
  playlistId,
  songId
) {

  const playlist =
    playlists.find(
      p => p.id === playlistId
    )

  if (!playlist) return

  if (
    !playlist.songs.includes(songId)
  ) {

    playlist.songs.push(songId)

    savePlaylists()

    renderSelectedPlaylist()

  }

}

function removeSongFromPlaylist(
  playlistId,
  songId
) {

  const playlist =
    playlists.find(
      p => p.id === playlistId
    )

  if (!playlist) return

  playlist.songs =
    playlist.songs.filter(
      id => id !== songId
    )

  savePlaylists()

  renderSelectedPlaylist()

}

function savePlaylists() {

  localStorage.setItem(
    'playlists',
    JSON.stringify(playlists)
  )

}

function openPlaylistPicker(songId) {

  if (playlists.length === 0) {

    alert(
      'Primero creá una playlist.'
    )

    return

  }

  const names =
    playlists
      .map((p, i) =>
        `${i + 1}. ${p.name}`
      )
      .join('\n')

  const option =
    prompt(
      `Agregar a playlist:\n\n${names}`
    )

  const index =
    Number(option) - 1

  if (
    index >= 0 &&
    index < playlists.length
  ) {

    addSongToPlaylist(
      playlists[index].id,
      songId
    )

  }

}

const newPlaylistBtn =
  document.getElementById('newPlaylistBtn')

const playlistModal =
  document.getElementById('playlistModal')

if (newPlaylistBtn && playlistModal) {

  const buttons =
    playlistModal.querySelectorAll(
      '.modal-buttons button'
    )

  const cancelBtn = buttons[0]

  const createBtn = buttons[1]

  const input =
    playlistModal.querySelector('input')

  newPlaylistBtn.addEventListener(
    'click',
    () => {

      playlistModal.style.display =
        'flex'

    }
  )

  cancelBtn.addEventListener(
    'click',
    () => {

      playlistModal.style.display =
        'none'

      input.value = ''

    }
  )

  createBtn.addEventListener(
    'click',
    () => {

      const name =
        input.value.trim()

      if (!name) return

      createPlaylist(name)

      playlistModal.style.display =
        'none'

      input.value = ''

    }
  )

}

async function deleteSong(songId) {

  library =
    library.filter(
      s => s.id !== songId
    )

  favorites =
    favorites.filter(
      id => id !== songId
    )

  playlists.forEach(pl => {

    pl.songs =
      pl.songs.filter(
        id => id !== songId
      )

  })

  if (coverMap[songId]) {

    URL.revokeObjectURL(
      coverMap[songId]
    )

    delete coverMap[songId]

  }

  await Promise.all([

    deleteSongFromDB(songId),

    deleteCover(songId)

  ])

  localStorage.setItem(
    'favorites',
    JSON.stringify(favorites)
  )

  savePlaylists()

  saveMeta()

  renderAll()

}

function playSong(index) {

  const song = library[index]

  if (!song) return

  currentSongIndex = index

  if (audio._objectURL) {

    URL.revokeObjectURL(
      audio._objectURL
    )

  }

  const url =
    URL.createObjectURL(song.blob)

  audio._objectURL = url

  audio.src = url

  audio.play()

  isPlaying = true

  updatePlayButton()

  songTitle.textContent =
    song.name

  songArtist.textContent =
    song.artist

  updatePlayerCover(song.coverUrl)

  renderLibrary()

}

function updatePlayerCover(url) {

  if (!url) {

    playerCover.style.backgroundImage = ''

    return

  }

  playerCover.style.backgroundImage =
    `url('${url}')`

  playerCover.style.backgroundSize =
    'cover'

  playerCover.style.backgroundPosition =
    'center'

}

playBtn.addEventListener(
  'click',
  togglePlay
)

function togglePlay() {

  if (!audio.src) return

  if (isPlaying) {

    audio.pause()

    isPlaying = false

  } else {

    audio.play()

    isPlaying = true

  }

  updatePlayButton()

  renderLibrary()

}

function updatePlayButton() {

  playBtn.textContent =
    isPlaying ? '⏸' : '▶'

}

nextBtn.addEventListener(
  'click',
  nextSong
)

prevBtn.addEventListener(
  'click',
  prevSong
)

function nextSong() {

  if (library.length === 0) return

  currentSongIndex =
    (currentSongIndex + 1)
    % library.length

  playSong(currentSongIndex)

}

function prevSong() {

  if (library.length === 0) return

  currentSongIndex =
    (
      currentSongIndex - 1 +
      library.length
    ) % library.length

  playSong(currentSongIndex)

}

audio.addEventListener(
  'ended',
  nextSong
)

audio.addEventListener(
  'timeupdate',
  () => {

    if (!audio.duration) return

    progressBar.value =
      (
        audio.currentTime /
        audio.duration
      ) * 100

    currentTimeEl.textContent =
      formatTime(audio.currentTime)

    durationEl.textContent =
      formatTime(audio.duration)

  }
)

progressBar.addEventListener(
  'input',
  () => {

    audio.currentTime =
      (
        progressBar.value / 100
      ) * audio.duration

  }
)

audio.volume = 0.8

volumeBar.addEventListener(
  'input',
  () => {

    audio.volume =
      volumeBar.value / 100

  }
)

function assignGenre(songId, genreId) {

  const song =
    getSongById(songId)

  if (!song) return

  song.genreId =
    genreId ? Number(genreId) : null

  saveMeta()

  renderLibrary()

}

menuItems.forEach(
  (item, index) => {

    item.addEventListener(
      'click',
      () => {

        menuItems.forEach(li =>
          li.classList.remove('active')
        )

        pages.forEach(page =>
          page.classList.remove(
            'active-page'
          )
        )

        item.classList.add('active')

        pages[index]
          .classList.add('active-page')

      }
    )

  }
)

function openPlaylistPage() {

  menuItems.forEach(li =>
    li.classList.remove('active')
  )

  pages.forEach(page =>
    page.classList.remove(
      'active-page'
    )
  )

  menuItems[3]
    .classList.add('active')

  pages[3]
    .classList.add('active-page')
}

function getSongById(id) {

  return library.find(
    s => s.id === id
  )
}

function formatTime(time) {

  if (isNaN(time)) {
    return '0:00'
  }

  const minutes =
    Math.floor(time / 60)

  const seconds =
    Math.floor(time % 60)
      .toString()
      .padStart(2, '0')

  return `${minutes}:${seconds}`
}

function removeExtension(filename) {

  return filename.replace(
    /\.[^/.]+$/,
    ''
  )
}

window.addEventListener(
  'beforeunload',
  () => {

    Object.values(coverMap)
      .forEach(url => {

        URL.revokeObjectURL(url)

      })

    if (audio._objectURL) {

      URL.revokeObjectURL(
        audio._objectURL
      )

    }

  }
)

