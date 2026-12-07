export const messages = {
  en: {
    title: 'Rounded Drawer', theme: 'Appearance', system: 'System', light: 'Light', dark: 'Dark',
    language: 'Language', diagnostics: 'Detection results', model: 'Inferred model', safari: 'Safari',
    mode: 'Safari toolbar mode', enabled: 'Under-toolbar rendering', yes: 'Yes', no: 'No',
    unknown: 'Unknown', unsupported: 'Not an iPhone', unknownPhone: 'Unknown iPhone', 'not-applicable': 'Not applicable',
    compact: 'Compact', top: 'Top', bottom: 'Bottom', open: 'Open Drawer', close: 'Close Drawer', drawer: 'Drawer', confirm: 'Confirm',
    devices: 'Devices', backDemo: 'Demo', deviceInfo: 'Device and native measurements', cornerData: 'Screen corner data',
    viewportData: 'Safari toolbar and drawer measurements', rawSamples: 'Raw time-series samples', screenshots: 'Screenshots',
    deviceIntro: 'iOS 26.5 Simulator measurements', deviceNotFound: 'Device not found', loading: 'Loading…',
    dataError: 'Could not load data.', download: 'Download raw file', fullCsv: 'Download complete corner sample CSV',
    physicalDetail: '8px screen inset · continuous corners', viewportDetail: '8px inset · viewport-aligned corners',
  },
  zh: {
    title: 'Rounded Drawer', theme: '外观', system: '跟随系统', light: '浅色', dark: '深色',
    language: '语言', diagnostics: '判断结果', model: '推断的机型', safari: '是否为 Safari',
    mode: '推断的 Safari 模式', enabled: '是否启用工具栏下方显示', yes: '是', no: '否',
    unknown: '未知', unsupported: '非 iPhone', unknownPhone: '未知 iPhone', 'not-applicable': '不适用',
    compact: 'Compact', top: 'Top', bottom: 'Bottom', open: '打开抽屉', close: '关闭抽屉', drawer: '抽屉', confirm: '确定',
    devices: '设备数据', backDemo: '返回 Demo', deviceInfo: '设备与原生测量数据', cornerData: '屏幕圆角数据',
    viewportData: 'Safari 工具栏与抽屉测量', rawSamples: '原始时序采样', screenshots: '实验截图',
    deviceIntro: 'iOS 26.5 模拟器实测机型', deviceNotFound: '未找到设备', loading: '加载中…',
    dataError: '数据加载失败。', download: '下载原始文件', fullCsv: '下载全机型圆角采样 CSV',
    physicalDetail: '8px 屏幕边距 · 连续圆角', viewportDetail: '8px 边距 · 视口圆角',
  },
};

export type Language = keyof typeof messages;
export type Messages = typeof messages.en;
