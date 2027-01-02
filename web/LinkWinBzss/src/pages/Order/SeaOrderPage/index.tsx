import { seaText } from '@/i18n/seaText'
import BackButton from '@shared/components/BackButton'
import useSeaText from './useSeaText'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Alert, Button, Space, message } from 'antd'
import { ApiError } from '@/api'
import { loadSeaOrder } from '@/api/Order/SeaOrder'
import type { Detail } from '@/types/Order/SeaOrder'
import Command, { type Edit } from './Command'
import DetailDrawer from './DetailDrawer'
import type { Tab } from './editor'
import { canEditOrder, orderActions, orderPageMode } from './model'
import OrderEditor from './OrderEditor'
import SeaOrderList from './SeaOrderList'
import useSeaOptions from './useSeaOptions'
import styles from './index.module.css'

function readOrderRoute(state: unknown, search: string, creating: boolean) {
  const route = state && typeof state === 'object' ? state : {}
  const line = 'line' in route && typeof route.line === 'number' ? route.line : undefined
  const selectedTab = 'tab' in route ? route.tab : undefined
  const initial: Tab =
    selectedTab === 'bill' ||
    selectedTab === 'invoice' ||
    selectedTab === 'box' ||
    selectedTab === 'goods'
      ? selectedTab
      : 'create'
  const params = new URLSearchParams(search)
  const editId = Number(params.get('edit'))
  const mode = params.has('review') ? 'review' : 'declare'
  const modeId = Number(params.get(mode))
  const editing = !creating && Number.isInteger(editId) && editId > 0 && editId <= 2147483647
  const standalone: 'review' | 'declare' | undefined =
    !creating && !editing && Number.isInteger(modeId) && modeId > 0 && modeId <= 2147483647
      ? mode
      : undefined
  const fromDetail = editing && 'fromDetail' in route && route.fromDetail === true
  const pageId = editing ? editId : standalone ? modeId : 0
  return { line, initial, editId, editing, standalone, fromDetail, pageId }
}
function matchingPage(current: Detail | undefined, mode: ReturnType<typeof orderPageMode>) {
  return mode && current && orderPageMode(current.header) === mode ? current : undefined
}
function useViewOrder(
  search: string,
  blocked: boolean,
  detailRequestRef: React.RefObject<AbortController | null>,
  setDrawer: (data: Detail) => void
) {
  // 从费用确认单直接查看订单，保留原页面中尚未提交的计费调整。
  const viewId = Number(new URLSearchParams(search).get('view'))
  useEffect(() => {
    if (blocked || !Number.isInteger(viewId) || viewId <= 0 || viewId > 2147483647) return
    const controller = new AbortController()
    detailRequestRef.current?.abort()
    detailRequestRef.current = controller
    loadSeaOrder(viewId, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setDrawer(data)
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) message.error(e instanceof Error ? e.message : String(e))
      })
    return () => controller.abort()
  }, [blocked, viewId, detailRequestRef, setDrawer])
}

