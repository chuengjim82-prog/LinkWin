export interface LoginRequest {
  userName: string
  password: string
}

export interface LoginResult extends Partial<import('@shared/sso').SessionLanguage> {
  token: string
  expiresIn: number
  userName: string
  nickName: string
}

export interface GrantedApp {
  id: number
  appsCode: string
  appsName: string
}

export interface MenuNode {
  deniedActions?: string[]
  id: number
  parentId: number
  menuCode?: string
  menuName: string
  names?: Record<string, string>
  nameLtId?: number
  menuUrl: string
  menuIcon: string
  isExpand?: boolean | null
  children: MenuNode[]
}
