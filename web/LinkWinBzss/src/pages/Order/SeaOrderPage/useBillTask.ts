import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { loadSeaOptions } from '@/api/Order/SeaOrder'
import { ApiError } from '@/api'
import { latest, read, start, sameSource, ready } from '@/api/Doc/Recognition'
import type { BillSource, BillTask } from '@/types/Doc/Recognition'
import { newRequestId, type Detail, type Row } from './model'
import useSeaText from './useSeaText'

type Work = {
  source: BillSource
  consignees?: Row[]
  ports?: Row[]
  carriers?: Row[]
  task?: BillTask
  pending?: boolean
  error?: string
  previous?: boolean
  open?: boolean
}
export function isBill(file: Row) {
  return file.AttnType === 'BL' && !!file.OcrAction && file.ContainerId == null
}
export function isInvoice(file: Row) {
  return file.AttnType === 'Invoice' && !!file.OcrAction && file.ContainerId == null
}
export function useBillTask(order: Detail | undefined, kind: 'BL' | 'Invoice') {
  const matches = kind === 'Invoice' ? isInvoice : isBill
  const { tr } = useSeaText()
  const navigate = useNavigate()
  const [work, setWork] = useState<Work>()
  const current = useRef<AbortController | null>(null)
  const file = order?.files.find(
    (r) =>
      r.Id === work?.source.attachmentId &&
      r.FormFileId === work?.source.formFileId &&
      matches(r) &&
      r.IsUpload
  )
  useEffect(() => () => current.current?.abort(), [])
  function clear() {
    current.current?.abort()
    setWork(undefined)
  }
  function run(row: Row, force = false, automatic = false, profileCode?: string) {
    if (!order || !matches(row)) return
    clear()
    if (!row.IsUpload || !Number(row.FormFileId)) return
    const source = {
      businessId: Number(order.header.Id),
      attachmentId: Number(row.Id),
      formFileId: Number(row.FormFileId)
    }
    const controller = new AbortController()
    const signal = controller.signal
    current.current = controller
    setWork({ source, pending: true })
    const failed = tr(
      'AiFail',
      '识别未完成，可重试或手工录入',
      'Recognition incomplete. Retry or enter manually.',
      'لم يكتمل التعرف، أعد المحاولة أو أدخل يدوياً'
    )
    async function failedTask(task: BillTask) {
      let error = failed + (task.errorCode ? ' · ' + task.errorCode : '')
      if (task.errorCode === 'InputProtection') {
        error = tr(
          'AiInputProtection',
          '识别服务无法解密任务附件。请管理员检查 Docs 任务来源和密钥环，修复后点击「重新识别」，无需重新上传。',
          'Cannot decrypt the attachment. Check the Docs worker and key ring, then retry without uploading again.',
          'تعذر فك تشفير المرفق. تحقق من خدمة المستندات والمفاتيح ثم أعد المحاولة دون رفع الملف مجدداً.'
        )
      } else if (task.errorCode === 'ProviderKeyUnavailable') {
        error = tr(
          'AiProviderKeyUnavailable',
          '识别服务无法解密服务商密钥，请管理员检查 Docs 密钥环及 AI 管理中的服务商配置。',
          'Cannot decrypt the provider key. Check the Docs key ring and provider settings.',
          'تعذر فك تشفير مفتاح المزود. تحقق من المفاتيح وإعدادات المزود.'
        )
      } else if (task.errorCode === 'PdfWorkspaceUnavailable') {
        error = tr(
          'AiPdfWorkspaceUnavailable',
          'PDF 临时目录不可用，请管理员检查 Docs 的 Ai__PdfTempDirectory 配置、修改权限和磁盘空间。',
          'Check the Docs PDF workspace (Ai__PdfTempDirectory), modify permissions and disk space.',
          'تحقق من مجلد ملفات PDF المؤقت (Ai__PdfTempDirectory) وأذونات التعديل ومساحة القرص.'
        )
      } else if (task.errorCode === 'RendererUnavailable') {
        error = tr(
          'AiRendererUnavailable',
          '附件已上传，识别服务无法启动 PDF 转图工具。请联系管理员检查 pdftoppm 路径和执行权限，修复后重新识别。',
          'File uploaded. Check the pdftoppm path and permissions on the recognition server, then retry.',
          'تم رفع الملف. تحقق من مسار وأذونات pdftoppm على خادم التعرف ثم أعد المحاولة.'
        )
      } else if (task.errorCode === 'ProviderInteractiveOnly') {
        error = tr(
          'AiInteractiveOnly',
          '当前百炼套餐仅限交互式工具。请在 AI 管理中改用百炼按量付费地址和配套密钥，再重新识别。',
          'This plan is for interactive tools only. Configure a pay-as-you-go endpoint and matching key in AI management, then retry.',
          'هذه الخطة مخصصة للأدوات التفاعلية فقط. اضبط عنوان الدفع حسب الاستخدام والمفتاح المطابق ثم أعد المحاولة.'
        )
      } else if (task.errorCode === 'ProviderAddressBlocked') {
        error = tr(
          'AiAddressBlocked',
          '识别服务域名解析到了受限地址，请联系管理员检查 DNS 和代理设置。',
          'The recognition service resolved to a restricted address. Check DNS and proxy settings.',
          'تم حظر عنوان خدمة التعرف. تحقق من إعدادات DNS والوكيل.'
        )
      } else if (task.errorCode === 'ProviderArrearage') {
        error = tr(
          'AiArrearage',
          '识别服务账号欠费，请联系管理员结清费用后再重新识别。',
          'The recognition account has an overdue balance. Contact your administrator before retrying.',
          'توجد مستحقات على حساب التعرف. تواصل مع المسؤول قبل إعادة المحاولة.'
        )
      }
      try {
        const previous = await latest(source, signal, true)
        if (
          previous &&
          sameSource(previous, source) &&
          previous.id < task.id &&
          ready(previous, kind)
        ) {
          const choices = kind === 'BL' ? await loadSeaOptions(signal) : undefined
          if (!signal.aborted)
            setWork({
              source,
              task: previous,
              error,
              previous: true,
              carriers: choices?.carriers,
              consignees: choices?.consignees,
              ports: choices?.ports
            })
          return
        }
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) throw e
      }
      if (!signal.aborted) setWork({ source, task, error })
    }
    async function process() {
      let task = force ? null : await latest(source, signal)
      if (task && !sameSource(task, source)) throw new Error(failed)
      // 只在主动点击时跳过旧的附件解密或 PDF 处理失败。新任务失败直接提示，不循环提交。
      if (
        !automatic &&
        task?.statusi === 3 &&
        ['InputProtection', 'RendererUnavailable', 'PdfWorkspaceUnavailable'].includes(
          task.errorCode ?? ''
        )
      )
        task = null
      const id = task?.id ?? (await start(source, newRequestId(), signal, profileCode))
      if (!Number.isSafeInteger(id) || id <= 0) throw new Error(failed)
      const end = Date.now() + 600000
      while (!signal.aborted) {
        task ??= await read(id, signal)
        if (signal.aborted) return
        if (!sameSource(task, source) || task.id !== id) throw new Error(failed)
        if (ready(task, kind)) {
          const choices = kind === 'BL' ? await loadSeaOptions(signal) : undefined
          if (!signal.aborted)
            setWork({
              source,
              task,
              carriers: choices?.carriers,
              consignees: choices?.consignees,
              ports: choices?.ports,
              open: !automatic
            })
          return
        }
        if (task.statusi === 3) {
          await failedTask(task)
          return
        }
        if ((task.statusi !== 0 && task.statusi !== 1) || Date.now() > end) throw new Error(failed)
        await new Promise((resolve) => setTimeout(resolve, 3500))
        task = null
      }
    }
    void process().catch((e: unknown) => {
      if (signal.aborted) return
      if (e instanceof ApiError && e.status === 401) {
        void navigate('/login', { replace: true })
        return
      }
      setWork({ source, error: e instanceof Error ? e.message : failed })
    })
  }
  return {
    file,
    work: file ? work : undefined,
    clear,
    run,
    remember: (row: Row, key: 'consignees' | 'ports' | 'carriers' = 'consignees') =>
      setWork((prev) =>
        prev
          ? {
              ...prev,
              [key]: [...(prev[key] ?? []).filter((r) => r.Id !== row.Id), row]
            }
          : prev
      ),
    show: (open: boolean) => setWork((prev) => (prev ? { ...prev, open } : prev))
  }
}
