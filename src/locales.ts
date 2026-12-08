export const messages = {
  en: {
    title: 'Rounded Drawer', theme: 'Appearance', system: 'System', light: 'Light', dark: 'Dark',
    intro: 'This drawer renders beneath the toolbar in iOS Safari, perfectly matching the iPhone’s screen corners at the bottom and mimicking the style of a native iOS sheet. Give it a try!',
    language: 'Language', diagnostics: 'Detection results', model: 'Inferred model', safari: 'Safari',
    mode: 'Safari tab bar layout', enabled: 'Under-toolbar rendering', yes: 'Yes', no: 'No',
    iPhoneRequired: 'Currently only supported on iPhone. Try using an iPhone.',
    safariRequired: 'Currently only supported in Safari. Try opening this page in Safari.',
    unknownModelPrefix: 'Your iPhone model is not supported yet. If you can, please ',
    unknownModelFeedback: 'send feedback by email',
    unknownModelSuffix: '. (Support for iPhone Duo is already in progress.)',
    sendFeedback: 'Send feedback',
    feedbackSubject: 'Rounded Drawer compatibility feedback',
    feedbackBody: 'Please enter your feedback here:\n\n\n- Your iOS version:\n- Your iPhone model:\n\n\nIf possible, please attach a screenshot of your Safari browser. Thank you very much!',
    unknown: 'Unknown', unsupported: 'Not an iPhone', unknownPhone: 'Unknown iPhone', 'not-applicable': 'Not applicable',
    compact: 'Compact', top: 'Top', bottom: 'Bottom', open: 'Open Drawer', close: 'Close Drawer', drawer: 'Drawer', confirm: 'Confirm',
    physicalDetail: 'Look at the bottom corners of this drawer. They perfectly match the screen corners.',
  },
  zh: {
    title: 'Rounded Drawer', theme: '外观', system: '跟随系统', light: '浅色', dark: '深色',
    intro: '这个抽屉组件在 iOS Safari 上可以在工具栏下方渲染，底部完美吻合 iPhone 屏幕圆角，模仿 iOS 原生的 sheet 样式。试试看！',
    language: '语言', diagnostics: '判断结果', model: '推断的机型', safari: '是否为 Safari',
    mode: 'Safari 标签页栏布局', enabled: '是否启用工具栏下方显示', yes: '是', no: '否',
    iPhoneRequired: '目前只支持 iPhone，试试换一台 iPhone 设备。',
    safariRequired: '目前只支持 Safari，试试在 Safari 中打开。',
    unknownModelPrefix: '你的 iPhone 机型还没有适配。如果方便的话可以',
    unknownModelFeedback: '邮件反馈',
    unknownModelSuffix: '。（iPhone Duo 的适配已经在进行中）',
    sendFeedback: '发送反馈',
    feedbackSubject: 'Rounded Drawer 适配反馈',
    feedbackBody: '请在此填写反馈内容：\n\n\n- 你的 iOS 版本：\n- 你的 iPhone 机型：\n\n\n如果方便的话，可以在邮件中附带一张你的 Safari 截图。非常感谢！',
    unknown: '未知', unsupported: '非 iPhone', unknownPhone: '未知 iPhone', 'not-applicable': '不适用',
    compact: 'Compact', top: 'Top', bottom: 'Bottom', open: '打开抽屉', close: '关闭抽屉', drawer: '抽屉', confirm: '确定',
    physicalDetail: '快看这个抽屉下方的圆角，完美匹配了屏幕圆角。',
  },
};

export type Language = keyof typeof messages;
export type Messages = typeof messages.en;
