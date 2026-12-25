import { execFileSync } from 'node:child_process'
import { request } from 'node:http'
import { readFile, stat, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import assert from 'node:assert/strict'

export async function testApi(dir, desktop) {
  const file = dir + '/.local/state/frameboard/api.json'
  const project = async () => JSON.parse(await readFile(dir + '/project/board.json', 'utf8'))
  const load = async () => JSON.parse(await readFile(file, 'utf8'))
  await assert.rejects(load)
  await desktop('api-read')
  await delay(450)
  assert.equal((await stat(file)).mode & 0o077, 0)
  const first = await load()
  let session = first
  async function send(q, error, headers = {}) {
    const res = await new Promise((resolve, reject) =>
      request(
        'http://127.0.0.1:' + session.port + '/v1',
        {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + session.token,
            'Content-Type': 'application/json',
            ...headers,
          },
        },
        resolve,
      )
        .on('error', reject)
        .end(JSON.stringify(q)),
    )
    let body = ''
    for await (const part of res) body += part
    const data = JSON.parse(body)
    assert.equal(data.error, error, q.op + ' returned ' + (data.error || res.statusCode))
    assert.equal(res.statusCode === 200, !error)
    return data
  }
  const status = () => send({ op: 'status' })
  const start = await status()
  assert.equal(start.mode, 'read')
  assert.equal(start.scenes.length, 4)
  assert.equal(start.gallery.length, 4)
  await send({ op: 'status' }, 'forbidden', { Host: 'example.invalid' })
  await send({ op: 'status' }, 'forbidden', { 'Sec-Fetch-Mode': 'cors' })
  await send({ op: 'status' }, 'forbidden', { Origin: 'https://example.invalid' })
  await send({ op: 'status' }, 'forbidden', { Authorization: 'Bearer invalid' })
  await send({ op: 'create', changes: { title: 'refused' }, revision: start.revision }, 'read_only')
  await desktop('api-stop')
  await delay(200)
  await assert.rejects(load)
  await assert.rejects(status)
  await desktop('api-write')
  await delay(450)
  session = await load()
  assert(session.token !== first.token)
  await send({ op: 'status' }, 'forbidden', { Authorization: 'Bearer ' + first.token })
  let s = await status()
  const run = async (op, options = {}) => (s = await send({ op, ...options, revision: s.revision }))
  await send({ op: 'create', changes: { title: 'old' }, revision: start.revision }, 'stale')
  await send({ op: 'create', changes: { path: 'ignored' }, revision: s.revision }, 'invalid')
  await send({ op: 'create', changes: { duration: -1 }, revision: s.revision }, 'invalid')
  await run('create', { changes: { title: 'Platform', duration: 3, galleryId: s.gallery[0].id } })
  const id = s.affected
  assert.equal((await project()).scenes.at(-1).title, 'Platform')
  assert((await desktop('read')).platform)
  await run('edit', { id, changes: { duration: 5, transition: 'Überblendung' } })
  await run('move', { id, position: 1 })
  assert.equal(s.scenes[0].id, id)
  await run('undo')
  assert.equal(s.scenes.at(-1).id, id)
  await run('redo')
  await run('open', { id })
  assert.equal(s.draft, id)
  assert((await desktop('read')).editing)
  await run('edit', { id, changes: { cameraMove: { start: [0, 0, 1280], end: [320, 180, 640] } } })
  const scene = async () => (await send({ op: 'scene', id })).scene
  const camera = (await scene()).marks
  assert.deepEqual(
    camera.map((m) => m.type),
    ['start', 'zoom'],
  )
  assert.equal((await project()).scenes[0].marks.length, 0)
  await run('undo')
  assert.equal((await scene()).marks.length, 0)
  await run('redo')
  assert.deepEqual((await scene()).marks, camera)
  await run('edit', {
    id,
    changes: { add: { type: 'pip', a: [60, 50], b: [300, 180], galleryId: s.gallery[1].id } },
  })
  const layer = (await scene()).marks.at(-1).id
  assert.equal((await desktop('read')).layer, layer)
  await run('edit', { id, changes: { mark: { id: layer, opacity: 0.6, name: 'Test' } } })
  assert.equal((await scene()).marks.at(-1).layer.opacity, 0.6)
  await run('preview', { id })
  assert((await desktop('read')).preview)
  await run('stop')
  await run('save', { id })
  assert(!s.draft)
  assert.equal((await project()).scenes[0].marks.at(-1).id, layer)
  await run('undo')
  assert.equal((await project()).scenes[0].marks.length, 0)
  const blocks = [
    ...(await readFile('skills/frameboard/SKILL.md', 'utf8')).matchAll(/```python\n([\s\S]*?)```/g),
  ]
  assert.equal(blocks.length, 2)
  execFileSync('python3', ['-I', '-c', blocks.map((m) => m[1]).join('\n')], {
    env: { ...process.env, HOME: dir },
  })
  const created = (await project()).scenes.at(-1)
  assert.equal(created.duration, 5)
  assert.deepEqual(
    created.marks.map((m) => m.type),
    ['start', 'zoom'],
  )
  s = await status()
  await run('undo')
  assert.equal((await project()).scenes.at(-1).marks.length, 0)
  await run('open', { id: created.id })
  const disk = await project()
  disk.title = 'External update'
  await writeFile(dir + '/project/board.json', JSON.stringify(disk))
  await send(
    { op: 'edit', id: created.id, revision: s.revision, changes: { transition: 'Schwarzblende' } },
    'external_change',
  )
  assert.equal((await project()).title, 'External update')
  console.log('Portable skill and external file conflict OK')
  await desktop('api-stop')
  await delay(300)
  console.log(
    'API access, rotation, stale writes, validation, GUI, auto-save, draft, history, camera, gallery, layers and preview OK',
  )
  return async (page) => {
    await desktop('api-write')
    await delay(550)
    session = await load()
    s = await status()
    const id = s.draft
    assert(id && !s.canSave)
    await send({ op: 'save', revision: s.revision, id }, 'protected_draft')
    await run('edit', {
      id,
      changes: {
        add: {
          type: 'pen',
          points: [
            [20, 10],
            [40, 50],
          ],
        },
      },
    })
    const pen = page.locator('.drawing [data-kind=pen]')
    await pen.waitFor()
    const mark = (await send({ op: 'scene', id })).scene.marks.at(-1)
    assert.equal(await pen.getAttribute('data-object'), mark.id)
    await run('undo')
    await pen.waitFor({ state: 'detached' })
    await desktop('draw')
    await pen.waitFor()
    await send({ op: 'undo', revision: s.revision }, 'stale')
    await desktop('undo')
    await pen.waitFor({ state: 'detached' })
    await desktop('api-stop')
    console.log(
      'API changes reach LAN with matching ID, personal draft protected, concurrent desktop edit rejected OK',
    )
  }
}
