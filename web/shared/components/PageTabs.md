# PageTabs 一级页签

用于基础、业务、财务系统的单层列表导航。布局和适用范围见[一级页签规范](../../../rule/UI.md#一级页签)。

## 共用列表

在查询栏前放置页签。由页面生成已翻译、按权限过滤的 items，切换后更新筛选条件和页码。需要响应重复点击时使用 onTabClick，避免与 onChange 重复发起请求。

```tsx
import PageTabs from '@shared/components/PageTabs'

<PageTabs
  aria-label={statusLabel}
  items={items}
  activeKey={status}
  onChange={changeStatus}
  tabBarExtraContent={settingsButton}
/>
```

## 独立列表

各项通过 children 提供列表，面板占满剩余空间。外层使用有确定高度的纵向 flex 容器，允许列表在内部滚动。无需外部控制时可用 defaultActiveKey 指定初始项。

```tsx
<PageTabs
  defaultActiveKey="city"
  items={[
    { key: 'city', label: cityLabel, children: <CityList /> },
    { key: 'station', label: stationLabel, children: <StationList /> },
  ]}
/>
```

切换语言时保持 key 不变。权限或可选项变化后，页面需保证选中项仍有效。验收时检查长译文、从右向左布局、键盘切换、窄屏操作区与列表滚动。
