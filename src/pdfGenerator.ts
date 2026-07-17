import { PDFDocument } from 'pdf-lib'
import type { LayoutCell, PageSize } from './types'

const IMAGE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg'])
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024
const CELL_PADDING_RATIO = 0.08

function isAllowedImage(file: File): boolean {
  return IMAGE_MIME_TYPES.has(file.type.toLowerCase()) && file.size <= MAX_FILE_SIZE_BYTES
}

async function embedImage(pdfDoc: PDFDocument, file: File) {
  const bytes = await file.arrayBuffer()

  if (file.type === 'image/png') {
    return pdfDoc.embedPng(bytes)
  }

  return pdfDoc.embedJpg(bytes)
}

function fitImageInCell(
  imageWidth: number,
  imageHeight: number,
  cellWidth: number,
  cellHeight: number,
) {
  const innerWidth = cellWidth * (1 - CELL_PADDING_RATIO * 2)
  const innerHeight = cellHeight * (1 - CELL_PADDING_RATIO * 2)
  const scale = Math.min(innerWidth / imageWidth, innerHeight / imageHeight)
  const drawWidth = imageWidth * scale
  const drawHeight = imageHeight * scale

  return {
    width: drawWidth,
    height: drawHeight,
    offsetX: (cellWidth - drawWidth) / 2,
    offsetY: (cellHeight - drawHeight) / 2,
  }
}

export async function generateLayoutPdf(
  pageSize: PageSize,
  cells: LayoutCell[],
  files: File[],
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()
  const cellsPerPage = cells.length
  const pageCount = Math.max(1, Math.ceil(files.length / cellsPerPage))

  for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
    const page = pdfDoc.addPage([pageSize.width, pageSize.height])

    for (let cellIndex = 0; cellIndex < cellsPerPage; cellIndex++) {
      const fileIndex = pageIndex * cellsPerPage + cellIndex
      if (fileIndex >= files.length) {
        break
      }

      const file = files[fileIndex]
      if (!file || !isAllowedImage(file)) {
        continue
      }

      const cell = cells[cellIndex]
      const cellX = cell.x * pageSize.width
      const cellY = cell.y * pageSize.height
      const cellWidth = cell.width * pageSize.width
      const cellHeight = cell.height * pageSize.height

      const embedded = await embedImage(pdfDoc, file)
      const fitted = fitImageInCell(
        embedded.width,
        embedded.height,
        cellWidth,
        cellHeight,
      )

      page.drawImage(embedded, {
        x: cellX + fitted.offsetX,
        y: cellY + fitted.offsetY,
        width: fitted.width,
        height: fitted.height,
      })
    }
  }

  return pdfDoc.save()
}


export function validateImageFile(file: File): string | null {
  if (!IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
    return 'รองรับเฉพาะ PNG และ JPEG'
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'ไฟล์ใหญ่เกิน 10 MB'
  }

  return null
}
