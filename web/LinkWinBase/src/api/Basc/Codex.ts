import { createCrudApi } from '@/api/Common/Crud'
import type { CodexDto, CodexInput } from '@/types/Basc/Codex'
import type { PagedQuery } from '@/types/Common/Api'
export const codexApi = createCrudApi<CodexDto, CodexInput, CodexInput, PagedQuery>('/basc/codex')
