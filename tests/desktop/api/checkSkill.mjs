import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
/**
 * Verify skill-created scenes and conflict handling after an external write.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise that resolves on completion.
 */
export async function checkSkill(fixture) {
  const { dir, project, send, run, status } = fixture
  const blocks = [
    ...(await readFile('skills/frameboard/SKILL.md', 'utf8')).matchAll(/```python\n([\s\S]*?)```/g),
  ]
  assert.equal(blocks.length, 5)
  execFileSync(
    'python3',
    [
      '-I',
      '-c',
      blocks
        .slice(0, 2)
        .map((m) => m[1])
        .join('\n'),
    ],
    {
      env: { ...process.env, HOME: dir },
    },
  )
  const created = (await project()).scenes.at(-1)
  assert.equal(created.duration, 5)
  assert.deepEqual(
    created.marks.map((m) => m.type),
    ['start', 'zoom'],
  )
  await run('undo', {}, await status())
  assert.equal((await project()).scenes.at(-1).marks.length, 0)
  const latest = await run('open', { id: created.id })
  const disk = await project()
  disk.title = 'External update'
  await writeFile(dir + '/project/board.json', JSON.stringify(disk))
  await send(
    { op: 'edit', id: created.id, revision: latest.revision, changes: { transition: 'Schwarzblende' } },
    'external_change',
  )
  assert.equal((await project()).title, 'External update')
  console.log('Portable skill and external file conflict OK')
}
