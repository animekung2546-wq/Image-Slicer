import type { LayoutPreset, PageSize } from './types'

export const PAGE_SIZES: PageSize[] = [
  { id: 'a4', label: 'A4 (210 × 297 mm)', width: 595.28, height: 841.89 },
  { id: 'letter', label: 'Letter (8.5 × 11 in)', width: 612, height: 792 },
]

export const LAYOUT_PRESETS: LayoutPreset[] = [
  {
    id: '2-horizontal',
    label: '2 ส่วน — ซ้าย / ขวา',
    cells: [
      { id: 'left', label: 'ซ้าย', x: 0, y: 0, width: 0.5, height: 1 },
      { id: 'right', label: 'ขวา', x: 0.5, y: 0, width: 0.5, height: 1 },
    ],
  },
  {
    id: '2-vertical',
    label: '2 ส่วน — บน / ล่าง',
    cells: [
      { id: 'top', label: 'บน', x: 0, y: 0.5, width: 1, height: 0.5 },
      { id: 'bottom', label: 'ล่าง', x: 0, y: 0, width: 1, height: 0.5 },
    ],
  },
  {
    id: '3-row',
    label: '3 ส่วน — แนวนอน',
    cells: [
      { id: 'left', label: 'ซ้าย', x: 0, y: 0, width: 1 / 3, height: 1 },
      { id: 'center', label: 'กลาง', x: 1 / 3, y: 0, width: 1 / 3, height: 1 },
      { id: 'right', label: 'ขวา', x: 2 / 3, y: 0, width: 1 / 3, height: 1 },
    ],
  },
  {
    id: '4-grid',
    label: '4 ส่วน — 2×2 (QR มุม)',
    cells: [
      { id: 'top-left', label: 'ซ้ายบน', x: 0, y: 0.5, width: 0.5, height: 0.5 },
      { id: 'bottom-left', label: 'ซ้ายล่าง', x: 0, y: 0, width: 0.5, height: 0.5 },
      { id: 'top-right', label: 'ขวาบน', x: 0.5, y: 0.5, width: 0.5, height: 0.5 },
      { id: 'bottom-right', label: 'ขวาล่าง', x: 0.5, y: 0, width: 0.5, height: 0.5 },
    ],
  },
]

export function getLayoutById(id: string): LayoutPreset {
  return LAYOUT_PRESETS.find((layout) => layout.id === id) ?? LAYOUT_PRESETS[3]
}

export function getPageSizeById(id: string): PageSize {
  return PAGE_SIZES.find((size) => size.id === id) ?? PAGE_SIZES[0]
}
