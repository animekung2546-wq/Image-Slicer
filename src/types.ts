export type LayoutId = '2-horizontal' | '2-vertical' | '3-row' | '4-grid'

export interface LayoutCell {
  id: string
  label: string
  x: number
  y: number
  width: number
  height: number
}

export interface LayoutPreset {
  id: LayoutId
  label: string
  cells: LayoutCell[]
}

export type PageSizeId = 'a4' | 'letter'

export interface PageSize {
  id: PageSizeId
  label: string
  width: number
  height: number
}

export interface SlotImage {
  file: File
  previewUrl: string
}

export interface FileItem {
  id: string
  file: File
  previewUrl: string
}

