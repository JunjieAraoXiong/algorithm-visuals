export const studyTopics = [
  {
    id: 'ood', title: 'Object-Oriented Design', zh: '面向对象设计',
    cue: '有多步 API 调用，而且操作顺序会改变可观察行为。先写契约，再选内部表示。',
    terms: [
      ['API contract', '规定输入、输出、副作用与异常，比如找不到时返回 None 还是抛异常。'],
      ['State ownership', '规定谁持有和修改状态，以及多个对象共享哪些部分。'],
      ['Lazy evaluation', '先记录待办计算，等结果被请求时才执行所需部分。'],
      ['Snapshot', '保留某一时刻可见的状态，后续写入不改变这个视图。'],
      ['Cache', '复用已算出的结果；输入、依赖或版本改变时要判断是否仍有效。'],
      ['Test seam', '让测试能注入可控的时钟、随机源，或记录调用次数的函数。']
    ],
    invariant: '同一快照的任何读取，都遵循这条分支自己的操作历史。构造分支不能改变父分支将来读到的内容。',
    trap: '浅拷贝了包装对象，却在多个分支共享的可变列表里追加函数。只测单条调用链时很难发现。',
    tradeoff: '对比立即执行与延迟执行，看成本落在写入还是首次读取。只有在可观察行为允许时才缓存，先问清函数是否有副作用。',
    trace: [
      '初始账本有 A=2。创建视图 view，约定它只看创建时的余额。',
      '账本把 A 更新为 5。当前账本读到 5，view 仍必须读到 2。',
      '再建 view2。按 view2、view 的顺序读取，得到 5、2。'
    ],
    visuals: ['snapshot-array', 'design-hashmap', 'lru-cache']
  },
  {
    id: 'two-pointers', title: 'Two Pointers', zh: '双指针',
    cue: '每次比较都能安全排除一批候选，或可以边扫描边确认输出前缀。',
    terms: [
      ['Left / right', '从两端限制候选区间。常借助有序性决定丢弃哪端。'],
      ['Read / write', '读指针扫输入，写指针标记下一个输出位置。'],
      ['Monotonicity', '某一步移动后，相关数值或条件只能沿一个方向变化。'],
      ['Candidate interval', '仍可能含答案的区间，先约定闭区间或半开区间。'],
      ['Stable compaction', '原地压紧元素，同时保留被保留元素的相对顺序。'],
      ['Sliding window', '双指针围住一段连续区间，并维护区间的某项统计或约束。']
    ],
    invariant: '相向扫描中，尚未排除的解只存在于当前候选区间。读写扫描中，已写前缀恰好是已读部分的有效输出。',
    trap: '输入无序却按两端之和移动，或将 left ≤ right 用在必须选两个不同元素的题上。',
    tradeoff: '已有序时通常能 O(n) 扫描并节省空间；需要原下标且允许额外空间时，可比较散列表与排序加扫描。',
    trace: ['合并两条已排序的流 [2, 7] 与 [3, 8]。先输出 2，只移动第一条流的读指针。', '比较 7 和 3，输出 3，只移动第二条流。', '比较 7 和 8，输出 7。第一条流耗尽后追加 8。'],
    visuals: ['merge-sorted-array', 'shift-zeros-to-the-end', '3sum']
  },
  {
    id: 'heap', title: 'Heaps', zh: '堆',
    cue: '反复取当前最小或最大，或者数据持续到来且每次只需要保留一部分。',
    terms: [
      ['Priority queue', '按优先级先取元素的接口，常用二叉堆实现。'],
      ['Min heap / max heap', '最小堆根是最小值，最大堆相反。同层之间无需有序。'],
      ['Heapify', '把已有数组原地建成堆；二叉堆的自底向上建堆是 O(n)。'],
      ['Push / pop', '插入或移除根并恢复堆序，二叉堆分别是 O(log n)。'],
      ['Bounded heap', '只保留 k 个候选。根代表优先被替换的一项。'],
      ['Tie breaker', '在优先级相同时比较可排序的次关键字，如插入序号。']
    ],
    invariant: '最小堆中每个父节点都不大于其子节点，因此根是全堆的最小值。',
    trap: 'Python 的 heapq 用 (priority, payload) 时，相同优先级可能落到不可比较的 payload 上。需要可比较的并列字段。',
    tradeoff: '多次取极值时用堆；只扫一次找一个最值用线性扫描；需要全部排名时比较直接排序的复杂度和可读性。',
    trace: ['待处理任务 A、B 的优先值分别为 4、2，最小堆先取 B。', '加入优先值为 1 的任务 C，下一次先取 C。', '最后取 A。输出为 B、C、A，因为 C 是在 B 之后才到达。'],
    visuals: ['kth-largest-element-in-an-array', 'median-of-an-integer-stream', 'combine-sorted-linked-lists']
  },
  {
    id: 'sorting', title: 'Sorting', zh: '排序',
    cue: '排序后才能让相同项相邻、让区间按起点出现，或让后续扫描安全地舍弃候选。',
    terms: [
      ['Sort key', '决定比较哪个值，例如按起点排，起点相同再按终点排。'],
      ['Stability', '相同关键字保持原有相对顺序。Python 的 sorted 与 list.sort 都稳定。'],
      ['Comparison sort', '通过比较决定排列。一般输入下，比较次数最坏至少为 Ω(n log n)。'],
      ['Counting sort', '用值域中的频次建出排序结果。适用于范围窄的整数键。'],
      ['Merge sort', '递归拆半再合并。数组版本常用 O(n) 的额外缓冲。'],
      ['Partition', '按与枢轴的比较划分区域，是快速排序和快速选择的基础。']
    ],
    invariant: '合并两个有序段时，已输出的前缀就是两段未输出元素之前的最小部分，并保持有序。',
    trap: '排序改了原位置，随后还要输出原下标。多关键字时也要明确并列和逆序作用在哪一列。',
    tradeoff: '只为后处理而排序时，同时报排序和扫描成本。键域小时计数法有优势，键域很大时要计入桶的空间。',
    trace: ['记录 (A, 2)、(B, 1)、(C, 2) 按第二列升序。', 'B 先出。A 和 C 的键相同，稳定排序保留输入顺序。', '输出 B、A、C。若规则指定同分按名字降序，则应得到 B、C、A。'],
    visuals: ['sort-an-array', 'merge-overlapping-intervals', 'dutch-national-flag']
  },
  {
    id: 'union-find', title: 'Union-Find', zh: '并查集',
    cue: '关系不断合并，查询只问两项是否同组、是否闭环，或还剩几组。',
    terms: [
      ['Disjoint sets', '元素分在互不重叠的集合中，每个元素属于一个集合。'],
      ['Representative', '集合的根节点，作为当前集合的代表。'],
      ['find(x)', '沿 parent 找到 x 所属集合的根。'],
      ['union(a, b)', '根不同才连接两组，根相同则集合数保持不变。'],
      ['Path compression', '查找时让沿途节点直接或更快连到根，缩短后续查找。'],
      ['Union by size', '把较小集合的根挂到较大集合的根下，尽量限制树高。']
    ],
    invariant: 'find(a) == find(b) 当且仅当已接受的关系把 a 和 b 连通。',
    trap: '合并时改的是一个根的 parent；把普通节点直接挂走可能把它原来的分量拆开。',
    tradeoff: '路径压缩配合按大小合并，摊还接近常数。若需要实际路径，或关系会删除，要考虑保留边和使用不同的查询方案。',
    trace: ['A、B、C、D 各自一组，先合并 A 与 B，剩 3 组。', '合并 C 与 D，剩 2 组；此时查询 B 与 D 得到 false。', '合并 A 与 C，剩 1 组；再查 B 与 D 得到 true。'],
    visuals: ['merging-communities', 'number-of-provinces', 'stone-removal-game']
  },
  {
    id: 'topological-sort', title: 'Topological Sort', zh: '拓扑排序',
    cue: '条件是「先完成 A 才能做 B」，要找线性顺序或判断前置条件是否能全部满足。',
    terms: [
      ['DAG', '有向无环图。每个 DAG 至少存在一种拓扑顺序。'],
      ['Prerequisite edge', '把边定义为 prerequisite → dependent 时，出邻居是依赖当前节点的任务。'],
      ['Indegree', '进入该节点的边数；处理中表示仍未满足的前置数。'],
      ['Ready queue', '保存剩余入度为零且未处理的节点。'],
      ['Kahn’s algorithm', '反复移出一个就绪节点，扣减它的出邻居的剩余入度。'],
      ['DFS back edge', 'DFS 遇到当前递归栈中的节点，说明存在有向环。']
    ],
    invariant: '每个就绪任务的所有前置都已输出；扣减后的入度正好是它剩余的前置数。',
    trap: '漏掉没有边的顶点；或对重复边只记录一个邻居，却把入度加了两次。',
    tradeoff: '普通队列可在 O(V + E) 内给出一个顺序。若要每次选编号最小的就绪任务，用最小堆并说明额外代价。',
    trace: ['烧水 → 泡茶，取杯 → 泡茶。初始只有烧水和取杯就绪。', '完成烧水，泡茶仍有一个前置。', '完成取杯，泡茶入度归零，成为下一个可做的任务。'],
    visuals: ['prerequisites']
  },
  {
    id: 'mst', title: 'Minimum Spanning Tree', zh: '最小生成树',
    cue: '在带权无向图里，让所有点互相可达且总连接费用最低。',
    terms: [
      ['Spanning tree', '覆盖全部顶点且无环的连通子图，有 V−1 条边。'],
      ['Cut', '把顶点分成两部分。跨越两部分的边叫跨割边。'],
      ['Cut property', '对不割断已选边的割，一条最轻跨割边可加入某棵最优树。'],
      ['Kruskal', '按权重从小到大试边，接受连接当前两个不同分量的边。'],
      ['Prim', '从一个点开始，每步用最轻的出边将一个新点接入当前树。'],
      ['Spanning forest', '图不连通时，为每个连通分量生成一棵树。']
    ],
    invariant: '已选边始终构成森林，而且存在一棵最小生成树包含它们（连通图）。',
    trap: '整棵连线的总费用目标与起点到各处的路径费用不同。先写下要最小化的量。',
    tradeoff: '已有稀疏边列表时 Kruskal 容易实现。稠密隐式图可考虑 O(V²) 的朴素 Prim，避免保存 O(V²) 条边。',
    trace: ['有边 AB=1、BC=2、AC=3、CD=4。依次取 AB 和 BC。', '到 AC 时，A 和 C 已连通，加入会成环，跳过。', '取 CD，所有点连通，合计 1+2+4=7。'],
    visuals: ['connect-the-dots']
  },
  {
    id: 'segment-tree', title: 'Segment Trees', zh: '线段树',
    cue: '数组持续修改，同时反复查询一段的和、最值或其他能合并的聚合量。',
    terms: [
      ['Interval', '每个节点负责一段固定区间。选择 [l, r) 后，子段为 [l, m) 和 [m, r)。'],
      ['Leaf', '长度为 1 的区间，对应原数组里的一个位置。'],
      ['Aggregate', '节点保存区间的和、最小值等，可以从左右两段合并得到。'],
      ['Identity', '与任何值合并都不改变结果；区间和用 0，区间最小值用 +∞。'],
      ['Point update', '更新一个叶子并重算从该叶到根的聚合值。'],
      ['Lazy propagation', '区间修改时，在能完整覆盖的节点记录待下推操作。细分时再传给子节点。']
    ],
    invariant: '查询使用的每个节点值都代表它负责的整段。在带延迟标记的版本中，访问子节点前应让它看见影响该子段的待下推操作。',
    trap: '把空交集当成最小值 0，在元素全为正时会错。区间更新还要明确赋值和加法的组合顺序。',
    tradeoff: '静态区间和用前缀和可 O(1) 查询。点更新和区间和可用更短的 Fenwick tree；要支持其他可合并操作时考虑线段树。',
    trace: ['[4, 1, 7, 3] 建最小值树，两个半段分别存 1 和 3，整段存 1。', '把下标 1 改为 6；左半段重新取 min(4, 6)=4，右半段仍为 3。', '根变成 3。查询 [0, 2) 可直接用左半段的 4。'],
    visuals: ['range-module', 'sum-between-range']
  }
];
