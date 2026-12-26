/**
 * Assemble the staggered ten-layer example from the bundled scene and extracted artwork.
 * @param demo - Source storyboard whose first scene supplies the default fields.
 * @param background - Platform image as a PNG data URL.
 * @param cells - Individual PNG data URLs in sheet order.
 * @returns The example board and its embedded assets.
 */
export function layerExample(demo, background, cells) {
  const scene = {
    ...demo.scenes[0],
    title: 'Zehn Figuren',
    image: 'platform.png',
    duration: 8,
    marks: [],
    camera: 'Statisch',
    action: 'Zehn Figuren erscheinen zeitversetzt in drei Gruppen.',
    direction: 'Drei Reihen mit eigenen Einsätzen. Die vordere Gruppe erscheint zuletzt.',
    acting: 'Blick in dieselbe Richtung.',
    effects: 'Einblenden, Aufwischen und Bewegung überlagern sich.',
    mood: 'Gespanntes Warten',
  }
  const board = {
    title: 'Zehn Ebenen',
    scenes: [scene],
    offset: 0,
    gallery: [{ id: 'platform', image: scene.image, title: 'Hintergrund' }],
  }
  const assets = {
    [scene.image]: background,
  }
  // The five-by-two sheet is drawn on transparent paper. Each cell becomes a
  // separate raster asset in the project so the gallery can also reuse it.
  const cast = [
    ['Noa', 130, 332, 236],
    ['Emil', 309, 324, 258],
    ['Sora', 523, 310, 264],
    ['Yuki', 820, 335, 220],
    ['Lio', 220, 332, 345],
    ['Ari', 656, 326, 337],
    ['Sam', 956, 325, 347],
    ['Lea', 394, 283, 437],
    ['Kian', 1152, 270, 450],
    ['Mio', 74, 330, 390],
  ]
  for (const [i, [name, x, y, h]] of cast.entries()) {
    const image = 'person-' + i + '.png'
    assets[image] = cells[i]
    board.gallery.push({ id: 'person-' + i, title: name, image })
    const w = Math.round((h * 296) / 496)
    const layer = {
      name,
      image,
      from: i < 4 ? 0 : i < 7 ? 0.125 : 0.25,
      to: 1,
      entry: i < 4 ? 'fadeIn' : i < 7 ? 'wipeIn' : 'fadeIn',
    }
    if (i === 7 || i === 8)
      layer.travel = [
        [500, 400],
        [i === 7 ? 555 : 445, 400],
      ]
    scene.marks.push({
      type: 'pip',
      a: [Math.max(0, x - w / 2), y],
      b: [Math.min(1280, x + w / 2), y + h],
      color: '#974887',
      width: 3,
      layer,
    })
  }
  return { board, assets }
}
