# Algorithm Visuals

Interactive bilingual explanations for algorithm practice and system design, published at [Visual Library](https://junjiearaoxiong.github.io/algorithm-visuals/). Algorithm lessons pair a step-by-step diagram with synchronized source code. System design lessons build an architecture one decision at a time. Both support keyboard controls.

## Repository layout

```text
src/
├── assets/                 shared browser code and styles
├── chapters/
│   ├── 01-two-pointers/
│   ├── 02-hash-maps-and-sets/
│   └── …                    numbered chapters and questions
├── system-design/          architecture walkthroughs
├── index.html              catalog source
└── questions.json          ordered question registry
scripts/build-site.mjs      validates and creates _site/
tests/                      browser regression checks
```

Source folders are ordered for repository browsing. The build keeps the public URLs short and stable at `/<problem-slug>/`.

## Visuals

### 01 · Two Pointers / 双指针

- [Shift Zeros to the End / 移动零到末尾](https://junjiearaoxiong.github.io/algorithm-visuals/shift-zeros-to-the-end/)
- [Next Lexicographical Sequence / 下一字典序](https://junjiearaoxiong.github.io/algorithm-visuals/next-lexicographical-sequence/)
- [Container With Most Water / 盛最多水的容器](https://junjiearaoxiong.github.io/algorithm-visuals/container-with-most-water/)

### 02 · Hash Maps and Sets / 哈希表与集合

- [Longest Chain of Consecutive Numbers / 最长连续数字链](https://junjiearaoxiong.github.io/algorithm-visuals/longest-chain-of-consecutive-numbers/)
- [Geometric Sequence Triplets / 等比数列三元组](https://junjiearaoxiong.github.io/algorithm-visuals/geometric-sequence-triplets/)
- [Design HashMap / 设计哈希映射](https://junjiearaoxiong.github.io/algorithm-visuals/design-hashmap/)
- [Insert Delete GetRandom O(1) / O(1) 时间插入、删除和获取随机元素](https://junjiearaoxiong.github.io/algorithm-visuals/insert-delete-getrandom-o1/)
- [Insert Delete GetRandom O(1) - Duplicates allowed / O(1) 时间插入、删除和获取随机元素（允许重复）](https://junjiearaoxiong.github.io/algorithm-visuals/insert-delete-getrandom-o1-duplicates-allowed/)

### 03 · Linked Lists / 链表

- [Reverse Linked List · Iterative / 反转链表](https://junjiearaoxiong.github.io/algorithm-visuals/reverse-linked-list/)
- [Reverse Linked List · Recursive / 递归反转链表](https://junjiearaoxiong.github.io/algorithm-visuals/recursive-reverse-linked-list/)
- [Remove the Kth Last Node / 删除倒数第 K 个节点](https://junjiearaoxiong.github.io/algorithm-visuals/remove-kth-last-node/)
- [Linked List Intersection / 链表相交](https://junjiearaoxiong.github.io/algorithm-visuals/linked-list-intersection/)
- [LRU Cache / 最近最少使用缓存](https://junjiearaoxiong.github.io/algorithm-visuals/lru-cache/)
- [Palindromic Linked List / 回文链表](https://junjiearaoxiong.github.io/algorithm-visuals/palindromic-linked-list/)
- [Flatten a Multi-Level Linked List / 展平多层链表](https://junjiearaoxiong.github.io/algorithm-visuals/flatten-multilevel-linked-list/)
- [Design Linked List / 设计链表](https://junjiearaoxiong.github.io/algorithm-visuals/design-linked-list/)

### 04 · Fast and Slow Pointers / 快慢指针

- [Linked List Loop / 链表环检测](https://junjiearaoxiong.github.io/algorithm-visuals/linked-list-loop/)
- [Linked List Midpoint / 链表中点](https://junjiearaoxiong.github.io/algorithm-visuals/linked-list-midpoint/)
- [Happy Number / 快乐数](https://junjiearaoxiong.github.io/algorithm-visuals/happy-number/)

### 05 · Sliding Windows / 滑动窗口

- [Substring Anagrams / 字母异位子串](https://junjiearaoxiong.github.io/algorithm-visuals/substring-anagrams/)
- [Longest Substring With Unique Characters / 无重复字符的最长子串](https://junjiearaoxiong.github.io/algorithm-visuals/longest-unique-substring/)
- [Longest Uniform Substring After Replacements / 替换后的最长统一子串](https://junjiearaoxiong.github.io/algorithm-visuals/longest-uniform-substring-after-replacements/)

### 06 · Binary Search / 二分查找

- [Find the Insertion Index / 搜索插入位置](https://junjiearaoxiong.github.io/algorithm-visuals/find-the-insertion-index/)
- [First and Last Occurrences of a Number / 数字的首尾出现位置](https://junjiearaoxiong.github.io/algorithm-visuals/first-and-last-occurrences-of-a-number/)
- [Cutting Wood / 砍木头](https://junjiearaoxiong.github.io/algorithm-visuals/cutting-wood/)
- [Find the Target in a Rotated Sorted Array / 旋转排序数组中查找目标](https://junjiearaoxiong.github.io/algorithm-visuals/find-the-target-in-a-rotated-sorted-array/)
- [Find the Median From Two Sorted Arrays / 两个有序数组的中位数](https://junjiearaoxiong.github.io/algorithm-visuals/find-the-median-from-two-sorted-arrays/)
- [Matrix Search / 搜索二维矩阵](https://junjiearaoxiong.github.io/algorithm-visuals/matrix-search/)
- [Local Maxima in Array / 寻找局部极大值](https://junjiearaoxiong.github.io/algorithm-visuals/local-maxima-in-array/)
- [Weighted Random Selection / 按权重随机选择](https://junjiearaoxiong.github.io/algorithm-visuals/weighted-random-selection/)
- [Koko Eating Bananas / 爱吃香蕉的珂珂](https://junjiearaoxiong.github.io/algorithm-visuals/koko-eating-bananas/)

### 07 · Stacks / 栈

- [Valid Parenthesis Expression / 有效的括号](https://junjiearaoxiong.github.io/algorithm-visuals/valid-parenthesis-expression/)
- [Next Largest Number to the Right / 右侧下一个更大数](https://junjiearaoxiong.github.io/algorithm-visuals/next-largest-number-to-the-right/)
- [Evaluate Expression / 表达式求值](https://junjiearaoxiong.github.io/algorithm-visuals/evaluate-expression/)
- [Repeated Removal of Adjacent Duplicates / 反复移除相邻重复项](https://junjiearaoxiong.github.io/algorithm-visuals/repeated-removal-of-adjacent-duplicates/)
- [Implement a Queue Using Stacks / 用栈实现队列](https://junjiearaoxiong.github.io/algorithm-visuals/implement-a-queue-using-stacks/)
- [Maximums of Sliding Window / 滑动窗口最大值](https://junjiearaoxiong.github.io/algorithm-visuals/maximums-of-sliding-window/)
- [Decode String / 字符串解码](https://junjiearaoxiong.github.io/algorithm-visuals/decode-string/)
- [Daily Temperatures / 每日温度](https://junjiearaoxiong.github.io/algorithm-visuals/daily-temperatures/)

### 08 · Heaps / 堆

- [Combine Sorted Linked Lists / 合并 K 个有序链表](https://junjiearaoxiong.github.io/algorithm-visuals/combine-sorted-linked-lists/)
- [Sort a K-Sorted Array / K 有序数组排序](https://junjiearaoxiong.github.io/algorithm-visuals/sort-a-k-sorted-array/)
- [K Most Frequent Strings / 前 K 个高频字符串](https://junjiearaoxiong.github.io/algorithm-visuals/k-most-frequent-strings/)
- [Median of an Integer Stream / 整数流的中位数](https://junjiearaoxiong.github.io/algorithm-visuals/median-of-an-integer-stream/)

### 09 · Intervals / 区间

- [Merge Overlapping Intervals / 合并重叠区间](https://junjiearaoxiong.github.io/algorithm-visuals/merge-overlapping-intervals/)
- [Identify All Interval Overlaps / 找出所有区间重叠](https://junjiearaoxiong.github.io/algorithm-visuals/identify-all-interval-overlaps/)
- [Largest Overlap of Intervals / 区间最大重叠数](https://junjiearaoxiong.github.io/algorithm-visuals/largest-overlap-of-intervals/)

### 10 · Prefix Sums / 前缀和

- [Sum Between Range / 区间求和](https://junjiearaoxiong.github.io/algorithm-visuals/sum-between-range/)
- [K-Sum Subarrays / 和为 K 的子数组](https://junjiearaoxiong.github.io/algorithm-visuals/k-sum-subarrays/)
- [Product Array Without Current Element / 除自身以外数组的乘积](https://junjiearaoxiong.github.io/algorithm-visuals/product-array-without-current-element/)

### 11 · Trees / 树

#### DFS / 深度优先

- [Invert Binary Tree / 翻转二叉树](https://junjiearaoxiong.github.io/algorithm-visuals/invert-binary-tree/)
- [Balanced Binary Tree Validation / 平衡二叉树验证](https://junjiearaoxiong.github.io/algorithm-visuals/balanced-binary-tree-validation/)
- [Binary Search Tree Validation / 二叉搜索树验证](https://junjiearaoxiong.github.io/algorithm-visuals/binary-search-tree-validation/)
- [Lowest Common Ancestor / 最近公共祖先](https://junjiearaoxiong.github.io/algorithm-visuals/lowest-common-ancestor/)
- [Build Binary Tree From Preorder and Inorder Traversals / 从前序与中序遍历构建二叉树](https://junjiearaoxiong.github.io/algorithm-visuals/build-binary-tree-from-preorder-and-inorder-traversals/)
- [Maximum Sum of a Continuous Path in a Binary Tree / 二叉树最大路径和](https://junjiearaoxiong.github.io/algorithm-visuals/maximum-sum-of-a-continuous-path-in-a-binary-tree/)
- [Binary Tree Symmetry / 二叉树对称性](https://junjiearaoxiong.github.io/algorithm-visuals/binary-tree-symmetry/)
- [Kth Smallest Number in a Binary Search Tree / 二叉搜索树中第 K 小的数](https://junjiearaoxiong.github.io/algorithm-visuals/kth-smallest-number-in-a-binary-search-tree/)
- [Serialize and Deserialize a Binary Tree / 二叉树的序列化与反序列化](https://junjiearaoxiong.github.io/algorithm-visuals/serialize-and-deserialize-a-binary-tree/)
- [Path Sum / 路径总和](https://junjiearaoxiong.github.io/algorithm-visuals/path-sum/)

#### BFS / 广度优先

- [Rightmost Nodes of a Binary Tree / 二叉树每层最右节点](https://junjiearaoxiong.github.io/algorithm-visuals/rightmost-nodes-of-a-binary-tree/)
- [Widest Binary Tree Level / 二叉树最大层宽](https://junjiearaoxiong.github.io/algorithm-visuals/widest-binary-tree-level/)
- [Binary Tree Columns / 二叉树的垂序遍历](https://junjiearaoxiong.github.io/algorithm-visuals/binary-tree-columns/)

### 12 · Tries / 字典树

- [Design a Trie / 设计字典树](https://junjiearaoxiong.github.io/algorithm-visuals/design-a-trie/)
- [Replace Words / 单词替换](https://junjiearaoxiong.github.io/algorithm-visuals/replace-words/)
- [Insert and Search Words with Wildcards / 带通配符的单词插入与搜索](https://junjiearaoxiong.github.io/algorithm-visuals/insert-and-search-words-with-wildcards/)
- [Word Search / 单词搜索](https://junjiearaoxiong.github.io/algorithm-visuals/word-search/)
- [Find All Words on a Board / 在网格中找出所有单词](https://junjiearaoxiong.github.io/algorithm-visuals/find-all-words-on-a-board/)
- [Map Sum Pairs / 键值映射前缀和](https://junjiearaoxiong.github.io/algorithm-visuals/map-sum-pairs/)
- [Search Suggestions System / 搜索推荐系统](https://junjiearaoxiong.github.io/algorithm-visuals/search-suggestions-system/)

### 13 · Graphs / 图

- [Shortest Path / 最短路径](https://junjiearaoxiong.github.io/algorithm-visuals/shortest-path/)
- [Connect the Dots / 连接所有点](https://junjiearaoxiong.github.io/algorithm-visuals/connect-the-dots/)
- [Number of Islands / 岛屿数量](https://junjiearaoxiong.github.io/algorithm-visuals/number-of-islands/)

### 14 · Backtracking / 回溯

- [Combinations of a Sum / 组合总和](https://junjiearaoxiong.github.io/algorithm-visuals/combinations-of-a-sum/)
- [Phone Keypad Combinations / 电话号码字母组合](https://junjiearaoxiong.github.io/algorithm-visuals/phone-keypad-combinations/)

### 15 · Dynamic Programming / 动态规划

- [Largest Square in a Matrix / 矩阵中的最大正方形](https://junjiearaoxiong.github.io/algorithm-visuals/largest-square-in-a-matrix/)
- [Climbing Stairs / 爬楼梯](https://junjiearaoxiong.github.io/algorithm-visuals/climbing-stairs/)

### 16 · Sort and Search / 排序与搜索

- [Dutch National Flag / 荷兰国旗问题](https://junjiearaoxiong.github.io/algorithm-visuals/dutch-national-flag/)

### 17 · Math and Geometry / 数学与几何

- [The Josephus Problem / 约瑟夫问题](https://junjiearaoxiong.github.io/algorithm-visuals/the-josephus-problem/)
- [Triangle Numbers / 三角形数字](https://junjiearaoxiong.github.io/algorithm-visuals/triangle-numbers/)

## System Design

- [System Design Fundamentals / 系统设计基础](https://junjiearaoxiong.github.io/algorithm-visuals/design-fundamentals/): requirements, request flow, building blocks, and failure tradeoffs.
- [Design a URL Shortener / 设计短链接服务](https://junjiearaoxiong.github.io/algorithm-visuals/design-url-shortener/): step-by-step architecture, request flows, and an editable Excalidraw diagram.
- [Token Bucket Rate Limiter / 令牌桶限流器](https://junjiearaoxiong.github.io/algorithm-visuals/design-rate-limiter/)
- [Consistent Hashing / 一致性哈希](https://junjiearaoxiong.github.io/algorithm-visuals/design-consistent-hashing/)
- [Unique ID Generator / 唯一 ID 生成器](https://junjiearaoxiong.github.io/algorithm-visuals/design-unique-id/)
- [Notification Queue / 通知队列与重试](https://junjiearaoxiong.github.io/algorithm-visuals/design-notification-queue/)
- [Search Autocomplete / 搜索补全](https://junjiearaoxiong.github.io/algorithm-visuals/design-search-autocomplete/)
- [Replicated Key-Value Store / 副本读写](https://junjiearaoxiong.github.io/algorithm-visuals/design-replicated-key-value/)
- [News Feed Fanout / 信息流分发](https://junjiearaoxiong.github.io/algorithm-visuals/design-news-feed/)

## Development

- `npm run build` validates the registry, catalog, README inventory, and internal links, then writes the ignored `_site/` directory.
- `npm test` builds the site and runs the Chromium audit for trace synchronization, keyboard controls, responsive layout, console errors, and scene snapshots.
- GitHub Actions publishes `_site/` from `main`; no framework runtime or network dependency is used by the site.

Contributor workflow details live in [AGENT.md](AGENT.md). A reusable task prompt is available at [docs/visual-task-prompt.md](docs/visual-task-prompt.md).

## Content rights

The visual diagrams and explanations are original content. See [LICENSE](LICENSE) for the repository's all-rights-reserved notice.
