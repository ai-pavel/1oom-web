// Retire the old /play/ worker after its open tabs close. Keep game data in IDBFS.
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const prefix = 'portarium:' + self.registration.scope + ':'
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix)) await caches.delete(key)
    }
    await self.registration.unregister()
  })())
})
