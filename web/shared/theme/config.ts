import { theme, type ThemeConfig } from 'antd'
import { palettes, type AppPalette } from './palette'

function createTheme(palette: AppPalette, dark: boolean, mobile: boolean): ThemeConfig {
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
      colorBgMask: dark ? 'rgb(1 7 18 / 57%)' : 'rgb(17 34 66 / 29%)',
      controlItemBgActive: palette.selected,
      controlItemBgHover: palette.hover,
      controlOutline: palette.focus,
      fontFamily:
        "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
      fontSize: mobile ? 14 : 13,
      borderRadius: palette.radius,
      borderRadiusLG: dark ? 6 : 16,
      borderRadiusSM: dark ? 4 : 8,
      controlHeight: mobile ? 44 : 28,
      controlHeightLG: mobile ? 44 : 32,
      controlHeightSM: mobile ? 36 : 24,
      boxShadow: palette.shadow,
      boxShadowSecondary: palette.shadow
    },
    components: {
      Layout: { headerBg: palette.background, siderBg: palette.navigation },
      Button: {
        controlHeight: mobile ? 40 : 28,
        controlHeightLG: mobile ? 44 : 32,
        controlHeightSM: mobile ? 36 : 24,
        paddingInline: mobile ? 12 : 10,
        paddingInlineSM: mobile ? 8 : 7,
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
        colorBgContainer: palette.surface,
        hoverBg: palette.surface,
        activeBg: palette.surface,
        hoverBorderColor: palette.accent,
        activeBorderColor: palette.accent,
        activeShadow: `0 0 0 2px ${palette.focus}`,
        paddingInline: mobile ? 11 : 8
      },
      InputNumber: { colorBgContainer: palette.surface, activeBorderColor: palette.accent },
      Select: {
        selectorBg: palette.surface,
        optionActiveBg: palette.hover,
        optionSelectedBg: palette.selected,
        optionSelectedColor: palette.text,
        activeBorderColor: palette.accent,
        hoverBorderColor: palette.accent
      },
      DatePicker: {
        colorBgContainer: palette.surface,
        activeBorderColor: palette.accent,
        colorTextLightSolid: palette.onButton,
        // 日、月、年和年代共用面板宽度，不随手机输入框高度放大到视口之外。
        ...(mobile ? { cellWidth: 36 } : {})
      },
      Form: {
        labelColor: palette.text,
        labelFontSize: mobile ? 13 : 12,
        verticalLabelPadding: mobile ? '0 0 6px' : '0 0 4px',
        itemMarginBottom: mobile ? 16 : 12
      },
      Menu: {
        itemBg: 'transparent',
        subMenuItemBg: 'transparent',
        itemColor: palette.secondary,
        itemHoverColor: palette.accent,
        itemHoverBg: palette.hover,
        itemSelectedBg: palette.menuSelected,
        itemSelectedColor: palette.accent,
        subMenuItemSelectedColor: dark ? palette.secondary : palette.accent,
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
        rowHoverBg: palette.hover,
        borderColor: palette.divider,
        cellPaddingBlockMD: 4,
        cellPaddingInlineMD: 10,
        cellPaddingBlockSM: 3,
        cellPaddingInlineSM: 8,
        cellFontSizeMD: 13,
        cellFontSizeSM: 13
      },
      Tabs: {
        itemColor: palette.secondary,
        titleFontSize: 13,
        horizontalItemGutter: 18,
        horizontalItemPadding: mobile ? '10px 0' : '6px 0'
      },
      Tag: { defaultBg: palette.tableHeader, defaultColor: palette.secondary },
      Pagination: { itemSizeSM: mobile ? 32 : 24, itemActiveBg: palette.selected },
      Modal: { contentBg: palette.surface, headerBg: palette.surface, titleFontSize: 15 },
      Drawer: { colorBgElevated: palette.surface, paddingLG: 16 },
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
