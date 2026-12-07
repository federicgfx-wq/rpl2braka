import type { Student } from '@/data/classData'

export type ExportFormat = 'png' | 'jpg' | 'pdf'

interface GroupExportOptions {
  title: string
  groups: Student[][]
}

const triggerDownload = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) => {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

const renderGroupsToCanvas = ({ title, groups }: GroupExportOptions): HTMLCanvasElement => {
  const cols = groups.length <= 2 ? groups.length : 3
  const rows = Math.ceil(groups.length / cols)

  const padding = 48
  const gap = 22
  const cardWidth = 360
  const headerHeight = 112
  const footerHeight = 44

  const rowHeights: number[] = []
  for (let r = 0; r < rows; r++) {
    let maxMembers = 0
    for (let c = 0; c < cols; c++) {
      const g = groups[r * cols + c]
      if (g && g.length > maxMembers) maxMembers = g.length
    }
    rowHeights.push(64 + maxMembers * 28 + 18)
  }

  const gridWidth = cols * cardWidth + (cols - 1) * gap
  const gridHeight = rowHeights.reduce((sum, h) => sum + h, 0) + Math.max(0, rows - 1) * gap
  const width = Math.max(760, gridWidth + padding * 2)
  const height = headerHeight + gridHeight + padding + footerHeight

  const scale = 2
  const canvas = document.createElement('canvas')
  canvas.width = width * scale
  canvas.height = height * scale

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context tidak tersedia')
  ctx.scale(scale, scale)

  // Background
  ctx.fillStyle = '#07090e'
  ctx.fillRect(0, 0, width, height)

  // Header
  ctx.fillStyle = '#38bdf8'
  ctx.font = '700 13px Inter, system-ui, sans-serif'
  ctx.fillText('XI RPL 2 · SMK BRANTAS KARANGKATES', padding, padding + 10)

  ctx.fillStyle = '#ffffff'
  ctx.font = '700 26px Inter, system-ui, sans-serif'
  ctx.fillText(title.trim() || 'Pembagian Kelompok XI RPL 2', padding, padding + 44)

  const totalMembers = groups.reduce((sum, g) => sum + g.length, 0)
  ctx.fillStyle = '#94a3b8'
  ctx.font = '500 14px Inter, system-ui, sans-serif'
  ctx.fillText(
    `${groups.length} Kelompok · ${totalMembers} Siswa`,
    padding,
    padding + 70,
  )

  // Group cards
  const startX = (width - gridWidth) / 2
  let currentY = headerHeight + 14

  for (let r = 0; r < rows; r++) {
    const rowH = rowHeights[r] ?? 180
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c
      const group = groups[idx]
      if (!group) continue

      const x = startX + c * (cardWidth + gap)
      const y = currentY

      drawRoundedRect(ctx, x, y, cardWidth, rowH, 14)
      ctx.fillStyle = '#0f141d'
      ctx.fill()
      ctx.lineWidth = 1
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)'
      ctx.stroke()

      // Card header
      ctx.fillStyle = '#ffffff'
      ctx.font = '700 16px Inter, system-ui, sans-serif'
      ctx.fillText(`Kelompok ${idx + 1}`, x + 18, y + 32)

      ctx.fillStyle = '#38bdf8'
      ctx.font = '600 12px monospace'
      ctx.textAlign = 'right'
      ctx.fillText(`${group.length} siswa`, x + cardWidth - 18, y + 31)
      ctx.textAlign = 'left'

      // Divider
      ctx.fillStyle = 'rgba(255, 255, 255, 0.09)'
      ctx.fillRect(x + 18, y + 44, cardWidth - 36, 1)

      // Members
      group.forEach((student, mIdx) => {
        const lineY = y + 70 + mIdx * 28
        ctx.fillStyle = '#64748b'
        ctx.font = '600 12px monospace'
        ctx.fillText(String(student.displayAbsen).padStart(2, '0'), x + 18, lineY)

        ctx.fillStyle = '#e2e8f0'
        ctx.font = '500 13.5px Inter, system-ui, sans-serif'
        const maxNameWidth = cardWidth - 66
        let displayName = student.name
        while (ctx.measureText(displayName).width > maxNameWidth && displayName.length > 4) {
          displayName = `${displayName.slice(0, -2)}…`
        }
        ctx.fillText(displayName, x + 46, lineY)
      })
    }
    currentY += rowH + gap
  }

  // Footer
  ctx.fillStyle = '#64748b'
  ctx.font = '500 12px monospace'
  ctx.fillText(
    `Dicetak: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}`,
    padding,
    height - 18,
  )

  return canvas
}

/**
 * Membangun file PDF 1.4 valid yang membungkus gambar JPEG beresolusi tinggi
 * tanpa memerlukan dependensi eksternal.
 */
const buildPdfFromJpeg = (jpegBytes: Uint8Array, imgWidth: number, imgHeight: number): Blob => {
  const encoder = new TextEncoder()
  const pageWidth = 595.28 // A4 width in pt
  const pageHeight = Math.max(420, Math.round((imgHeight / imgWidth) * pageWidth))

  const parts: Uint8Array[] = []
  const offsets: number[] = [0]
  let cursor = 0

  const pushStr = (str: string) => {
    const bytes = encoder.encode(str)
    parts.push(bytes)
    cursor += bytes.length
  }

  const pushBytes = (bytes: Uint8Array) => {
    parts.push(bytes)
    cursor += bytes.length
  }

  pushStr('%PDF-1.4\n')

  // 1: Catalog
  offsets.push(cursor)
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')

  // 2: Pages
  offsets.push(cursor)
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n')

  // 3: Page
  offsets.push(cursor)
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`,
  )

  // 4: Image XObject (JPEG)
  offsets.push(cursor)
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
  )
  pushBytes(jpegBytes)
  pushStr('\nendstream\nendobj\n')

  // 5: Page Content
  const contentStream = `q\n${pageWidth} 0 0 ${pageHeight} 0 0 cm\n/Im0 Do\nQ\n`
  offsets.push(cursor)
  pushStr(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`)

  // XRef
  const xrefOffset = cursor
  pushStr(`xref\n0 ${offsets.length}\n`)
  pushStr('0000000000 65535 f \n')
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  }

  pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`)

  const totalLength = parts.reduce((sum, p) => sum + p.length, 0)
  const pdfBytes = new Uint8Array(totalLength)
  let pos = 0
  for (const part of parts) {
    pdfBytes.set(part, pos)
    pos += part.length
  }

  return new Blob([pdfBytes], { type: 'application/pdf' })
}

const canvasToBlob = (canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Gagal membuat file gambar'))
      },
      mime,
      quality,
    )
  })

export async function exportGroups(format: ExportFormat, options: GroupExportOptions) {
  const canvas = renderGroupsToCanvas(options)
  const safeBase = (options.title.trim() || 'kelompok-xi-rpl-2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

  if (format === 'png') {
    const blob = await canvasToBlob(canvas, 'image/png')
    triggerDownload(blob, `${safeBase}.png`)
    return
  }

  const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', 0.95)
  if (format === 'jpg') {
    triggerDownload(jpgBlob, `${safeBase}.jpg`)
    return
  }

  const jpegBuffer = await jpgBlob.arrayBuffer()
  const pdfBlob = buildPdfFromJpeg(new Uint8Array(jpegBuffer), canvas.width, canvas.height)
  triggerDownload(pdfBlob, `${safeBase}.pdf`)
}
