const report = {
  internCoding: ['一亩三分地 · 2026 Summer 实习 VO', 'https://www.1point3acres.com/bbs/thread-1149837-1-1.html'],
  codingAndCommute: ['一亩三分地 · 2025 转岗 VO', 'https://www.1point3acres.com/bbs/thread-1155285-1-1.html'],
  decemberIntern: ['一亩三分地 · 2025 年 12 月实习 VO', 'https://www.1point3acres.com/bbs/thread-1156717-1-1.html'],
  decemberIndex: ['一亩三分地 · 实习 VO 公开摘要', 'https://www.1point3acres.com/bbs/tag/databricks-1890-9.html'],
  arrayFullTime: ['一亩三分地 · 2026 全职 VO', 'https://www.1point3acres.com/bbs/thread-1171295-1-1.html'],
  tic2025: ['Taro · 2025 美国实习技术轮', 'https://www.jointaro.com/interviews/companies/databricks/experiences/software-engineering-intern-united-states-september-1-2025-no-offer-neutral-c5a917c0/'],
  tic2024: ['Taro · 2024 美国实习技术轮', 'https://www.jointaro.com/interviews/companies/databricks/experiences/software-engineering-intern-united-states-october-21-2024-no-offer-neutral-df1d7c82/'],
  commute: ['LeetCode · 2025 技术电面', 'https://leetcode.com/discuss/post/6411153/databricks-technical-phone-screen-bfs-by-3txb/'],
  rle: ['WhiteBox · 2025 实习终轮自述', 'https://whitebox.ac/intel/24f4cb32-0915-412a-9f07-41bea04d2772'],
  sde: ['2025 SDE 面经 · 两轮自述', 'https://interviewexperiences.in/experience/databricks/databricks-interview-sde'],
  cidr: ['一亩三分地 · 2022 本科实习面经', 'https://www.1point3acres.com/bbs/thread-933131-1-1.html']
};

const lc = (number, slug) => ['LeetCode ' + number + ' · 题面', 'https://leetcode.com/problems/' + slug + '/'];

export const questionGroups = {
  priority: 'Databricks 优先练习',
  reported: 'Databricks 单篇实习面经',
  adjacent: 'Databricks 相关题族',
  foundations: '按专题练习'
};

export const practiceStages = {
  coding: 'Coding / Debugging / Testing',
  algorithms: 'AI-Assisted Algorithms'
};