export default function SeaOrderPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const creating = location.pathname === '/order/sea-order/new'
  const { line, initial, editId, editing, standalone, fromDetail, pageId } = readOrderRoute(
    location.state,
    location.search,
    creating
  )
  const { options: o, issue: optionsIssue, loading: retrying, reload } = useSeaOptions()
  const { tr, ui } = useSeaText()
  const optionsError = tr(
    'OptionsFailed',
    '订单选项加载失败，请重试。',
    'Could not load order options. Please retry.',
    'تعذر تحميل خيارات الطلب. حاول مرة أخرى.'
  )
  const [visited, setVisited] = useState(!pageId)
  if (!pageId && !visited) setVisited(true)
  const [revision, refresh] = useState(0)
  const [drawer, setDrawer] = useState<Detail>()
  const [pageData, setPageData] = useState<Detail>()
  const source = fromDetail ? drawer : pageData
  const current = pageId && source?.header.Id === pageId ? source : undefined
  const pageDetail = matchingPage(current, standalone)
  const d = standalone ? pageDetail : drawer
  const [sync, setSync] = useState<{ source: Detail; state: 'loading' | 'failed' }>()
  const [edit, setEdit] = useState<Edit>()
  const [processing, setProcessing] = useState(false)
  const [focus, setFocus] = useState<number>()
  // 关闭、换单或切换列表时取消旧详情，避免慢响应重新打开抽屉。
  const detailRequestRef = useRef<AbortController | null>(null)
  useEffect(() => () => detailRequestRef.current?.abort(), [])

  const back = () => void navigate('/order/sea-order', { replace: true })
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)
  function openPage(id: number, mode: 'review' | 'declare', data?: Detail) {
    detailRequestRef.current?.abort()
    setLoadError('')
    setDrawer(undefined)
    setFocus(undefined)
    setPageData(data)
    void navigate('/order/sea-order?' + mode + '=' + id, { replace: editing })
  }

  async function detail(id: number, cid?: number, shortcut?: 'masar' | 'declare' | 'boxes') {
    detailRequestRef.current?.abort()
    const controller = new AbortController()
    detailRequestRef.current = controller
    const previous = d?.header.Id === id ? d : undefined
    if (previous) setSync({ source: previous, state: 'loading' })
    try {
      const data = await loadSeaOrder(id, controller.signal)
      if (controller.signal.aborted) return
      if (!previous && cid != null && !data.boxes.some((box) => box.Id === cid)) {
        message.warning(seaText('MissingBox'))
        refresh((n) => n + 1)
        return
      }
      setSync(undefined)
      const mode = orderPageMode(data.header)
      if (standalone) {
        if (mode === standalone) setPageData(data)
        else back()
        return
      }
      if (mode) {
        openPage(id, mode, data)
        if (
          shortcut &&
          shortcut !== 'boxes' &&
          orderActions(data, o.canApprove, o).includes(shortcut)
        )
          setEdit({ action: shortcut })
        return
      }
      if (!previous) setProcessing(shortcut === 'boxes')
      setFocus(cid)
      setDrawer(data)
    } catch (e) {
      if (controller.signal.aborted) return
      if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
      else if (previous) setSync({ source: previous, state: 'failed' })
      else message.error(e instanceof Error ? e.message : String(e))
    }
  }

  useViewOrder(location.search, creating || !!pageId, detailRequestRef, setDrawer)

  // 列表打开审核或申报时复用已读详情。直接访问或提交审核后按地址读取最新版本。
  const hasDetail = !!current
  useEffect(() => {
    if (!pageId || hasDetail) return
    const controller = new AbortController()
    loadSeaOrder(pageId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        if (fromDetail) setDrawer(data)
        else setPageData(data)
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return
        if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
        else setLoadError(e instanceof Error ? e.message : String(e))
      })
    return () => controller.abort()
  }, [fromDetail, hasDetail, pageId, attempt, navigate])
  useEffect(() => {
    if (!pageId) return
    return () => {
      setPageData(undefined)
      setLoadError('')
      if (standalone) {
        detailRequestRef.current?.abort()
        setEdit(undefined)
        setSync(undefined)
      }
    }
  }, [pageId, standalone])
  function openEditor(id: number, tab: Tab = 'create', line?: number) {
    setLoadError('')
    detailRequestRef.current?.abort()
    void navigate('/order/sea-order?edit=' + id, {
      replace: creating,
      state: { tab, line, fromDetail: !creating && !!d }
    })
  }
  const showEditor =
    creating ||
    (editing && current && canEditOrder(current.header.Status1i, current.header.Status2i))
  return (
    <>
      {showEditor && (
        <OrderEditor
          key={creating ? 'new' : editId}
          d={current}
          initialLine={line}
          fromDetail={fromDetail}
          initial={creating ? 'create' : initial}
          o={o}
          loadingOptions={retrying}
          optionsError={optionsIssue === 'request' ? optionsError : undefined}
          onReloadOptions={reload}
          onAttachmentSaved={(file, rowVer) => {
            const update = fromDetail ? setDrawer : setPageData
            update((prev) =>
              prev && prev === current
                ? {
                    ...prev,
                    header: { ...prev.header, RowVer: rowVer },
                    files: prev.files.map((row) => (row.Id === file.Id ? file : row))
                  }
                : prev
            )
            refresh((x) => x + 1)
          }}
          onReloadOrder={async () => {
            try {
              const data = await loadSeaOrder(editId)
              const update = fromDetail ? setDrawer : setPageData
              update((prev) => (prev === current ? data : prev))
              return data
            } catch (error) {
              // 已保存但版本未同步时，返回父级详情也不能用旧版本继续操作。
              if (fromDetail && current) setSync({ source: current, state: 'failed' })
              throw error
            }
          }}
          close={() => {
            if (!fromDetail) setDrawer(undefined)
            back()
          }}
          saved={(id, action) => {
            refresh((x) => x + 1)
            if (creating) {
              openEditor(id)
            } else if (action === 'submit-review') {
              openPage(id, 'review')
            }
          }}
        />
      )}
      {!!pageId && !showEditor && !pageDetail && (
        <Space wrap>
          {!current
            ? loadError || seaText('Reading')
            : standalone === 'declare'
              ? tr(
                  'NotInDeclaration',
                  '该订单当前不在申报阶段',
                  'This order is no longer awaiting declaration.',
                  'هذا الطلب ليس في مرحلة تقديم البيان حاليًا.'
                )
              : standalone
                ? tr(
                    'NotInReview',
                    '该订单当前不在审核阶段',
                    'This order is no longer awaiting review.',
                    'هذا الطلب ليس قيد المراجعة حاليًا.'
                  )
                : seaText('ReadOnly')}
          {!current && loadError && (
            <Button
              onClick={() => {
                setLoadError('')
                setAttempt((n) => n + 1)
              }}
            >
              {ui('Button.Reload')}
            </Button>
          )}
          <BackButton
            onClick={() => {
              setDrawer(undefined)
              back()
            }}
          >
            {seaText('List')}
          </BackButton>
        </Space>
      )}
      <section style={pageId ? { display: 'none' } : undefined} className={styles.page}>
        {optionsIssue && (
          <Alert
            type="warning"
            showIcon
            title={
              optionsIssue === 'missing'
                ? tr(
                    'MissingStatuses',
                    '接口未返回订单状态，请检查 Bzss 服务版本。',
                    'Order statuses are missing. Check the Bzss service version.',
                    'لم تُرجع الخدمة حالات الطلب. تحقق من إصدار Bzss.'
                  )
                : optionsIssue === 'empty'
                  ? tr(
                      'EmptyStatuses',
                      '状态导航配置不完整，请检查业务状态定义及基础服务配置。',
                      'Check the business status definitions and base services.',
                      'تحقق من تعريفات حالات الأعمال والخدمات الأساسية.'
                    )
                  : optionsError
            }
            action={
              <Button
                size="small"
                loading={retrying}
                onClick={() => {
                  reload()
                  refresh((n) => n + 1)
                }}
              >
                {ui('Button.Reload')}
              </Button>
            }
          />
        )}
        {visited && (
          <SeaOrderList
            options={o}
            optionsReady={!retrying && optionsIssue !== 'request'}
            revision={revision}
            onDetail={(id, cid, shortcut) => void detail(id, cid, shortcut)}
            onReview={(id) => openPage(id, 'review')}
            onEdit={openEditor}
            onQueryChange={() => {
              if (!d) detailRequestRef.current?.abort()
            }}
            onCreate={() => {
              detailRequestRef.current?.abort()
              setDrawer(undefined)
              setFocus(undefined)
              void navigate('/order/sea-order/new')
            }}
          />
        )}
      </section>
      {pageDetail && optionsIssue === 'request' && (
        <Alert
          type="warning"
          showIcon
          title={optionsError}
          action={
            <Button loading={retrying} onClick={reload}>
              {ui('Button.Reload')}
            </Button>
          }
        />
      )}
      {d && (
        <DetailDrawer
          key={(standalone ?? 'detail') + d.header.Id}
          d={d}
          o={o}
          hidden={editing}
          standalone={standalone}
          syncState={sync?.source === d ? sync.state : undefined}
          onRetry={() => void detail(Number(d.header.Id), focus)}
          onRefresh={async () => {
            refresh((value) => value + 1)
            await detail(Number(d.header.Id), focus)
          }}
          edit={(e) => {
            if (
              (e.action === 'edit' ||
                e.action === 'bill' ||
                e.action === 'invoice' ||
                e.action === 'goods' ||
                e.action === 'box') &&
              canEditOrder(d.header.Status1i, d.header.Status2i)
            ) {
              openEditor(
                Number(d.header.Id),
                e.action === 'edit' ? 'create' : e.action,
                ['box', 'goods'].includes(e.action) ? Number(e.row?.Id ?? -1) : undefined
              )
            } else setEdit(e)
          }}
          processing={processing && !standalone}
          focus={focus}
          close={() => {
            detailRequestRef.current?.abort()
            setSync(undefined)
            setDrawer(undefined)
            setProcessing(false)
            setFocus(undefined)
            if (standalone) back()
          }}
        />
      )}
      {edit && d && (
        <Command
          edit={edit}
          d={d}
          o={o}
          close={() => setEdit(undefined)}
          saved={(id) => {
            setEdit(undefined)
            refresh((x) => x + 1)
            void detail(id, focus)
          }}
        />
      )}
    </>
  )
}
