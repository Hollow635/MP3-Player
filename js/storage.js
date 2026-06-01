const DB_NAME = 'MyMP3'

const DB_VERSION = 2

const STORE_SONGS = 'songs'

const STORE_COVERS = 'covers'

let db = null

function initDB() {

  return new Promise(
    (resolve, reject) => {

      const request =
        indexedDB.open(
          DB_NAME,
          DB_VERSION
        )

      request.onupgradeneeded = e => {

        const database =
          e.target.result

        if (
          !database.objectStoreNames
            .contains(STORE_SONGS)
        ) {

          const songsStore =
            database.createObjectStore(
              STORE_SONGS,
              { keyPath: 'id' }
            )

          songsStore.createIndex(
            'name',
            'name',
            { unique: false }
          )

        }

        if (
          !database.objectStoreNames
            .contains(STORE_COVERS)
        ) {

          const coversStore =
            database.createObjectStore(
              STORE_COVERS,
              { keyPath: 'songId' }
            )

          coversStore.createIndex(
            'songId',
            'songId',
            { unique: true }
          )

        }

      }

      request.onsuccess = e => {

        db = e.target.result

        resolve(db)

      }

      request.onerror = e => {

        console.error(
          'IndexedDB Error:',
          e.target.error
        )

        reject(e.target.error)

      }

    }
  )
}

function saveSong(song) {

  return new Promise(
    (resolve, reject) => {

      const tx =
        db.transaction(
          STORE_SONGS,
          'readwrite'
        )

      const store =
        tx.objectStore(STORE_SONGS)

      store.put({

        id: song.id,

        name: song.name,

        blob: song.blob

      })

      tx.oncomplete =
        () => resolve()

      tx.onerror =
        e => reject(e.target.error)

    }
  )
}

function loadSongs() {

  return new Promise(
    (resolve, reject) => {

      const tx =
        db.transaction(
          STORE_SONGS,
          'readonly'
        )

      const store =
        tx.objectStore(STORE_SONGS)

      const request =
        store.getAll()

      request.onsuccess =
        e => resolve(e.target.result)

      request.onerror =
        e => reject(e.target.error)

    }
  )
}

function deleteSongFromDB(songId) {

  return new Promise(
    (resolve, reject) => {

      const tx =
        db.transaction(
          STORE_SONGS,
          'readwrite'
        )

      const store =
        tx.objectStore(STORE_SONGS)

      store.delete(songId)

      tx.oncomplete =
        () => resolve()

      tx.onerror =
        e => reject(e.target.error)

    }
  )
}

function clearSongs() {

  return new Promise(
    (resolve, reject) => {

      const tx =
        db.transaction(
          STORE_SONGS,
          'readwrite'
        )

      const store =
        tx.objectStore(STORE_SONGS)

      store.clear()

      tx.oncomplete =
        () => resolve()

      tx.onerror =
        e => reject(e.target.error)

    }
  )
}


function saveCover(
  songId,
  coverBlob
) {

  return new Promise(
    (resolve, reject) => {

      const tx =
        db.transaction(
          STORE_COVERS,
          'readwrite'
        )

      const store =
        tx.objectStore(STORE_COVERS)

      store.put({

        songId,

        blob: coverBlob

      })

      tx.oncomplete =
        () => resolve()

      tx.onerror =
        e => reject(e.target.error)

    }
  )
}

function loadAllCovers() {

  return new Promise(
    (resolve, reject) => {

      const tx =
        db.transaction(
          STORE_COVERS,
          'readonly'
        )

      const store =
        tx.objectStore(STORE_COVERS)

      const request =
        store.getAll()

      request.onsuccess =
        e => resolve(e.target.result)

      request.onerror =
        e => reject(e.target.error)

    }
  )

}

function deleteCover(songId) {

  return new Promise(
    (resolve, reject) => {

      const tx =
        db.transaction(
          STORE_COVERS,
          'readwrite'
        )

      const store =
        tx.objectStore(STORE_COVERS)

      store.delete(songId)

      tx.oncomplete =
        () => resolve()

      tx.onerror =
        e => reject(e.target.error)

    }
  )

}
