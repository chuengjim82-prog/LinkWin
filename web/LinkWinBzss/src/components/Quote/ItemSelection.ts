import { createContext, type Dispatch, type SetStateAction } from 'react'

export const ItemSelection = createContext<[number[], Dispatch<SetStateAction<number[]>>] | null>(
  null
)
