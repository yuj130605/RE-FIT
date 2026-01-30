// src/types/master.ts

export interface BodyType {
  id: number
  name: string
}

export interface Category {
  id: number
  name: string
  parentId?: number | null
}

export interface Style {
  id: number
  name: string
}