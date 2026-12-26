import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chapterMetadata } from '../../tools/release/examples/chapters.mjs'
import { layerExample } from '../../tools/release/examples/layers.mjs'

test('empty films contain only the metadata header', () => {
  assert.equal(chapterMetadata([]), ';FFMETADATA1\n')
})

test('chapter endpoints accumulate in milliseconds and preserve the scene titles', () => {
  const chapters = chapterMetadata([
    { title: 'Ankunft', duration: 1.25 },
    { title: 'Tür', duration: 0.75 },
  ])
  assert.equal(
    chapters,
    ';FFMETADATA1\n' +
      '[CHAPTER]\nTIMEBASE=1/1000\nSTART=0\nEND=1250\ntitle=Ankunft\n' +
      '[CHAPTER]\nTIMEBASE=1/1000\nSTART=1250\nEND=2000\ntitle=Tür\n',
  )
})

const demo = { scenes: [{ id: 'template', marks: ['original'] }] }
const cells = Array.from({ length: 10 }, (_, index) => 'image-' + index)

test('each gallery entry resolves to the corresponding layer artwork', () => {
  const { board, assets } = layerExample(demo, 'background', cells)
  assert.equal(board.gallery.length, 11)
  assert.equal(assets[board.scenes[0].image], 'background')
  for (const [index, cell] of cells.entries()) {
    const { image, title } = board.gallery[index + 1]
    const { layer } = board.scenes[0].marks[index]
    assert.equal(layer.image, image)
    assert.equal(layer.name, title)
    assert.equal(assets[image], cell)
  }
})

test('layer timing and motion keep the three entrance groups distinct', () => {
  const { board } = layerExample(demo, 'background', cells)
  const layers = board.scenes[0].marks.map((mark) => mark.layer)
  assert.deepEqual(
    layers.map((layer) => layer.from),
    [0, 0, 0, 0, 0.125, 0.125, 0.125, 0.25, 0.25, 0.25],
  )
  assert.deepEqual(
    layers.filter((layer) => layer.travel).map((layer) => layer.travel[1]),
    [
      [555, 400],
      [445, 400],
    ],
  )
})

test('example creation leaves the source project and previous runs unchanged', () => {
  const first = layerExample(demo, 'first', cells)
  const second = layerExample(demo, 'second', cells)
  assert.equal(first.assets['platform.png'], 'first')
  assert.equal(second.assets['platform.png'], 'second')
  assert.notEqual(first.board.scenes[0].marks, second.board.scenes[0].marks)
  assert.deepEqual(demo.scenes[0].marks, ['original'])
})
