import { useEffect, useRef } from 'react'
import { Empty, theme } from 'antd'
import { init, use as registerCharts, type EChartsCoreOption } from 'echarts/core'
import { LineChart, HeatmapChart, PieChart, TreemapChart, BarChart } from 'echarts/charts'
import {
  TooltipComponent,
  GridComponent,
  VisualMapComponent,
  LegendComponent
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { LogKind } from '@/api/logs'
import type { summarize } from './stats'
import styles from './Dashboard.module.css'

registerCharts([
  LineChart,
  HeatmapChart,
  PieChart,
  TreemapChart,
  BarChart,
  TooltipComponent,
  GridComponent,
  VisualMapComponent,
  LegendComponent,
  CanvasRenderer
])
const palette = ['#4673ef', '#12b699', '#9866df', '#ed962a', '#e45d83', '#39a4d6']
type Props = {
  stats: ReturnType<typeof summarize>
  apps: Map<string, string>
  open: (kind: LogKind, extra?: Record<string, string>) => void
}
function Chart({
  title,
  option,
  click
}: {
  title: string
  option: EChartsCoreOption
  click: (name: string, index: number, series: number) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const { token } = theme.useToken()
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const chart = init(el)
    chart.setOption({
      animationDuration: 350,
      color: palette,
      textStyle: { color: token.colorTextSecondary, fontFamily: token.fontFamily },
      tooltip: { confine: true, renderMode: 'richText' },
      ...option
    })
    chart.on('click', (p) => {
      if (p.componentType === 'series') click(p.name, p.dataIndex, p.seriesIndex ?? 0)
    })
    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(el)
    return () => {
      observer.disconnect()
      chart.dispose()
    }
  }, [option, click, token])
  return <div className={styles.chart} ref={ref} role="img" aria-label={title} />
}

