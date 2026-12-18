import { lightTableColors } from '@shared/theme/table'

const lightPalette = {
  background: '#f5f5f5',
  surface: '#ffffff',
  elevated: '#ffffff',
  text: '#1d2129',
  secondary: '#4e5969',
  accent: '#4673e8',
  field: '#ffffff',
  border: '#e5e6eb',
  focus: 'rgb(70 115 232 / 16%)',
  button: '#4673e8',
  buttonHover: '#3b64d4',
  onButton: '#ffffff',
  selected: '#eef2ff',
  hover: '#f5f7fa',
  menuHover: '#f5f7fa',
  menuSelected: '#eef2ff',
  menuIndicator: 'transparent',
  disabled: '#f2f3f5',
  disabledText: '#a9aeb8',
  ...lightTableColors,
  warning: '#99580b',
  mask: 'rgb(245 245 245 / 88%)',
  scrollThumb: '#c9cdd4',
  scrollHover: '#a9aeb8',
  shadow: '0 8px 32px rgb(29 33 41 / 8%)'
}

export type AppPalette = typeof lightPalette

const darkPalette: AppPalette = {
  background: '#151f1b',
  surface: '#1e2c25',
  elevated: '#24372c',
  text: '#e8eee7',
  secondary: '#a2afa4',
  accent: '#b6cdb1',
  field: '#1e2c25',
  border: '#34463b',
  focus: 'rgb(182 205 177 / 14%)',
  button: '#b6cdb1',
  buttonHover: '#c9ddc4',
  onButton: '#1b3528',
  selected: '#304735',
  hover: '#293c30',
  menuHover: '#293c30',
  menuSelected: '#304735',
  menuIndicator: '#ea942f',
  disabled: '#29392f',
  disabledText: '#78897b',
  tableHeader: '#1e2c25',
  tableHeading: '#a2afa4',
  tableHeaderSplit: '#34463b',
  warning: '#eac27f',
  mask: 'rgb(21 31 27 / 88%)',
  scrollThumb: '#4d6553',
  scrollHover: '#728970',
  shadow: '0 8px 32px rgb(0 0 0 / 32%)'
}

export const palettes = { light: lightPalette, dark: darkPalette }

/** 根节点变量同时供页面、body 下的浮层和错误边界使用。 */
export function paletteVariables(palette: AppPalette) {
  return {
    '--app-bg': palette.background,
    '--app-surface': palette.surface,
    '--app-elevated': palette.elevated,
    '--app-text': palette.text,
    '--app-text-strong': palette.text,
    '--app-heading': palette.text,
    '--app-text-secondary': palette.secondary,
    '--app-text-placeholder': palette.secondary,
    '--app-border': palette.border,
    '--app-border-soft': palette.border,
    '--app-divider': palette.border,
    '--app-sidebar-border': palette.border,
    '--app-primary': palette.accent,
    '--app-accent': palette.accent,
    '--app-accent-bg': palette.selected,
    '--app-accent-hover': palette.hover,
    '--app-nav-hover': palette.hover,
    '--app-nav-selected': palette.selected,
    '--app-button-bg': palette.field,
    '--app-button': palette.button,
    '--app-button-hover': palette.buttonHover,
    '--app-on-button': palette.onButton,
    '--app-focus': palette.focus,
    '--app-field': palette.field,
    '--app-table-heading': palette.tableHeading,
    '--app-table-header': palette.tableHeader,
    '--app-row-hover': palette.hover,
    '--app-loading-mask': palette.mask,
    '--app-warning': palette.warning,
    '--app-scroll-track': palette.field,
    '--app-scroll-thumb': palette.scrollThumb,
    '--app-scroll-thumb-hover': palette.scrollHover,
    '--app-scroll-horizontal-thumb': palette.scrollThumb,
    '--app-scroll-menu-thumb': palette.scrollThumb,
    '--app-menu-indicator': palette.menuIndicator
  }
}
