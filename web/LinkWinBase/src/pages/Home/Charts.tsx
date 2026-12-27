import useLanguage from '@shared/i18n/useLanguage'
import { useTheme } from '@shared/store/theme'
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
import type { LogKind } from '@/types/Logs/Log'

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
  const { resolvedTheme } = useTheme()
  const dark = resolvedTheme === 'dark'
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const chart = init(el)
    chart.setOption({
      animationDuration: token.motion ? 300 : 0,
      // 深色主题下用蓝色区分第二个系列和浅绿色主系列。
      color: [
        token.colorPrimary,
        dark ? token.blue6 : token.cyan6,
        token.purple6,
        token.orange6,
        token.red5,
        dark ? token.gold6 : token.geekblue6
      ],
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
  }, [option, click, token, dark])
  return <div className={styles.chart} ref={ref} role="img" aria-label={title} />
}

export default function Charts({ stats, apps, open }: Props) {
  const { token } = theme.useToken()
  const { resolvedTheme } = useTheme()
  const dark = resolvedTheme === 'dark'
  const {
    base,
    rtl,
    reference: { text }
  } = useLanguage()
  const { labels, access, heat, changes, rose, modules } = stats
  const dayFormat = new Intl.DateTimeFormat(base === 'ar' ? 'ar' : base === 'en' ? 'en' : 'zh', {
    timeZone: 'UTC',
    weekday: 'short'
  })
  const weekdays = stats.weekdays.map((day) => dayFormat.format(day))
  function display(name: string) {
    return name === '未分类'
      ? text('LogDashboard.Unclassified')
      : name === '其他'
        ? text('LogDashboard.Other')
        : name
  }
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
          <button onClick={() => open(kind)}>
            {text('LogDashboard.View')} {rtl ? '←' : '→'}
          </button>
        </h2>
        {stats.cards.find((x) => x.kind === kind)?.total ? (
          <Chart title={title} option={option} click={click} />
        ) : (
          <div className={styles.blank}>
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={text('LogDashboard.Empty')} />
          </div>
        )}
      </article>
    )
  }
  return (
    <>
      {panel(
        'access',
        text('LogDashboard.Trend'),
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
            name: apps.get(code) || code || text('LogDashboard.Unknown'),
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
        text('LogDashboard.Distribution'),
        {
          color: [
            token.red5,
            token.volcano5,
            token.gold5,
            token.purple5,
            token.blue5,
            token.cyan5,
            token.colorTextTertiary
          ],
          legend: {
            ...legend,
            top: 'auto',
            bottom: 0,
            formatter: (name: string) => name.split('.').at(-1)
          },
          series: [
            {
              type: 'pie',
              radius: ['48%', '76%'],
              center: ['50%', '43%'],
              data: rose.map((item) => ({ ...item, name: display(item.name) })),
              itemStyle: { borderRadius: 3, borderColor: token.colorBgContainer, borderWidth: 2 },
              minShowLabelAngle: 8,
              label: { formatter: '{c}', color: token.colorText },
              labelLine: { length: 8, length2: 6 }
            }
          ]
        },
        (_, index) => open('exception', keyword(rose[index]?.name ?? ''))
      )}
      {panel(
        'login',
        text('LogDashboard.Activity'),
        {
          grid: { top: 12, left: 42, right: 14, bottom: 56 },
          xAxis: {
            ...axis,
            type: 'category',
            data: Array.from({ length: 24 }, (_, i) => text('LogDashboard.Hour', { hour: i }))
          },
          yAxis: { ...axis, type: 'category', data: weekdays, inverse: true },
          tooltip: {
            confine: true,
            renderMode: 'richText',
            formatter: ({ data: [h, i, v] }: { data: [number, number, number] }) =>
              text('LogDashboard.Heat', { day: weekdays[i] ?? '', hour: h, count: v })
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
            text: [text('LogDashboard.High'), text('LogDashboard.Low')],
            textStyle: { color: token.colorTextSecondary },
            // 起始色使用不透明表面 token，避免 ECharts 对半透明色做 RGBA 插值产生低值发灰断层。
            inRange: {
              color: [
                dark ? token.colorBgElevated : token.colorBgLayout,
                token.cyan2,
                token.cyan4,
                token.cyan6,
                token.cyan8
              ]
            }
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
        text('LogDashboard.Modules'),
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
              label: {
                formatter: '{b}\n' + text('LogDashboard.Count', { count: '{c}' }),
                lineHeight: 21,
                color: dark ? token.colorText : token.colorWhite
              },
              levels: [
                {
                  // Ant Design 深色算法会反转色阶明度，深色使用 4/5 级暗饱和底色以保证浅字对比度。
                  color: dark
                    ? [
                        token.blue4,
                        token.cyan4,
                        token.geekblue4,
                        token.purple4,
                        token.green4,
                        token.blue5
                      ]
                    : [
                        token.blue7,
                        token.blue6,
                        token.geekblue7,
                        token.cyan7,
                        token.purple7,
                        token.green7
                      ],
                  itemStyle: { gapWidth: 3, borderColor: token.colorBgContainer }
                }
              ],
              data: modules.map((item) => ({ ...item, name: display(item.name) }))
            }
          ]
        },
        (_, index) => open('operation', keyword(modules[index]?.name ?? ''))
      )}
      {panel(
        'data-change',
        text('LogDashboard.Top'),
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
            data: changes.map((c) => display(c.name)),
            axisLabel: { ...axis.axisLabel, width: 120, overflow: 'truncate', interval: 0 }
          },
          series: [
            text('Log.Create'),
            text('Log.Update'),
            text('Log.Delete'),
            text('LogDashboard.Other')
          ]
            .map((name, i) => ({
              name,
              type: 'bar',
              stack: 'changes',
              barMaxWidth: 20,
              itemStyle: {
                color: [token.green6, token.blue6, token.red5, token.orange5][i]
              },
              data: changes.map((c) => c.values[i])
            }))
            .filter((s) => s.data.some(Boolean))
        },
        (_, index) => open('data-change', keyword(changes[index]?.name ?? ''))
      )}
    </>
  )
}
