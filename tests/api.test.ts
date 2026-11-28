import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import test from 'node:test'
import { createApp } from '../server/app.js'
import { createDatabase } from '../server/db.js'

interface CatalogData {
  titles: { id: string; poster: string; kids: boolean }[]
  myList: string[]
  progress: { titleId: string; seconds: number }[]
}

async function startServer() {
  const db = createDatabase(':memory:')
  const server = createApp(db).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const { port } = server.address() as AddressInfo
  const baseUrl = `http://127.0.0.1:${port}`
  let cookie = ''

  async function call(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers)
    if (init.body && !headers.has('content-type')) headers.set('content-type', 'application/json')
    if (cookie) headers.set('cookie', cookie)
    const response = await fetch(`${baseUrl}/api${path}`, { ...init, headers })
    const setCookie = response.headers.get('set-cookie')
    if (setCookie) {
      const pair = setCookie.split(';')[0]
      cookie = pair.endsWith('=') ? '' : pair
    }
    const text = await response.text()
    return { response, body: text ? JSON.parse(text) : null }
  }

  return {
    call,
    baseUrl,
    getCookie: () => cookie,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  }
}

test('API: auth, profiles, catalog, watchlist, progress and uploads', async (t) => {
  const { call, baseUrl, getCookie, close } = await startServer()
  t.after(close)

  await t.test('session is empty before sign in', async () => {
    const { response, body } = await call('/session')
    assert.equal(response.status, 200)
    assert.equal(body.user, null)
    assert.equal(body.profiles.length, 0)
  })

  await t.test('signup creates an account and first profile', async () => {
    const { response, body } = await call('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email: 'test@example.com', password: 'secret123', name: 'Tester' }),
    })
    assert.equal(response.status, 201)
    assert.equal(body.user.email, 'test@example.com')
    assert.equal(body.profiles.length, 1)
    assert.equal(body.activeProfile.name, 'Tester')
  })

  await t.test('session survives the cookie', async () => {
    const { body } = await call('/session')
    assert.equal(body.user.email, 'test@example.com')
    assert.equal(body.activeProfile.name, 'Tester')
  })

  await t.test('catalog contains the seeded demo titles', async () => {
    const { response, body } = await call('/catalog')
    assert.equal(response.status, 200)
    assert.equal(body.titles.length >= 24, true)
    assert.equal(body.titles[0].poster.startsWith('/assets/posters/'), true)
    assert.deepEqual(body.myList, [])
  })

  await t.test('watchlist add and remove', async () => {
    const added = await call('/my-list/aurora-skies', { method: 'POST' })
    assert.equal(added.response.status, 200)
    let { body } = (await call('/catalog')) as { body: CatalogData }
    assert.equal(body.myList.includes('aurora-skies'), true)

    const removed = await call('/my-list/aurora-skies', { method: 'DELETE' })
    assert.equal(removed.response.status, 200)
    ;({ body } = (await call('/catalog')) as { body: CatalogData })
    assert.equal(body.myList.includes('aurora-skies'), false)
  })

  await t.test('progress is stored per profile', async () => {
    const saved = await call('/progress/aurora-skies', {
      method: 'POST',
      body: JSON.stringify({ seconds: 125, duration: 1320 }),
    })
    assert.equal(saved.response.status, 200)
    const { body } = await call('/catalog')
    const record = body.progress.find((item: { titleId: string }) => item.titleId === 'aurora-skies')
    assert.equal(record.seconds, 125)
  })

  await t.test('profiles can be created, selected and deleted', async () => {
    const created = await call('/profiles', {
      method: 'POST',
      body: JSON.stringify({ name: 'Child', avatar: '#2a9d8f', kids: true }),
    })
    assert.equal(created.response.status, 201)
    const child = created.body.profiles.find((profile: { name: string }) => profile.name === 'Child')

    const selected = await call('/profiles/select', {
      method: 'POST',
      body: JSON.stringify({ profileId: child.id }),
    })
    assert.equal(selected.response.status, 200)
    const { body } = await call('/catalog')
    assert.equal(body.titles.every((title: { kids: boolean }) => title.kids), true)

    const removed = await call(`/profiles/${child.id}`, { method: 'DELETE' })
    assert.equal(removed.response.status, 200)
    assert.equal(removed.body.profiles.length, 1)
  })

  await t.test('image upload appears in the catalog and can be deleted', async () => {
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lY0AAAAASUVORK5CYII=',
      'base64',
    )
    const response = await fetch(`${baseUrl}/api/media/upload`, {
      method: 'POST',
      headers: {
        'content-type': 'image/png',
        'x-content-type': 'image/png',
        'x-title': encodeURIComponent('My Test Image'),
        'x-genre': encodeURIComponent('Personal'),
        cookie: getCookie(),
      },
      body: png,
    })
    assert.equal(response.status, 201)
    const { title } = (await response.json()) as {
      title: { id: string; title: string; mime: string }
    }
    assert.equal(title.title, 'My Test Image')
    assert.equal(title.mime, 'image/png')

    const { body } = await call('/catalog')
    assert.equal(body.titles.some((item: { id: string }) => item.id === title.id), true)

    const deleted = await call(`/media/${title.id}`, { method: 'DELETE' })
    assert.equal(deleted.response.status, 200)
    const after = await call('/catalog')
    assert.equal(after.body.titles.some((item: { id: string }) => item.id === title.id), false)
  })

  await t.test('bad login is rejected and logout clears the session', async () => {
    const bad = await call('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'test@example.com', password: 'wrong' }),
    })
    assert.equal(bad.response.status, 401)

    const good = await call('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'test@example.com', password: 'secret123' }),
    })
    assert.equal(good.response.status, 200)

    const logout = await call('/auth/logout', { method: 'POST' })
    assert.equal(logout.response.status, 200)
    const session = await call('/session')
    assert.equal(session.body.user, null)
  })
})
