import { renderComposition } from './renderFrame'
import { isLayer } from '@/project/layers/effects'
import { language, tr, term } from '@/app/i18n'
import fontUrl from '@expo-google-fonts/klee-one/400Regular/KleeOne_400Regular.ttf?url'
import { jsPDF } from 'jspdf'
import { download, dataUrl } from '@/project/storage/files'
import { number, type Board } from '@/project/model'
import { columns } from '@/project/columns'
import { timeline, seconds } from '@/project/timeline/time'
import { motion, transitionTime } from '@/project/timeline/motion'
/**
 * Lay out storyboard pages and illustrations.
 * @param board - Current storyboard.
 * @param annotated - Whether to include direction marks.
 * @returns A promise resolving to the generated PDF.
 */
export async function makePdf(board: Board, annotated: boolean) {
  const pdf = new jsPDF({ format: 'a4', unit: 'mm', compress: true })
  const unicode =
    language.value === 'ja' ||
    board.scenes.some((s) =>
      [
        s.title,
        s.shot,
        s.action,
        s.direction,
        s.acting,
        s.mood,
        s.lighting,
        s.effects,
        s.sound,
        s.music,
        s.dialogue,
        s.lyrics,
      ].some((text) => /[^\u0000-\u00ff]/u.test(text)),
    ) ||
    /[^\u0000-\u00ff]/u.test(board.title + (board.track?.label || ''))
  const font = unicode ? 'Klee' : 'helvetica'
  if (unicode) {
    const blob = await (await fetch(fontUrl)).blob()
    pdf.addFileToVFS('Klee.ttf', (await dataUrl(blob)).split(',')[1])
    pdf.addFont('Klee.ttf', font, 'normal')
    pdf.setFont(font)
  }
  pdf.setLanguage(language.value)
  const { shots } = timeline(board)
  for (const [i, s] of board.scenes.entries()) {
    if (i) pdf.addPage()
    pdf.setTextColor('#1e293b').setFontSize(12).text(board.title, 16, 16)
    pdf.text(number(i) + '  /  ' + board.scenes.length, 194, 16, { align: 'right' })
    const canvas = await renderComposition(s, board.scenes, annotated)
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 16, 22, 178, 100)
    let y = 134
    const rows = [
      [tr('scene') + ' ' + number(i), s.title],
      [
        tr('camera'),
        [
          term(s.shot),
          term(motion(s.marks)),
          tr('start') + ' ' + seconds(shots[i].start) + ' s',
          seconds(s.duration) + ' s',
          term(s.transition) +
            (s.transition === 'Schnitt' ? '' : ' ' + seconds(transitionTime(s)) + ' s'),
        ]
          .filter(Boolean)
          .join('   /   '),
      ],
      ...s.marks.filter(isLayer).map((m) => {
        const l = m.layer
        const src = board.scenes.findIndex((row) => row.id === l.source)
        return [
          tr(m.type),
          [
            src >= 0 ? tr('scene') + ' ' + number(src) : l.image ? tr('fileImage') : tr('paper'),
            seconds(Math.max(0, l.from ?? 0) * s.duration) +
              '–' +
              seconds(Math.min(1, l.to ?? 1) * s.duration) +
              ' s',
            tr(l.entry || 'instant'),
            Math.round((l.opacity ?? 1) * 100) + ' %',
            l.hidden ? tr('hideLayer') : '',
          ]
            .filter(Boolean)
            .join(' / '),
        ]
      }),
      ...columns.map((key) => [
        tr(key === 'sound' ? 'sounds' : key),
        key === 'track' ? board.track?.label || '' : s[key],
      ]),
    ]
    for (const [label, value] of rows) {
      if (!value) continue
      pdf.setFontSize(11).setFont(font, 'normal')
      const lines: string[] = pdf.splitTextToSize(value, 131)
      for (const [n, line] of lines.entries()) {
        if (y > 281) {
          pdf.addPage()
          y = 18
        }
        if (!n) pdf.setFont(font, unicode ? 'normal' : 'bold').text(label, 16, y, { maxWidth: 45 })
        pdf.setFont(font, 'normal').text(line, 63, y)
        y += 5.5
      }
      y += 2.5
    }
  }
  return pdf.output('blob')
}
/**
 * Generate and save the storyboard PDF.
 * @param board - Current storyboard.
 * @param annotated - Whether to include direction marks.
 * @returns A promise that resolves on completion.
 */
export async function exportPdf(board: Board, annotated: boolean) {
  await download(await makePdf(board, annotated), (board.title || tr('board')) + '.pdf')
}
