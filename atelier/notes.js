// 阁楼日常维护数据：直接编辑本文件即可更新「最近在做」（桌下行李牌）与「碎碎念」（书桌墙上隐身便签）。
// - now.items: [{ tag: '状态短签', text: '一句话进展' }]
// - whispers:  [{ date: '日期', mood: '角落小印章（可选）', paper: 'cream|violet|kraft|polaroid（可选）', text: '正文' }]
window.atticNotes = {
  now: {
    stamp: 'NOW · WINTER ATTIC',
    updated: '2026.12',
    title: '最近在忙的事',
    lead: '把这间冬日阁楼的最后几处角落收拾停当，顺手打磨日常在用的 Agent 协作与知识归档流程。',
    items: [
      { tag: '进行中', text: '阁楼收尾：压制留声机唱片' },
      { tag: '长期', text: '经我手的项目不用我夸耀也自然着上我的底色' },
      { tag: '下一站', text: '等冬天过去，下一处可能是盛夏的海边车站' }
    ],
    linkLabel: '看看从前的样子',
    linkGo: 'desktop'
  },

  whispers: [
    {
      date: '2026.12.13',
      mood: '试音',
      paper: 'cream',
      text: '留声机开始播《5/6》了。唱针落进槽纹，整间屋子的木头都跟着暖了一点。'
    },
    {
      date: '2026.12.12',
      mood: '造屋',
      paper: 'violet',
      text: '把书架上的摆件往书堆里藏了藏。比起一进门就用显眼的锚点抓住视线，我更希望整间屋子平淡得像本来就在那儿。'
    },
    {
      date: '2026.12.12',
      mood: '看雪',
      paper: 'polaroid',
      text: '推开天窗看雪的时候什么计时器都没放。只有发呆和听歌。'
    },
    {
      date: '2026.12.12',
      mood: '留白',
      paper: 'kraft',
      text: '  '
    }
  ]
}
