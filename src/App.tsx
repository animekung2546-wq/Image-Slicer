import { useCallback, useEffect, useMemo, useState } from 'react'
import './App.css'
import { getLayoutById, getPageSizeById, LAYOUT_PRESETS, PAGE_SIZES } from './layouts'
import { generateLayoutPdf, validateImageFile } from './pdfGenerator'
import type { LayoutId, PageSizeId, FileItem } from './types'

const IMAGE_ACCEPT = 'image/png,image/jpeg,image/jpg'

let nextUniqueId = 0
function createFileItem(file: File): FileItem {
  return {
    id: `${file.name}-${Date.now()}-${nextUniqueId++}`,
    file,
    previewUrl: URL.createObjectURL(file),
  }
}

function revokeFileItems(items: (FileItem | null)[]) {
  for (const item of items) {
    if (item) {
      URL.revokeObjectURL(item.previewUrl)
    }
  }
}


async function savePdfBlob(blob: Blob, filename: string) {
  if (typeof window.showSaveFilePicker === 'function') {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: filename,
        types: [
          {
            description: 'PDF',
            accept: { 'application/pdf': ['.pdf'] },
          },
        ],
      })
      const writable = await handle.createWritable()
      await writable.write(blob)
      await writable.close()
      return 'saved'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled'
      }
    }
  }

  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
  return 'downloaded'
}