export const interviewQuestions = [
  {
    id: 'lazy-array', title: 'Lazy Array', zh: '惰性数组', group: 'priority', stage: 'coding', topics: ['ood'],
    evidence: '实习 VO 的 Coding 轮与全职 VO 均有题族线索。以下为重写练习规格。',
    sources: [report.internCoding, report.arrayFullTime, report.codingAndCommute],
    prompt: '设计 LazyArray。map(fn) 返回一个新对象，调用时不得执行 fn。index_of(target) 返回应用全部转换后第一个匹配的下标，找不到返回 -1。',
    followups: ['从同一对象分出两条 map 链，交错查询，两条链互不影响。', '写测试验证 map 不执行 fn，以及找到匹配值后不再处理后续元素。', '要求 map 为 O(1)。函数均为纯函数时，讨论重复查找时可以缓存哪些结果。']
  },
  {
    id: 'tic-tac-toe', title: 'Generalized Tic-Tac-Toe', zh: '可配置井字棋', group: 'priority', stage: 'coding', topics: ['ood'],
    evidence: '2024 和 2025 实习技术轮提到可变棋盘形状和连线长度。另一篇实习 VO 的 Coding 公开摘要提到模拟玩家。',
    sources: [report.tic2025, report.tic2024, report.decemberIntern, report.decemberIndex],
    prompt: '在 N×N 棋盘上让双方轮流落子。横、竖或斜线连续 K 个同色棋子即胜。每次落子后报告非法操作、继续、获胜或平局。',
    followups: ['棋盘改为 M×N，仍允许两种斜线方向。', '支持撤销最后一步并正确恢复轮次、赢家和平局状态。', '增加随机玩家，测试中能指定它如何从合法空位选择。']
  },
  {
    id: 'sf-to-hq', title: 'SF to HQ', zh: '通勤网格', group: 'priority', stage: 'algorithms', topics: ['heap'],
    aliases: 'optimal commute grid bfs 通勤 最短路径 换乘',
    evidence: '实习 VO 的算法轮点名此题族，往届转岗 VO 也提到通勤题。主练使用公开技术电面的固定方式版本。',
    sources: [report.internCoding, report.commute, report.codingAndCommute],
    prompt: '从网格的 S 走到 D，只能上下左右移动。每格标记允许的交通方式或障碍。选定方式后全程保持同一种。每种方式有固定的单步时间和整趟费用，返回总时间最短的方式，时间相同取费用最低，仍相同取编号最小。不可达时返回 None。',
    followups: ['允许付出时间和费用换乘，指定在哪里能换。', '限制最多换乘一次，返回所选路径和换乘位置。', '部分路段时间可能为零。设计一个能抓出错误提前停止的输入。']
  },
  {
    id: 'rle-iterator', title: 'RLE Iterator', zh: '游程编码迭代器', group: 'reported', stage: 'coding', topics: ['ood'],
    evidence: '一篇 2025 实习终轮自述点名本题族。主练采用公开的 LC 900 接口。',
    sources: [report.rle, lc(900, 'rle-iterator')],
    prompt: '输入为一串 (count, value) 对。实现 next(n)，消耗 n 个展开后的元素并返回最后一个。剩余不足时耗尽并返回 -1。禁止展开整个序列。',
    followups: ['添加不会消耗状态的 peek(n)。', '输入改为一次性迭代器，只能向前取压缩段。', '段长可能超过 10^12，补一组包含空段和边界消耗的测试。']
  },
  {
    id: 'rolling-qps', title: 'KV Store + Rolling QPS', zh: '键值存储与滚动 QPS', group: 'reported', stage: 'coding', topics: ['ood'],
    evidence: '一篇实习 VO 的公开摘要在算法轮提到 KV 和 QPS。主练的 5 分钟接口参考公开 SDE 机器编码面经。',
    sources: [report.decemberIndex, report.sde],
    prompt: '实现 get 和 put，并分别返回这两种操作过去 300 秒内的平均 QPS。接收可注入的时钟。约定窗口开闭、未命中是否计数，以及首次查询时的分母。',
    followups: ['同一时间戳有多次操作，验证边界秒的计数。', '支持过去 24 小时内任意时间段的精确查询。', '限制统计状态的总内存，并说明超出限制时允许的误差。']
  },
  {
    id: 'cidr', title: 'IPv4 / CIDR Matching', zh: 'IPv4 前缀匹配', group: 'reported', stage: 'coding', topics: [],
    evidence: '2022 本科实习技术轮有 CIDR 题族。主练使用公开技术电面的首条规则匹配版本。',
    sources: [report.cidr, ['一亩三分地 · 技术电面', 'https://www.1point3acres.com/bbs/thread-1157120-1-1.html']],
    prompt: '给定一个 IPv4 地址和有顺序的 CIDR 规则，返回第一条匹配规则的编号，若无匹配则返回 -1。覆盖 /0 与 /32。',
    followups: ['改为选择最长匹配前缀，同长度按输入顺序决定。', '查询改为整个子网，区分部分覆盖和完全覆盖。', '同一组大量规则会被反复查询，定义预处理的目标。']
  },
  {
    id: 'fibonacci-tree', title: 'Fibonacci Tree Path', zh: '斐波那契树路径', group: 'adjacent', stage: 'algorithms', topics: [],
    evidence: '2025 SDE 算法轮自述，此处使用自拟编号约定。',
    sources: [report.sde],
    prompt: 'T0 和 T1 各是单节点。Tn 的左子树是 T(n−2)，右子树是 T(n−1)。按先序从 0 编号。给定 n 和两个节点编号，用 L、U、R 表示两点间路径，不显式构造整棵树。',
    followups: ['覆盖两个节点相同、其中一个是根，以及编号越界。', '只返回路径边数。', '同一个 n 会收到多次查询，可在首次查询前预处理。']
  },
  {
    id: 'snapshot-set', title: 'Snapshot Set', zh: '快照集合', group: 'adjacent', stage: 'coding', topics: ['ood'],
    evidence: '往届全职技术电面候选人报告。',
    sources: [['一亩三分地 · 2026 全职电面', 'https://www.1point3acres.com/bbs/thread-1183929-1-1.html']],
    prompt: '实现 add、remove、contains 和 iterator。迭代器必须看到自己创建时的集合内容，允许任何迭代顺序。',
    followups: ['在多次写入之间创建三个迭代器，得到三个独立快照。', '同一个元素经历添加、删除、再次添加，验证旧迭代器。', '迭代器很多，写入很少。说明如何控制时间和空间开销。']
  },
  {
    id: 'referral-revenue', title: 'Revenue with Referrals', zh: '推荐收入排行', group: 'adjacent', stage: 'coding', topics: ['ood', 'heap', 'sorting'],
    evidence: '2022 应届全职报告涉及此题族。以下为练习规格。',
    sources: [['一亩三分地 · 2022 NG 面经', 'https://www.1point3acres.com/bbs/thread-943884-1-1.html']],
    prompt: '添加用户时记录直接收入和可选推荐人，直接推荐人同时增加等额收入。实现 query(k, threshold)，按收入递增返回达到阈值的前 k 位用户，并明确并列顺序。',
    followups: ['支持退款和收入更正。', '支持间接推荐并明确每一层的贡献金额。', '加入大量查询、少量更新的工作负载，比较维护额外状态的成本。']
  },
  {
    id: 'lazy-dictionary', title: 'Lazy Dictionary', zh: '惰性字典', group: 'foundations', stage: 'coding', topics: ['ood'],
    evidence: '原创 OOD 变体。',
    sources: [],
    prompt: '从 key 到 value 的映射初始化。map_values(fn) 返回一个新对象且不马上执行 fn。get(key) 只对命中的 key 应用变换序列，缺失时报 KeyError。',
    followups: ['两个分支交错查找。测试未读的 key 与缺失的 key 都不会调用 fn。', '添加 set，明确原对象和已创建分支应看到哪个值。', '允许纯函数结果缓存，并定义调用者修改输入映射时的契约。']
  },
  {
    id: 'two-sum-ii', title: 'Two Sum II', zh: '有序数组两数之和', group: 'foundations', stage: 'algorithms', topics: ['two-pointers'],
    evidence: '公开基础题。', sources: [lc(167, 'two-sum-ii-input-array-is-sorted')],
    prompt: '有序数组中恰有一对不同位置的元素之和等于 target，返回两个位置（从 1 开始）。只用 O(1) 额外空间。',
    followups: ['可能无解或有多解，返回不同的数值对。', '改为找三个元素，结果中同一数值三元组只出现一次。']
  },
  {
    id: 'kth-largest-element-in-an-array', title: 'Kth Largest Element', zh: '数组中的第 K 大元素', group: 'foundations', stage: 'algorithms', topics: ['heap'],
    evidence: '公开基础题。', sources: [lc(215, 'kth-largest-element-in-an-array')], visual: 'kth-largest-element-in-an-array',
    prompt: '给定未排序的整数数组和 k，返回按值降序排在第 k 位的元素。重复值各占一个位置。',
    followups: ['改成持续到来的整数流，随时查询第 k 大。', '改为找频率最高的 k 个值，定义并列顺序。', '改为随时查询最近 w 个数的中位数。']
  },
  {
    id: 'merge-overlapping-intervals', title: 'Merge Intervals', zh: '合并区间', group: 'foundations', stage: 'algorithms', topics: ['sorting'],
    evidence: '公开基础题。', sources: [lc(56, 'merge-intervals')], visual: 'merge-overlapping-intervals',
    prompt: '合并一组顺序任意的闭区间，使结果覆盖相同的点且区间互不相交。',
    followups: ['输入已按起点排序，插入一个新区间并合并相交部分。', '改为半开区间，计算需要的最少会议室数。']
  },
  {
    id: 'redundant-connection', title: 'Redundant Connection', zh: '冗余连接', group: 'foundations', stage: 'algorithms', topics: ['union-find'],
    evidence: '公开基础题。', sources: [lc(684, 'redundant-connection')],
    prompt: '给一棵无向树添加一条原先不存在的边。返回删掉后可恢复为树的一条边。若有多个答案，取输入中最后出现的一条。',
    followups: ['加入一系列边，每次返回当前连通分量数。', '允许删除边，并在线查询两个节点当前是否相连。']
  },
  {
    id: 'course-schedule-ii', title: 'Course Schedule II', zh: '课程安排 II', group: 'foundations', stage: 'algorithms', topics: ['topological-sort'],
    evidence: '公开基础题。', sources: [lc(210, 'course-schedule-ii')],
    prompt: '给定课程总数和若干 [course, prerequisite] 对，返回一个可修完全部课程的顺序。无法完成时返回空列表。',
    followups: ['要求返回字典序最小的合法顺序。', '改为回答 prerequisite 是否经由一门或多门课程间接依赖的问题。']
  },
  {
    id: 'min-cost-connect-points', title: 'Min Cost to Connect All Points', zh: '连接所有点的最小费用', group: 'foundations', stage: 'algorithms', topics: ['mst', 'union-find'],
    evidence: '公开基础题。', sources: [lc(1584, 'min-cost-to-connect-all-points')],
    prompt: '给定平面上不同的点。连接任意两点的费用为其曼哈顿距离，求让所有点连通的最小总费用。',
    followups: ['给定一些已建成的免费连接，求还需支出的费用。', '改成只允许使用给定边，图不连通时返回每个连通分量的最小费用。']
  },
  {
    id: 'range-sum-mutable', title: 'Range Sum Query (Mutable)', zh: '可修改的区间和', group: 'foundations', stage: 'algorithms', topics: ['segment-tree'],
    evidence: '公开基础题。', sources: [lc(307, 'range-sum-query-mutable')],
    prompt: '给定数组，支持在线执行 update(index, value) 和 sum_range(left, right)，后者返回闭区间的元素和。',
    followups: ['点更新照旧，查询改成区间最小值。', '同时支持把一个区间的每个值都加上 delta，以及查询区间和。']
  }
];
