export interface CodexInput {
  code: string
  name: string
  prefix: string
  datePart: string | null
  numBreak: string
  numLength: number
  numStart: number
  numLast: number | null
  dateLast: string | null
  isActived: boolean
  remark: string | null
}
export type CodexDto = CodexInput & { id: number }