function App() {
  const [layoutId, setLayoutId] = useState<LayoutId>('4-grid')
  const [pageSizeId, setPageSizeId] = useState<PageSizeId>('a4')
  const [files, setFiles] = useState<(FileItem | null)[]>([])
  const [currentPage, setCurrentPage] = useState<number>(0)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)

  const layout = useMemo(() => getLayoutById(layoutId), [layoutId])
  const pageSize = useMemo(() => getPageSizeById(pageSizeId), [pageSizeId])

  const totalCells = layout.cells.length

  const totalPages = useMemo(() => {
    // Determine the active size based on the last non-null element in files
    let lastFilledIndex = -1
    for (let i = files.length - 1; i >= 0; i--) {
      if (files[i]) {
        lastFilledIndex = i
        break
      }
    }
    if (lastFilledIndex === -1) return 1
    return Math.max(1, Math.ceil((lastFilledIndex + 1) / totalCells))
  }, [files, totalCells])

  useEffect(() => {
    if (currentPage >= totalPages) {
      setCurrentPage(Math.max(0, totalPages - 1))
    }
  }, [currentPage, totalPages])

  useEffect(() => {
    return () => {
      revokeFileItems(files)
    }
  }, [])

  const filledCount = useMemo(
    () => files.filter(Boolean).length,
    [files],
  )

  const assignImageToSlot = useCallback((cellId: string, file: File) => {
    const validationError = validateImageFile(file)
    if (validationError) {
      setError(validationError)
      return
    }

    setError(null)
    const cellIndex = layout.cells.findIndex((c) => c.id === cellId)
    if (cellIndex === -1) return

    const fileIndex = currentPage * totalCells + cellIndex

    setFiles((current) => {
      const next = [...current]
      while (next.length <= fileIndex) {
        next.push(null)
      }
      const previous = next[fileIndex]
      if (previous) {
        URL.revokeObjectURL(previous.previewUrl)
      }
      next[fileIndex] = createFileItem(file)
      return next
    })
  }, [currentPage, totalCells, layout.cells])

  const clearSlot = useCallback((cellId: string) => {
    const cellIndex = layout.cells.findIndex((c) => c.id === cellId)
    if (cellIndex === -1) return

    const fileIndex = currentPage * totalCells + cellIndex

    setFiles((current) => {
      const next = [...current]
      if (fileIndex < next.length) {
        const previous = next[fileIndex]
        if (previous) {
          URL.revokeObjectURL(previous.previewUrl)
        }
        next.splice(fileIndex, 1)
      }
      return next
    })
  }, [currentPage, totalCells, layout.cells])

  const clearAll = useCallback(() => {
    setFiles((current) => {
      revokeFileItems(current)
      return []
    })
    setCurrentPage(0)
    setStatus(null)
    setError(null)
  }, [])

  const loadImagesFromFolder = useCallback(
    (uploadedFilesList: FileList | null) => {
      if (!uploadedFilesList || uploadedFilesList.length === 0) {
        return
      }

      const imageFiles = Array.from(uploadedFilesList)
        .filter((file) => file.type.startsWith('image/'))
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))

      if (imageFiles.length === 0) {
        setError('ไม่พบไฟล์ภาพในโฟลเดอร์')
        return
      }

      setError(null)

      setFiles((current) => {
        revokeFileItems(current)
        return imageFiles.map((file) => createFileItem(file))
      })

      setCurrentPage(0)

      const calculatedPages = Math.max(1, Math.ceil(imageFiles.length / totalCells))
      setStatus(`โหลด ${imageFiles.length} ภาพจากโฟลเดอร์สำเร็จ (จะสร้าง PDF ทั้งหมด ${calculatedPages} หน้า)`)
    },
    [totalCells],
  )

  const handleGenerate = async () => {
    if (filledCount === 0) {
      setError('กรุณาใส่ภาพอย่างน้อย 1 ช่อง')
      return
    }

    setIsGenerating(true)
    setError(null)
    setStatus(null)

    try {
      const rawFiles = files.map((f) => f?.file).filter((f): f is File => !!f)
      const pdfBytes = await generateLayoutPdf(pageSize, layout.cells, rawFiles)
      const blob = new Blob([pdfBytes.slice()], { type: 'application/pdf' })
      const result = await savePdfBlob(blob, `layout-${layout.id}.pdf`)

      if (result === 'saved') {
        setStatus('บันทึก PDF สำเร็จ')
      } else if (result === 'downloaded') {
        setStatus('ดาวน์โหลด PDF สำเร็จ')
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'สร้าง PDF ไม่สำเร็จ'
      setError(message)
    } finally {
      setIsGenerating(false)
    }
  }


  return (
    <div className="app">
      <header className="header">
        <div className="brand-mark">
          <span className="brand-kicker">Print prep</span>
          <h1>PDF Image Layout</h1>
          <p className="maker-credit">
            <span className="maker-label">Make By</span>
            <span className="maker-name">Mamon</span>
          </p>
        </div>
        <p className="subtitle">
          วางภาพ (เช่น QR) ลงช่องบนแผ่นกระดาษ แล้วส่งออก PDF สำหรับพิมพ์ — รองรับหลายหน้าอัตโนมัติ
        </p>
      </header>

      <main className="main">
        <aside className="rail" aria-label="ตั้งค่า">
          <div className="rail-section">
            <h2 className="rail-title">แผ่นงาน</h2>

            <label className="field">
              <span>รูปแบบการแบ่ง</span>
              <select
                value={layoutId}
                onChange={(event) => {
                  setLayoutId(event.target.value as LayoutId)
                  setCurrentPage(0)
                }}
              >
                {LAYOUT_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>ขนาดกระดาษ</span>
              <select
                value={pageSizeId}
                onChange={(event) => setPageSizeId(event.target.value as PageSizeId)}
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size.id} value={size.id}>
                    {size.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="rail-section">
            <h2 className="rail-title">นำเข้าภาพ</h2>

            <label className="file-drop">
              <span className="file-drop-label">โหลดจากโฟลเดอร์</span>
              <span className="file-drop-hint">
                เรียงตามชื่อไฟล์ → ใส่ตามลำดับช่อง
              </span>
              <input
                type="file"
                accept={IMAGE_ACCEPT}
                multiple
                // @ts-expect-error webkitdirectory is non-standard but widely supported
                webkitdirectory=""
                onChange={(event) => {
                  loadImagesFromFolder(event.target.files)
                  event.target.value = ''
                }}
              />
            </label>
          </div>

          {filledCount > 0 && (
            <div className="rail-section">
              <h2 className="rail-title">ชุดงาน</h2>
              <div className="batch-info">
                <div className="info-row">
                  <span>ภาพทั้งหมด</span>
                  <strong>{filledCount}</strong>
                </div>
                <div className="info-row">
                  <span>หน้า PDF</span>
                  <strong>{totalPages}</strong>
                </div>
              </div>
              <button type="button" className="danger" onClick={clearAll}>
                ล้างรูปภาพทั้งหมด
              </button>
            </div>
          )}

          <div className="rail-section">
            <div className="actions">
              <button
                type="button"
                className="primary"
                disabled={isGenerating || filledCount === 0}
                onClick={handleGenerate}
              >
                {isGenerating ? 'กำลังสร้าง…' : `สร้าง PDF (${totalPages} หน้า)`}
              </button>
            </div>

            <div aria-live="polite">
              {status && <p className="status">{status}</p>}
              {error && <p className="error" role="alert">{error}</p>}
            </div>

            <p className="hint">
              {filledCount} รูป · หน้าละ {layout.cells.length} ช่อง
            </p>
          </div>
        </aside>

        <section className="sheet-stage" aria-label="ตัวอย่างแผ่นงาน">
          <header className="sheet-toolbar">
            <div>
              <h2>ตัวอย่างแผ่นงาน</h2>
              <p className="sheet-meta">
                หน้า {currentPage + 1} / {totalPages} · {pageSize.label}
              </p>
            </div>
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  type="button"
                  disabled={currentPage === 0}
                  onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                >
                  ย้อนกลับ
                </button>
                <span className="page-indicator">
                  <input
                    type="number"
                    min={1}
                    max={totalPages}
                    value={currentPage + 1}
                    aria-label="หมายเลขหน้า"
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10)
                      if (!isNaN(val) && val >= 1 && val <= totalPages) {
                        setCurrentPage(val - 1)
                      }
                    }}
                  />
                  <span>/ {totalPages}</span>
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages - 1}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                >
                  ถัดไป
                </button>
              </div>
            )}
          </header>

          <div className="sheet">
            <div className={`grid grid-${layout.id}`}>
              {layout.cells.map((cell, cellIndex) => {
                const absoluteIndex = currentPage * totalCells + cellIndex
                const image = files[absoluteIndex]

                return (
                  <article key={`${cell.id}-${currentPage}`} className={`slot slot-${cell.id}`}>
                    <header className="slot-header">
                      <span className="slot-label">
                        {cell.label}
                        <span className="slot-index-badge">#{absoluteIndex + 1}</span>
                      </span>
                      {image && (
                        <button type="button" className="ghost" onClick={() => clearSlot(cell.id)}>
                          ลบ
                        </button>
                      )}
                    </header>

                    <label className={`slot-body${image ? ' has-image' : ''}`}>
                      {image ? (
                        <div className="preview-image-container">
                          <img src={image.previewUrl} alt={image.file.name} />
                          <span className="file-name-badge" title={image.file.name}>
                            {image.file.name}
                          </span>
                        </div>
                      ) : (
                        <span className="placeholder">คลิกเพื่อใส่ภาพ</span>
                      )}
                      <input
                        type="file"
                        accept={IMAGE_ACCEPT}
                        onChange={(event) => {
                          const file = event.target.files?.[0]
                          if (file) {
                            assignImageToSlot(cell.id, file)
                          }
                          event.target.value = ''
                        }}
                      />
                    </label>
                  </article>
                )
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="colophon" aria-label="เครดิต">
        <span className="colophon-rule" aria-hidden="true" />
        <p className="colophon-text">
          <span className="maker-label">Make By</span>
          <span className="maker-name">Mamon</span>
        </p>
        <a
          className="site-link"
          href="https://imageslicermm.netlify.app/"
          target="_blank"
          rel="noopener noreferrer"
        >
          imageslicermm.netlify.app
        </a>
      </footer>
    </div>
  )
}


export default App
