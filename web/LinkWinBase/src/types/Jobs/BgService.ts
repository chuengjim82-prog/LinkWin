export type JobRow = {
  id: number
  version: string
  active: boolean
  seconds: number
  batch: number
  timeout: number
  running: boolean
  [key: string]: string | number | boolean | null
}
export type JobKind = 'bg-service' | 'job-run' | 'order-masar'
