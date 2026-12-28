import { theme, type ThemeConfig } from 'antd'
import { palettes, type AppPalette } from './palette'

function createTheme(palette: AppPalette, dark: boolean, mobile: boolean): ThemeConfig {
  const controlHeight = mobile ? 44 : 40
  const field = { borderRadius: 10, borderRadiusLG: 10 }
  return {
    algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: palette.accent,
      colorInfo: palette.accent,
      colorLink: palette.accent,
      colorLinkHover: palette.buttonHover,
      colorBgBase: palette.background,
      colorBgLayout: palette.background,
      colorBgContainer: palette.surface,
      colorBgElevated: palette.elevated,
      colorText: palette.text,
      colorTextHeading: palette.heading,
      colorTextSecondary: palette.secondary,
      colorTextDescription: palette.secondary,
      colorTextPlaceholder: palette.placeholder,
      colorTextDisabled: palette.disabledText,
      colorBgContainerDisabled: palette.disabled,
      colorBorder: palette.border,
      colorBorderSecondary: palette.divider,
      colorFillAlter: palette.tableHeader,
      colorSplit: palette.divider,
      colorBgMask: dark ? 'rgb(0 0 0 / 57%)' : 'rgb(17 34 66 / 29%)',
      controlItemBgActive: palette.selected,
      controlItemBgHover: palette.hover,
      controlOutline: palette.focus,
      controlOutlineWidth: dark ? 3 : 2,
      fontFamily:
        "'Riyal', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
      fontSize: 14,
      borderRadius: palette.radius,
      borderRadiusLG: dark ? 6 : 16,
      borderRadiusSM: dark ? 4 : 8,
      controlHeight,
      controlHeightLG: controlHeight,
      controlHeightSM: mobile ? 36 : 32,
      boxShadow: palette.shadow,
      boxShadowSecondary: palette.shadow
    },
    components: {
      Layout: { headerBg: palette.background, siderBg: palette.navigation },
      Button: {
        ...field,
        ...(dark ? { borderRadiusSM: 8, borderColorDisabled: palette.border } : {}),
        controlHeight,
        controlHeightLG: controlHeight,
        controlHeightSM: mobile ? 36 : 32,
        ...(mobile ? { paddingInline: 12, paddingInlineSM: 8 } : {}),
        colorPrimary: palette.button,
        colorPrimaryHover: palette.buttonHover,
        colorPrimaryActive: palette.buttonHover,
        primaryColor: palette.onButton,
        primaryShadow: 'none',
        defaultShadow: 'none',
        fontWeight: 500,
        textTextColor: palette.text,
        textTextHoverColor: palette.accent,
        textHoverBg: palette.hover
      },
      Input: {
        ...field,
        colorBgContainer: palette.surface,
        hoverBg: palette.surface,
        activeBg: palette.surface,
        hoverBorderColor: palette.accent,
        activeBorderColor: palette.accent,
        paddingInline: 11
      },
      InputNumber: {
        ...field,
        colorBgContainer: palette.surface,
        activeBorderColor: palette.accent
      },
      Select: {
        ...field,
        selectorBg: palette.surface,
        optionActiveBg: palette.hover,
        optionSelectedBg: palette.selected,
        optionSelectedColor: palette.text,
        activeBorderColor: palette.accent,
        hoverBorderColor: palette.accent
      },
      DatePicker: {
        ...field,
        colorBgContainer: palette.surface,
        activeBorderColor: palette.accent,
        colorTextLightSolid: palette.onButton,
        // 日、月、年和年代共用面板宽度，不随手机输入框高度放大到视口之外。
        ...(mobile ? { cellWidth: 36 } : {})
      },
      Form: {
        labelColor: palette.text,
        labelFontSize: 13,
        verticalLabelPadding: mobile ? '0 0 6px' : '0 0 8px',
        itemMarginBottom: mobile ? 16 : 20
      },
      Menu: {
        itemBg: 'transparent',
        subMenuItemBg: 'transparent',
        itemColor: palette.secondary,
        itemHoverColor: palette.accent,
        itemHoverBg: palette.hover,
        itemSelectedBg: palette.menuSelected,
        itemSelectedColor: palette.accent,
        subMenuItemSelectedColor: palette.accent,
        itemHeight: 28,
        itemBorderRadius: palette.radius,
        iconSize: 15,
        collapsedWidth: 52,
        itemMarginInline: dark ? 6 : 8,
        itemMarginBlock: 2,
        iconMarginInlineEnd: 8
      },
      Table: {
        headerBg: palette.tableHeader,
        headerColor: palette.tableHeading,
        headerSplitColor: palette.divider,
        rowHoverBg: palette.rowHover,
        borderColor: palette.divider,
        cellPaddingBlockMD: 6,
        cellPaddingInlineMD: 12
      },
      Tabs: {
        itemColor: palette.secondary,
        titleFontSize: 14,
        horizontalItemGutter: 24,
        horizontalItemPadding: mobile ? '10px 0' : '12px 0'
      },
      Tag: { defaultBg: palette.tableHeader, defaultColor: palette.secondary },
      Pagination: { itemSizeSM: 32, itemActiveBg: palette.selected },
      Modal: { contentBg: palette.elevated, headerBg: palette.elevated },
      Tooltip: { colorBgSpotlight: palette.text, colorTextLightSolid: palette.background }
    }
  }
}

export const appThemes = {
  desktop: {
    light: createTheme(palettes.light, false, false),
    dark: createTheme(palettes.dark, true, false)
  },
  mobile: {
    light: createTheme(palettes.light, false, true),
    dark: createTheme(palettes.dark, true, true)
  }
}
