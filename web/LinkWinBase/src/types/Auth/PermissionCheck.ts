export interface PermissionReport {
  apps: string[]
  issues: { app: string; kind: string; target: string }[]
}
