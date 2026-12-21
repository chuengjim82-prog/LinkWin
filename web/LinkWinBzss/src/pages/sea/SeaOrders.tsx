import BackButton from '@shared/components/BackButton'
import useSeaText from './useSeaText'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Alert, Button, Space, message } from 'antd'
import { ApiError } from '@/api'
import { loadSeaOrder } from '@/api/seaOrder'
import type { Detail } from '@/types/seaOrder'
import Command, { type Edit } from './Command'
import DetailDrawer from './DetailDrawer'
import type { Tab } from './editor'
import { canEditOrder } from './model'
import OrderEditor from './OrderEditor'
import SeaOrderList from './SeaOrderList'
import useSeaOptions from './useSeaOptions'
import styles from './Sea.module.css'

export default function SeaOrders({ creating }: { creating: boolean }) {
  const navigate = useNavigate()
  const location = useLocation()
  const state: unknown = location.state
  const route = state && typeof state === 'object' ? state : {}
  const line = 'line' in route && typeof route.line === 'number' ? route.line : undefined
  const fromDetail = 'fromDetail' in route && route.fromDetail === true
  const selectedTab = 'tab' in route ? route.tab : undefined
  const initial =
    selectedTab === 'bill' ||
    selectedTab === 'invoice' ||
    selectedTab === 'box' ||
    selectedTab === 'goods'
      ? selectedTab
      : 'create'
  const editId = Number(new URLSearchParams(location.search).get('edit'))
  const editing = !creating && Number.isSafeInteger(editId) && editId > 0
  const { options: o, issue: optionsIssue, loading: retrying, reload } = useSeaOptions()
  const { tr, ui } = useSeaText()
  const optionsError = tr(
    'OptionsFailed',
    '订单选项加载失败，请重试。',
    'Could not load order options. Please retry.',
    'تعذر تحميل خيارات الطلب. حاول مرة أخرى.'
  )
  const [visited, setVisited] = useState(!editing)
  if (!editing && !visited) setVisited(true)
  const [revision, refresh] = useState(0)
  const [d, setDetail] = useState<Detail>()
  const [sync, setSync] = useState<{ source: Detail; state: 'loading' | 'failed' }>()
  const [edit, setEdit] = useState<Edit>()
  const [focus, setFocus] = useState<number>()
  // 关闭、换单或切换列表时取消旧详情，避免慢响应重新打开抽屉。
  const detailRequest = useRef<AbortController | null>(null)
  useEffect(() => () => detailRequest.current?.abort(), [])

  async function detail(id: number, cid?: number) {
    detailRequest.current?.abort()
    const controller = new AbortController()
    detailRequest.current = controller
    const previous = d?.header.Id === id ? d : undefined
    if (previous) setSync({ source: previous, state: 'loading' })
    try {
      const data = await loadSeaOrder(id, controller.signal)
      if (controller.signal.aborted) return
      if (!previous && cid != null && !data.boxes.some((box) => box.Id === cid)) {
        message.warning('该货柜已不在当前订单中，请重新查询后再操作。')
        refresh((n) => n + 1)
        return
      }
      setSync(undefined)
      setFocus(cid)
      setDetail(data)
    } catch (e) {
      if (controller.signal.aborted) return
      if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
      else if (previous) setSync({ source: previous, state: 'failed' })
      else message.error(e instanceof Error ? e.message : String(e))
    }
  }

  const back = () => void navigate('/sea-orders', { replace: true })
  const [loadError, setLoadError] = useState('')
  const [editorAttempt, setEditorAttempt] = useState(0)
  // 直接进入编辑页时只加载表单数据，返回列表时不打开详情抽屉。
  const [editorData, setEditorData] = useState<Detail>()
  const source = fromDetail ? d : editorData
  const current = editing && source?.header.Id === editId ? source : undefined
  const hasDetail = fromDetail && d?.header.Id === editId
  useEffect(() => {
    if (!editing || hasDetail) return
    const controller = new AbortController()
    loadSeaOrder(editId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        if (fromDetail) setDetail(data)
        else setEditorData(data)
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return
        if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
        else setLoadError(e instanceof Error ? e.message : String(e))
      })
    return () => {
      controller.abort()
      setEditorData(undefined)
    }
  }, [editing, fromDetail, hasDetail, editId, editorAttempt, navigate])
  function openEditor(id: number, tab: Tab = 'create', line?: number) {
    setLoadError('')
    detailRequest.current?.abort()
    void navigate('/sea-orders?edit=' + id, {
      replace: creating,
      state: { tab, line, fromDetail: !creating && !!d }
    })
  }
  const allowed = !current || canEditOrder(current.header.Statusi, current.header.Status1)
  return (
    <>
      {(creating || editing) &&
        (creating || (current && allowed) ? (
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
              const update = fromDetail ? setDetail : setEditorData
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
                const update = fromDetail ? setDetail : setEditorData
                update((prev) => (prev === current ? data : prev))
                return data
              } catch (error) {
                // 已保存但版本未同步时，返回父级详情也不能用旧版本继续操作。
                if (fromDetail && current) setSync({ source: current, state: 'failed' })
                throw error
              }
            }}
            close={() => {
              if (!fromDetail) setDetail(undefined)
              back()
            }}
            saved={(id, action) => {
              refresh((x) => x + 1)
              if (creating) {
                openEditor(id)
              } else if (action === 'submit-review') {
                back()
                void detail(id)
              }
            }}
          />
        ) : (
          <Space wrap>
            {allowed ? loadError || '正在读取订单…' : '当前状态不可编辑'}
            {allowed && loadError && (
              <Button
                onClick={() => {
                  setLoadError('')
                  setEditorAttempt((n) => n + 1)
                }}
              >
                {ui('Button.Reload')}
              </Button>
            )}
            <BackButton
              onClick={() => {
                setDetail(undefined)
                back()
              }}
            >
              返回列表
            </BackButton>
          </Space>
        ))}
      <section style={editing ? { display: 'none' } : undefined} className={styles.page}>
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
                      '状态导航配置不完整，请检查订单状态和产品服务状态。',
                      'Check the order status definitions and service links.',
                      'تحقق من حالات الطلب وارتباطها بالخدمات.'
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
            onDetail={(id, cid) => void detail(id, cid)}
            onEdit={openEditor}
            onQueryChange={() => {
              if (!d) detailRequest.current?.abort()
            }}
            onCreate={() => {
              detailRequest.current?.abort()
              setDetail(undefined)
              setFocus(undefined)
              void navigate('/sea-orders/new')
            }}
          />
        )}
        {d && (
          <DetailDrawer
            key={Number(d.header.Id)}
            d={d}
            o={o}
            hidden={editing}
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
                canEditOrder(d.header.Statusi, d.header.Status1)
              ) {
                openEditor(
                  Number(d.header.Id),
                  e.action === 'edit' ? 'create' : e.action,
                  ['box', 'goods'].includes(e.action) ? Number(e.row?.Id ?? -1) : undefined
                )
              } else setEdit(e)
            }}
            focus={focus}
            close={() => {
              detailRequest.current?.abort()
              setSync(undefined)
              setDetail(undefined)
              setFocus(undefined)
            }}
          />
        )}
        {edit && (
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
      </section>
    </>
  )
}
