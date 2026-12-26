/** 两个工作区共用中性色阶，应用只指定用于交互和选中的品牌色。 */
interface Accent {
  accent: string
  button: string
  buttonHover: string
  onButton: string
  selected: string
  focus: string
}

export function createPalettes(light: Accent, dark: Accent) {
  return {
    light: {
      ...light,
      background: '#f4f6fa',
      surface: '#ffffff',
      elevated: '#ffffff',
      navigation: '#f2f5fb',
      text: '#283548',
      heading: '#111d31',
      secondary: '#586981',
      placeholder: '#68778e',
      border: '#cfd8e5',
      divider: '#e3e9f1',
      hover: '#f3f6fb',
      disabled: '#f1f4f8',
      disabledText: '#8e9bb0',
      tableHeader: '#f6f8fb',
      tableHeading: '#43516a',
      warning: '#9a5608',
      mask: 'rgb(255 255 255 / 86%)',
      scrollThumb: '#c5cfdd',
      scrollHover: '#8294ac',
      shadow: '0 8px 32px rgb(22 42 77 / 10%), 0 2px 5px rgb(22 42 77 / 5%)'
    },
    dark: {
      ...dark,
      background: '#0d1421',
      surface: '#151e2e',
      elevated: '#1d293c',
      navigation: '#101928',
      text: '#e3eaf5',
      heading: '#f6f9ff',
      secondary: '#acbbd0',
      placeholder: '#96a6bc',
      border: '#3b4b63',
      divider: '#2a374c',
      hover: '#202e43',
      disabled: '#202b3c',
      disabledText: '#738498',
      tableHeader: '#1b273a',
      tableHeading: '#c4d1e4',
      warning: '#f5b868',
      mask: 'rgb(21 30 46 / 86%)',
      scrollThumb: '#465875',
      scrollHover: '#8193ae',
      shadow: '0 12px 36px rgb(0 0 0 / 30%), 0 1px 4px rgb(0 0 0 / 16%)'
    }
  }
}

export type AppPalette = ReturnType<typeof createPalettes>['light']

/** 统一写入文档根节点，让浮层和独立挂载的消息继承同一份主题。 */
export function paletteVariables(palette: AppPalette) {
  return {
    '--app-bg': palette.background,
    '--app-surface': palette.surface,
    '--app-elevated': palette.elevated,
    '--app-sidebar': palette.navigation,
    '--app-text': palette.text,
    '--app-text-strong': palette.heading,
    '--app-heading': palette.heading,
    '--app-text-secondary': palette.secondary,
    '--app-border': palette.border,
    '--app-divider': palette.divider,
    '--app-primary': palette.accent,
    '--app-accent': palette.accent,
    '--app-accent-bg': palette.selected,
    '--app-nav-hover': palette.hover,
    '--app-nav-selected': palette.selected,
    '--app-button': palette.button,
    '--app-button-hover': palette.buttonHover,
    '--app-on-button': palette.onButton,
    '--app-focus': palette.focus,
    '--app-text-placeholder': palette.placeholder,
    '--app-table-heading': palette.tableHeading,
    '--app-table-header': palette.tableHeader,
    '--app-row-hover': palette.hover,
    '--app-loading-mask': palette.mask,
    '--app-warning': palette.warning,
    '--app-scroll-track': palette.surface,
    '--app-scroll-thumb': palette.scrollThumb,
    '--app-scroll-thumb-hover': palette.scrollHover
  }
}
