import useLanguage from '@shared/i18n/useLanguage'
import { useState, useEffect } from 'react'
import { Select } from 'antd'
import { loadDirectory } from '@/api/Auth/Organization'
import type { Employee } from '@/types/Auth/Organization'
export default function EmployeePicker({
  userId,
  disabled,
  value,
  onChange
}: {
  userId: number | null
  disabled: boolean
  value?: number
  onChange?: (id: number) => void
}) {
  const {
    reference: { text }
  } = useLanguage()
  const [employees, setEmployees] = useState<Employee[]>()
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    if (!value) return
    const controller = new AbortController()
    loadDirectory(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setEmployees(data.employees)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [userId, value])
  async function load() {
    if (loading || employees) return
    setLoading(true)
    try {
      setEmployees((await loadDirectory(new AbortController().signal)).employees)
    } catch {
      setEmployees(undefined)
    } finally {
      setLoading(false)
    }
  }
  return (
    <Select<number>
      value={value || 0}
      showSearch={{ optionFilterProp: 'label' }}
      loading={loading}
      onOpenChange={(open) => {
        if (open) void load()
      }}
      disabled={disabled}
      onChange={(id) => onChange?.(id)}
      options={[
        { value: 0, label: text('User.Unlinked') },
        ...(employees ?? [])
          .filter((e) => !e.authUserId || e.authUserId === userId)
          .map((e) => ({ value: e.id, label: e.empName + ' · ' + e.empCode }))
      ]}
    />
  )
}
