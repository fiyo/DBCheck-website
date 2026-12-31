/* ============================================================
   月度事件 —— 隐私口径：只记年份、可选月份与一句话，不记具体日期
   只有年份的事件默认落在当年 1 月，且页面不显示「1 月」
   kind: 'life'（默认，重要节点）| 'place'（到过的地方）
   格式：{ year: YYYY, month?: 1-12, text: '一句话', kind?: 'place' }
   按年份、月份升序排列；刻度尺、月格与时间轴自动计算
   ============================================================ */
window.LIFE_EVENTS = [
  { year: 1979, text: '出生于辽宁抚顺' },
  { year: 1980, text: '回到山东诸城', kind: 'place' },
  { year: 1998, text: '上大学' },
  { year: 2003, text: '在济南工作', kind: 'place' },
  { year: 2005, text: '新疆伊犁', kind: 'place' },
  { year: 2006, text: '郑州', kind: 'place' },
  { year: 2008, text: '福建漳州', kind: 'place' },
  { year: 2009, text: '江西南昌', kind: 'place' },
  { year: 2010, month: 10, text: '大女儿出生' },
  { year: 2010, text: '福建泉州、厦门', kind: 'place' },
  { year: 2011, text: '上海', kind: 'place' },
  { year: 2013, text: '北京、烟台', kind: 'place' },
  { year: 2014, text: '杭州、北京、兰州', kind: 'place' },
  { year: 2015, text: '苏州、北京、邯郸', kind: 'place' },
  { year: 2016, text: '苏州、杭州、北京', kind: 'place' },
  { year: 2017, text: '北京、上海', kind: 'place' },
  { year: 2018, text: '北京、上海、哈尔滨、贵阳、昆明、深圳、中国香港', kind: 'place' },
  { year: 2019, text: '深圳', kind: 'place' },
  { year: 2020, text: '秦皇岛', kind: 'place' },
  { year: 2021, month: 3, text: '儿子出生' },
  { year: 2023, text: '泉州、厦门', kind: 'place' },
  { year: 2024, text: '青岛、潍坊、北京', kind: 'place' },
  { year: 2026, text: '沈阳、德州、襄阳、南京、杭州', kind: 'place' },
  { year: 2026, month: 4, text: '打磨工具链' },
  { year: 2026, month: 5, text: '清理与整理' },
  { year: 2026, month: 6, text: '补齐文档与协作' },
  { year: 2026, month: 7, text: '扩展数据库巡检能力' },
  { year: 2026, month: 9, text: '更新官网' },
  { year: 2026, month: 12, text: '发布新版本' }
];