export default function Charts({ stats, apps, open }: Props) {
  const { token } = theme.useToken()
  const { labels, access, heat, weekdays, changes, rose, modules } = stats
  const grid = { top: 45, left: 12, right: 18, bottom: 10, containLabel: true }
  const axis = {
    axisTick: { show: false },
    axisLine: { show: false },
    axisLabel: { color: token.colorTextSecondary }
  }
  const legend = {
    type: 'scroll',
    top: 0,
    left: 0,
    itemHeight: 9,
    itemWidth: 14,
    textStyle: { color: token.colorTextSecondary },
    pageTextStyle: { color: token.colorTextSecondary }
  }
  const codes = [...access.keys()]
  const cells = heat.flatMap((hours, i) => hours.map((v, h) => [h, i, v]))
  const keyword = (name: string) => (name === '未分类' || name === '其他' ? {} : { keyword: name })
  function panel(
    kind: LogKind,
    title: string,
    option: EChartsCoreOption,
    click: (name: string, index: number, series: number) => void
  ) {
    return (
      <article className={styles.panel}>
        <h2>
          {title}
          <button onClick={() => open(kind)}>查看日志 →</button>
        </h2>
        {stats.cards.find((x) => x.kind === kind)?.total ? (
          <Chart title={title} option={option} click={click} />
        ) : (
          <div className={styles.blank}>
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="所选时段暂无记录" />
          </div>
        )}
      </article>
    )
  }
  return (
    <>
      {panel(
        'access',
        '各应用访问趋势',
        {
          legend,
          grid,
          tooltip: { trigger: 'axis', confine: true, renderMode: 'richText' },
          xAxis: { ...axis, type: 'category', data: labels, boundaryGap: false },
          yAxis: {
            ...axis,
            type: 'value',
            minInterval: 1,
            splitLine: { lineStyle: { color: token.colorBorderSecondary, type: 'dashed' } }
          },
          series: codes.map((code) => ({
            type: 'line',
            name: apps.get(code) || code || '未标识应用',
            data: access.get(code),
            areaStyle: { opacity: 0.12 },
            symbolSize: 6,
            smooth: 0.2
          }))
        },
        (_name, index, s) => {
          const code = codes[s]
          open('access', { ...stats.interval(index), ...(code ? { appsCode: code } : {}) })
        }
      )}
      {panel(
        'exception',
        '异常类型分布',
        {
          color: ['#eb515e', '#ff8766', '#edaf44', '#ae72dd', '#618af1', '#29baa8', '#98a6bd'],
          legend: {
            ...legend,
            top: 'auto',
            bottom: 0,
            formatter: (name: string) => name.split('.').at(-1)
          },
          series: [
            {
              type: 'pie',
              roseType: 'radius',
              radius: ['18%', '73%'],
              center: ['50%', '43%'],
              data: rose,
              itemStyle: { borderRadius: 5, borderColor: token.colorBgContainer, borderWidth: 2 },
              label: { formatter: '{c}', color: token.colorText },
              labelLine: { length: 8, length2: 6 }
            }
          ]
        },
        (name) => open('exception', keyword(name))
      )}
      {panel(
        'login',
        '登录活跃度 · 按星期与小时',
        {
          grid: { top: 12, left: 42, right: 14, bottom: 56 },
          xAxis: {
            ...axis,
            type: 'category',
            data: Array.from({ length: 24 }, (_, i) => i + '时')
          },
          yAxis: { ...axis, type: 'category', data: weekdays, inverse: true },
          tooltip: {
            confine: true,
            renderMode: 'richText',
            formatter: ({ data: [h, i, v] }: { data: [number, number, number] }) =>
              weekdays[i] + ' ' + h + ' 时 · ' + v + ' 次'
          },
          visualMap: {
            type: 'continuous',
            min: 0,
            max: Math.max(1, ...heat.flat()),
            orient: 'horizontal',
            left: 'center',
            bottom: 0,
            itemHeight: 130,
            itemWidth: 10,
            text: ['多', '少'],
            textStyle: { color: token.colorTextSecondary },
            inRange: { color: [token.colorFillSecondary, '#99e0cd', '#38c6a3', '#008564'] }
          },
          series: [
            {
              type: 'heatmap',
              data: cells,
              itemStyle: { borderColor: token.colorBgContainer, borderWidth: 3, borderRadius: 5 }
            }
          ]
        },
        (_, index) => open('login', stats.loginInterval(index))
      )}
      {panel(
        'operation',
        '功能模块使用频率',
        {
          series: [
            {
              type: 'treemap',
              top: 2,
              bottom: 2,
              left: 0,
              right: 0,
              roam: false,
              nodeClick: false,
              breadcrumb: { show: false },
              label: { formatter: '{b}\\n{c} 次', lineHeight: 21 },
              levels: [
                {
                  color: ['#7053c8', '#5178d4', '#8963dc', '#458ab9', '#a378cf', '#3d94a1'],
                  itemStyle: { gapWidth: 3, borderColor: token.colorBgContainer }
                }
              ],
              data: modules
            }
          ]
        },
        (name) => open('operation', keyword(name))
      )}
      {panel(
        'data-change',
        '数据表变更 TOP 10',
        {
          legend,
          grid: { ...grid, left: 0 },
          tooltip: { trigger: 'axis', confine: true, renderMode: 'richText' },
          xAxis: {
            ...axis,
            type: 'value',
            minInterval: 1,
            splitLine: { lineStyle: { color: token.colorBorderSecondary } }
          },
          yAxis: {
            ...axis,
            type: 'category',
            inverse: true,
            data: changes.map((c) => c.name),
            axisLabel: { ...axis.axisLabel, width: 120, overflow: 'truncate', interval: 0 }
          },
          series: ['新增', '修改', '删除', '其他']
            .map((name, i) => ({
              name,
              type: 'bar',
              stack: 'changes',
              barMaxWidth: 20,
              itemStyle: { color: ['#10b981', '#4673ef', '#ef565b', '#ed962a'][i] },
              data: changes.map((c) => c.values[i])
            }))
            .filter((s) => s.data.some(Boolean))
        },
        (name) => open('data-change', keyword(name))
      )}
    </>
  )
}
