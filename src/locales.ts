export const messages = {
  en: {
    title: 'Rounded Drawer', theme: 'Appearance', system: 'System', light: 'Light', dark: 'Dark',
    language: 'Language', diagnostics: 'Detection results', model: 'Inferred model', safari: 'Safari',
    mode: 'Safari toolbar mode', enabled: 'Under-toolbar rendering', yes: 'Yes', no: 'No',
    unknown: 'Unknown', unsupported: 'Not an iPhone', unknownPhone: 'Unknown iPhone', 'not-applicable': 'Not applicable',
    compact: 'Compact', top: 'Top', bottom: 'Bottom', open: 'Open Drawer', close: 'Close Drawer', drawer: 'Drawer', confirm: 'Confirm',
    physicalDetail: '8px screen inset · continuous corners', viewportDetail: '8px inset · viewport-aligned corners',
  },
  zh: {
    title: 'Rounded Drawer', theme: '外观', system: '跟随系统', light: '浅色', dark: '深色',
    language: '语言', diagnostics: '判断结果', model: '推断的机型', safari: '是否为 Safari',
    mode: '推断的 Safari 模式', enabled: '是否启用工具栏下方显示', yes: '是', no: '否',
    unknown: '未知', unsupported: '非 iPhone', unknownPhone: '未知 iPhone', 'not-applicable': '不适用',
    compact: 'Compact', top: 'Top', bottom: 'Bottom', open: '打开抽屉', close: '关闭抽屉', drawer: '抽屉', confirm: '确定',
    physicalDetail: '8px 屏幕边距 · 连续圆角', viewportDetail: '8px 边距 · 视口圆角',
  },
};

export type Language = keyof typeof messages;
export type Messages = typeof messages.en;
