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

### Blind 75

[Read the Blind 75 in NeetCode order](https://junjiearaoxiong.github.io/algorithm-visuals/blind-75/). The ordered list in `src/blind-75.json` points to existing lesson slugs. Reading position and completion are stored separately in the browser.

### ByteByteGo 101

[Read ByteByteGo 101](https://junjiearaoxiong.github.io/algorithm-visuals/bytebytego/) or [read the summaries](https://junjiearaoxiong.github.io/algorithm-visuals/bytebytego/?view=read). The first 15 chapters follow the study sequence in `src/bytebytego.json`. The last four use the order of [Coding Interview Patterns](https://bytebytego.com/exercises/coding-patterns). Both lists use the same completion and review marks for shared lessons, with separate reading positions.

### Databricks 27

[Read the 27 coding questions](https://junjiearaoxiong.github.io/algorithm-visuals/databricks/) or [review the summaries](https://junjiearaoxiong.github.io/algorithm-visuals/databricks/?view=read). The sequence in `src/databricks.json` combines interview reports and related practice versions across roles. Question 25 shares the existing Time Based Key-Value Store lesson. The integer division lesson uses LLVM IR.

### Company question sets

Company tags (`"kind": "company"` under `tags` in `src/questions.json`) drive the Companies filter and the 题单 / Question set switch in the catalog's progress panel. Google, Meta, Amazon, Databricks and Mercor are registered. To add questions to a company's set, append its id to each question's `tags`, e.g. `"tags": ["two-pointers", "google", "meta"]`. A company appears in the catalog once at least one question carries its tag. To add another company, register a new tag with `"kind": "company"`; no code changes are needed.

## Visuals

### 01 · Two Pointers / 双指针

- [Shift Zeros to the End / 移动零到末尾](https://junjiearaoxiong.github.io/algorithm-visuals/shift-zeros-to-the-end/)
- [Next Lexicographical Sequence / 下一字典序](https://junjiearaoxiong.github.io/algorithm-visuals/next-lexicographical-sequence/)
- [Container With Most Water / 盛最多水的容器](https://junjiearaoxiong.github.io/algorithm-visuals/container-with-most-water/)
- [3Sum / 三数之和](https://junjiearaoxiong.github.io/algorithm-visuals/3sum/)
- [Merge Sorted Array / 合并两个有序数组](https://junjiearaoxiong.github.io/algorithm-visuals/merge-sorted-array/)
- [Trapping Rain Water / 接雨水](https://junjiearaoxiong.github.io/algorithm-visuals/trapping-rain-water/)
- [Longest Palindromic Substring / 最长回文子串](https://junjiearaoxiong.github.io/algorithm-visuals/longest-palindromic-substring/)
- [Find the Index of the First Occurrence in a String / 找出字符串中第一个匹配项的下标](https://junjiearaoxiong.github.io/algorithm-visuals/find-the-index-of-the-first-occurrence-in-a-string/)
- [Longest Common Prefix / 最长公共前缀](https://junjiearaoxiong.github.io/algorithm-visuals/longest-common-prefix/)
- [Valid Palindrome / 验证回文串](https://junjiearaoxiong.github.io/algorithm-visuals/valid-palindrome/)
- [Palindromic Substrings / 回文子串](https://junjiearaoxiong.github.io/algorithm-visuals/palindromic-substrings/)
- [Pair Sum - Sorted / 有序数组的两数之和](https://junjiearaoxiong.github.io/algorithm-visuals/pair-sum-sorted/)

### 02 · Hash Maps and Sets / 哈希表与集合

- [Longest Chain of Consecutive Numbers / 最长连续数字链](https://junjiearaoxiong.github.io/algorithm-visuals/longest-chain-of-consecutive-numbers/)
- [Geometric Sequence Triplets / 等比数列三元组](https://junjiearaoxiong.github.io/algorithm-visuals/geometric-sequence-triplets/)
- [Design HashMap / 设计哈希映射](https://junjiearaoxiong.github.io/algorithm-visuals/design-hashmap/)
- [Insert Delete GetRandom O(1) / O(1) 时间插入、删除和获取随机元素](https://junjiearaoxiong.github.io/algorithm-visuals/insert-delete-getrandom-o1/)
- [Insert Delete GetRandom O(1) - Duplicates allowed / O(1) 时间插入、删除和获取随机元素（允许重复）](https://junjiearaoxiong.github.io/algorithm-visuals/insert-delete-getrandom-o1-duplicates-allowed/)
- [Two Sum / 两数之和](https://junjiearaoxiong.github.io/algorithm-visuals/two-sum/)
- [Valid Anagram / 有效的字母异位词](https://junjiearaoxiong.github.io/algorithm-visuals/valid-anagram/)
- [Contains Duplicate / 存在重复元素](https://junjiearaoxiong.github.io/algorithm-visuals/contains-duplicate/)
- [Group Anagrams / 字母异位词分组](https://junjiearaoxiong.github.io/algorithm-visuals/group-anagrams/)
- [Encode and Decode Strings / 字符串的编码与解码](https://junjiearaoxiong.github.io/algorithm-visuals/encode-and-decode-strings/)
- [Verify Sudoku Board / 验证数独棋盘](https://junjiearaoxiong.github.io/algorithm-visuals/verify-sudoku-board/)

### 03 · Linked Lists / 链表

- [Reverse Linked List · Iterative / 反转链表](https://junjiearaoxiong.github.io/algorithm-visuals/reverse-linked-list/)
- [Reverse Linked List · Recursive / 递归反转链表](https://junjiearaoxiong.github.io/algorithm-visuals/recursive-reverse-linked-list/)
- [Remove the Kth Last Node / 删除倒数第 K 个节点](https://junjiearaoxiong.github.io/algorithm-visuals/remove-kth-last-node/)
- [Linked List Intersection / 链表相交](https://junjiearaoxiong.github.io/algorithm-visuals/linked-list-intersection/)
- [LRU Cache / 最近最少使用缓存](https://junjiearaoxiong.github.io/algorithm-visuals/lru-cache/)
- [Palindromic Linked List / 回文链表](https://junjiearaoxiong.github.io/algorithm-visuals/palindromic-linked-list/)
- [Flatten a Multi-Level Linked List / 展平多层链表](https://junjiearaoxiong.github.io/algorithm-visuals/flatten-multilevel-linked-list/)
- [Design Linked List / 设计链表](https://junjiearaoxiong.github.io/algorithm-visuals/design-linked-list/)
- [Rotate List / 旋转链表](https://junjiearaoxiong.github.io/algorithm-visuals/rotate-list/)
- [Add Two Numbers / 两数相加](https://junjiearaoxiong.github.io/algorithm-visuals/add-two-numbers/)
- [All O`one Data Structure / 全 O(1) 的数据结构](https://junjiearaoxiong.github.io/algorithm-visuals/all-oone-data-structure/)
- [Merge Two Sorted Lists / 合并两个有序链表](https://junjiearaoxiong.github.io/algorithm-visuals/merge-two-sorted-lists/)
- [Reorder List / 重排链表](https://junjiearaoxiong.github.io/algorithm-visuals/reorder-list/)

### 04 · Fast and Slow Pointers / 快慢指针

- [Linked List Loop / 链表环检测](https://junjiearaoxiong.github.io/algorithm-visuals/linked-list-loop/)
- [Linked List Midpoint / 链表中点](https://junjiearaoxiong.github.io/algorithm-visuals/linked-list-midpoint/)
- [Happy Number / 快乐数](https://junjiearaoxiong.github.io/algorithm-visuals/happy-number/)
- [Find the Duplicate Number / 寻找重复数](https://junjiearaoxiong.github.io/algorithm-visuals/find-the-duplicate-number/)

### 05 · Sliding Windows / 滑动窗口

- [Substring Anagrams / 字母异位子串](https://junjiearaoxiong.github.io/algorithm-visuals/substring-anagrams/)
- [Longest Substring With Unique Characters / 无重复字符的最长子串](https://junjiearaoxiong.github.io/algorithm-visuals/longest-unique-substring/)
- [Longest Uniform Substring After Replacements / 替换后的最长统一子串](https://junjiearaoxiong.github.io/algorithm-visuals/longest-uniform-substring-after-replacements/)
- [Best Time to Buy and Sell Stock / 买卖股票的最佳时机](https://junjiearaoxiong.github.io/algorithm-visuals/best-time-to-buy-and-sell-stock/)
- [Fruit Into Baskets / 水果成篮](https://junjiearaoxiong.github.io/algorithm-visuals/fruit-into-baskets/)
- [Contains Duplicate II / 存在重复元素 II](https://junjiearaoxiong.github.io/algorithm-visuals/contains-duplicate-ii/)
- [Count Zero Request Servers / 统计没有收到请求的服务器数目](https://junjiearaoxiong.github.io/algorithm-visuals/count-zero-request-servers/)
- [Minimum Window Substring / 最小覆盖子串](https://junjiearaoxiong.github.io/algorithm-visuals/minimum-window-substring/)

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
- [Time Based Key-Value Store / 基于时间的键值存储](https://junjiearaoxiong.github.io/algorithm-visuals/time-based-key-value-store/)
- [Snapshot Array / 快照数组](https://junjiearaoxiong.github.io/algorithm-visuals/snapshot-array/)
- [Sqrt(x) / x 的平方根](https://junjiearaoxiong.github.io/algorithm-visuals/sqrtx/)
- [Find Minimum in Rotated Sorted Array / 寻找旋转排序数组中的最小值](https://junjiearaoxiong.github.io/algorithm-visuals/find-minimum-in-rotated-sorted-array/)

### 07 · Stacks / 栈

- [Valid Parenthesis Expression / 有效的括号](https://junjiearaoxiong.github.io/algorithm-visuals/valid-parenthesis-expression/)
- [Next Largest Number to the Right / 右侧下一个更大数](https://junjiearaoxiong.github.io/algorithm-visuals/next-largest-number-to-the-right/)
- [Evaluate Expression / 表达式求值](https://junjiearaoxiong.github.io/algorithm-visuals/evaluate-expression/)
- [Repeated Removal of Adjacent Duplicates / 反复移除相邻重复项](https://junjiearaoxiong.github.io/algorithm-visuals/repeated-removal-of-adjacent-duplicates/)
- [Implement a Queue Using Stacks / 用栈实现队列](https://junjiearaoxiong.github.io/algorithm-visuals/implement-a-queue-using-stacks/)
- [Maximums of Sliding Window / 滑动窗口最大值](https://junjiearaoxiong.github.io/algorithm-visuals/maximums-of-sliding-window/)
- [Decode String / 字符串解码](https://junjiearaoxiong.github.io/algorithm-visuals/decode-string/)
- [Daily Temperatures / 每日温度](https://junjiearaoxiong.github.io/algorithm-visuals/daily-temperatures/)
- [Remove K Digits / 移掉 K 位数字](https://junjiearaoxiong.github.io/algorithm-visuals/remove-k-digits/)

### 08 · Heaps / 堆

- [Combine Sorted Linked Lists / 合并 K 个有序链表](https://junjiearaoxiong.github.io/algorithm-visuals/combine-sorted-linked-lists/)
- [Sort a K-Sorted Array / K 有序数组排序](https://junjiearaoxiong.github.io/algorithm-visuals/sort-a-k-sorted-array/)
- [K Most Frequent Strings / 前 K 个高频字符串](https://junjiearaoxiong.github.io/algorithm-visuals/k-most-frequent-strings/)
- [Median of an Integer Stream / 整数流的中位数](https://junjiearaoxiong.github.io/algorithm-visuals/median-of-an-integer-stream/)
- [Task Scheduler / 任务调度器](https://junjiearaoxiong.github.io/algorithm-visuals/task-scheduler/)
- [Process Tasks Using Servers / 使用服务器处理任务](https://junjiearaoxiong.github.io/algorithm-visuals/process-tasks-using-servers/)
- [Movie Recommendations: Top K / 电影推荐：前 K 部](https://junjiearaoxiong.github.io/algorithm-visuals/movie-recommendations-top-k/)
- [Kth Largest Element in an Array / 数组中的第 K 个最大元素](https://junjiearaoxiong.github.io/algorithm-visuals/kth-largest-element-in-an-array/)
- [Top K Frequent Elements / 前 K 个高频元素](https://junjiearaoxiong.github.io/algorithm-visuals/top-k-frequent-elements/)
- [Design a Food Rating System / 设计食物评分系统](https://junjiearaoxiong.github.io/algorithm-visuals/design-a-food-rating-system/)
- [Design a Number Container System / 设计数字容器系统](https://junjiearaoxiong.github.io/algorithm-visuals/design-a-number-container-system/)
- [Stock Price Fluctuation / 股票价格波动](https://junjiearaoxiong.github.io/algorithm-visuals/stock-price-fluctuation/)
- [Design Movie Rental System / 设计电影租借系统](https://junjiearaoxiong.github.io/algorithm-visuals/design-movie-rental-system/)

### 09 · Intervals / 区间

- [Merge Overlapping Intervals / 合并重叠区间](https://junjiearaoxiong.github.io/algorithm-visuals/merge-overlapping-intervals/)
- [Identify All Interval Overlaps / 找出所有区间重叠](https://junjiearaoxiong.github.io/algorithm-visuals/identify-all-interval-overlaps/)
- [Largest Overlap of Intervals / 区间最大重叠数](https://junjiearaoxiong.github.io/algorithm-visuals/largest-overlap-of-intervals/)
- [My Calendar I / 我的日程安排表 I](https://junjiearaoxiong.github.io/algorithm-visuals/my-calendar-i/)
- [Meeting Rooms II / 会议室 II](https://junjiearaoxiong.github.io/algorithm-visuals/meeting-rooms-ii/)
- [Employee Free Time / 员工空闲时间](https://junjiearaoxiong.github.io/algorithm-visuals/employee-free-time/)
- [Data Stream as Disjoint Intervals / 将数据流变为多个不相交区间](https://junjiearaoxiong.github.io/algorithm-visuals/data-stream-as-disjoint-intervals/)
- [Range Module / Range 模块](https://junjiearaoxiong.github.io/algorithm-visuals/range-module/)
- [Insert Interval / 插入区间](https://junjiearaoxiong.github.io/algorithm-visuals/insert-interval/)
- [Non Overlapping Intervals / 无重叠区间](https://junjiearaoxiong.github.io/algorithm-visuals/non-overlapping-intervals/)
- [Meeting Rooms / 会议室](https://junjiearaoxiong.github.io/algorithm-visuals/meeting-rooms/)

### 10 · Prefix Sums / 前缀和

- [Sum Between Range / 区间求和](https://junjiearaoxiong.github.io/algorithm-visuals/sum-between-range/)
- [K-Sum Subarrays / 和为 K 的子数组](https://junjiearaoxiong.github.io/algorithm-visuals/k-sum-subarrays/)
- [Product Array Without Current Element / 除自身以外数组的乘积](https://junjiearaoxiong.github.io/algorithm-visuals/product-array-without-current-element/)
- [Maximum Good Subarray Sum / 最大好子数组和](https://junjiearaoxiong.github.io/algorithm-visuals/maximum-good-subarray-sum/)

### 11 · Trees / 树
- [Maximum Depth of Binary Tree / 二叉树的最大深度](https://junjiearaoxiong.github.io/algorithm-visuals/maximum-depth-of-binary-tree/)
- [Same Tree / 相同的树](https://junjiearaoxiong.github.io/algorithm-visuals/same-tree/)
- [Subtree of Another Tree / 另一棵树的子树](https://junjiearaoxiong.github.io/algorithm-visuals/subtree-of-another-tree/)
- [Lowest Common Ancestor of a Binary Search Tree / 二叉搜索树的最近公共祖先](https://junjiearaoxiong.github.io/algorithm-visuals/lowest-common-ancestor-of-a-binary-search-tree/)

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
- [Validate a Tree from a Parent Array / 用父节点数组验证树](https://junjiearaoxiong.github.io/algorithm-visuals/validate-tree-from-parent-array/)

#### BFS / 广度优先

- [Rightmost Nodes of a Binary Tree / 二叉树每层最右节点](https://junjiearaoxiong.github.io/algorithm-visuals/rightmost-nodes-of-a-binary-tree/)
- [Widest Binary Tree Level / 二叉树最大层宽](https://junjiearaoxiong.github.io/algorithm-visuals/widest-binary-tree-level/)
- [Binary Tree Columns / 二叉树的垂序遍历](https://junjiearaoxiong.github.io/algorithm-visuals/binary-tree-columns/)
- [Binary Tree Level Order Traversal / 二叉树的层序遍历](https://junjiearaoxiong.github.io/algorithm-visuals/binary-tree-level-order-traversal/)

### 12 · Tries / 字典树

- [Design a Trie / 设计字典树](https://junjiearaoxiong.github.io/algorithm-visuals/design-a-trie/)
- [Replace Words / 单词替换](https://junjiearaoxiong.github.io/algorithm-visuals/replace-words/)
- [Insert and Search Words with Wildcards / 带通配符的单词插入与搜索](https://junjiearaoxiong.github.io/algorithm-visuals/insert-and-search-words-with-wildcards/)
- [Word Search / 单词搜索](https://junjiearaoxiong.github.io/algorithm-visuals/word-search/)
- [Find All Words on a Board / 在网格中找出所有单词](https://junjiearaoxiong.github.io/algorithm-visuals/find-all-words-on-a-board/)
- [Map Sum Pairs / 键值映射前缀和](https://junjiearaoxiong.github.io/algorithm-visuals/map-sum-pairs/)
- [Search Suggestions System / 搜索推荐系统](https://junjiearaoxiong.github.io/algorithm-visuals/search-suggestions-system/)
- [Design File System / 设计文件系统](https://junjiearaoxiong.github.io/algorithm-visuals/design-file-system/)

### 13 · Graphs / 图

- [Shortest Path / 最短路径](https://junjiearaoxiong.github.io/algorithm-visuals/shortest-path/)
- [Connect the Dots / 连接所有点](https://junjiearaoxiong.github.io/algorithm-visuals/connect-the-dots/)
- [Number of Islands / 岛屿数量](https://junjiearaoxiong.github.io/algorithm-visuals/number-of-islands/)
- [Number of Enclaves / 飞地的数量](https://junjiearaoxiong.github.io/algorithm-visuals/number-of-enclaves/)
- [Number of Provinces / 省份数量](https://junjiearaoxiong.github.io/algorithm-visuals/number-of-provinces/)
- [Battleships in a Board / 甲板上的战舰](https://junjiearaoxiong.github.io/algorithm-visuals/battleships-in-a-board/)
- [Path with Maximum Probability / 概率最大的路径](https://junjiearaoxiong.github.io/algorithm-visuals/path-with-maximum-probability/)
- [Critical Connections in a Network / 查找集群内的关键连接](https://junjiearaoxiong.github.io/algorithm-visuals/critical-connections-in-a-network/)
- [Shortest Path With At Most K Consecutive Identical Characters / 最多 K 个连续相同字符的最短路径](https://junjiearaoxiong.github.io/algorithm-visuals/shortest-path-with-at-most-k-consecutive-identical-characters/)
- [Merging Communities / 合并社区](https://junjiearaoxiong.github.io/algorithm-visuals/merging-communities/)
- [Shortest Transformation Sequence / 最短转换序列](https://junjiearaoxiong.github.io/algorithm-visuals/shortest-transformation-sequence/)
- [Prerequisites / 先修课程](https://junjiearaoxiong.github.io/algorithm-visuals/prerequisites/)
- [Clone Graph / 克隆图](https://junjiearaoxiong.github.io/algorithm-visuals/clone-graph/)
- [Pacific Atlantic Water Flow / 太平洋大西洋水流问题](https://junjiearaoxiong.github.io/algorithm-visuals/pacific-atlantic-water-flow/)
- [Graph Valid Tree / 图是否为树](https://junjiearaoxiong.github.io/algorithm-visuals/graph-valid-tree/)
- [Number of Connected Components in an Undirected Graph / 无向图中连通分量的数目](https://junjiearaoxiong.github.io/algorithm-visuals/number-of-connected-components-in-an-undirected-graph/)
- [Alien Dictionary / 火星词典](https://junjiearaoxiong.github.io/algorithm-visuals/alien-dictionary/)
- [Matrix Infection / 矩阵感染](https://junjiearaoxiong.github.io/algorithm-visuals/matrix-infection/)
- [Bipartite Graph Validation / 二分图验证](https://junjiearaoxiong.github.io/algorithm-visuals/bipartite-graph-validation/)
- [Longest Increasing Path / 矩阵中的最长递增路径](https://junjiearaoxiong.github.io/algorithm-visuals/longest-increasing-path/)

### 14 · Backtracking / 回溯

- [Subsets / 子集](https://junjiearaoxiong.github.io/algorithm-visuals/subsets/)
- [Combinations / 组合](https://junjiearaoxiong.github.io/algorithm-visuals/combinations/)
- [Permutations / 全排列](https://junjiearaoxiong.github.io/algorithm-visuals/permutations/)
- [Combinations of a Sum / 组合总和](https://junjiearaoxiong.github.io/algorithm-visuals/combinations-of-a-sum/)
- [Phone Keypad Combinations / 电话号码字母组合](https://junjiearaoxiong.github.io/algorithm-visuals/phone-keypad-combinations/)
- [Subsets II / 子集 II](https://junjiearaoxiong.github.io/algorithm-visuals/subsets-ii/)
- [Combination Sum II / 组合总和 II](https://junjiearaoxiong.github.io/algorithm-visuals/combination-sum-ii/)
- [Permutations II / 全排列 II](https://junjiearaoxiong.github.io/algorithm-visuals/permutations-ii/)
- [Generate Parentheses / 括号生成](https://junjiearaoxiong.github.io/algorithm-visuals/generate-parentheses/)
- [Palindrome Partitioning / 分割回文串](https://junjiearaoxiong.github.io/algorithm-visuals/palindrome-partitioning/)
- [N-Queens / N 皇后](https://junjiearaoxiong.github.io/algorithm-visuals/n-queens/)
- [Sudoku Solver / 解数独](https://junjiearaoxiong.github.io/algorithm-visuals/sudoku-solver/)
- [N Queens / N 皇后方案计数](https://junjiearaoxiong.github.io/algorithm-visuals/count-n-queens/)

### 15 · Dynamic Programming / 动态规划

- [Largest Square in a Matrix / 矩阵中的最大正方形](https://junjiearaoxiong.github.io/algorithm-visuals/largest-square-in-a-matrix/)
- [Climbing Stairs / 爬楼梯](https://junjiearaoxiong.github.io/algorithm-visuals/climbing-stairs/)
- [Russian Doll Envelopes / 俄罗斯套娃信封问题](https://junjiearaoxiong.github.io/algorithm-visuals/russian-doll-envelopes/)
- [Best Time to Buy and Sell Stock II / 买卖股票的最佳时机 II](https://junjiearaoxiong.github.io/algorithm-visuals/best-time-to-buy-and-sell-stock-ii/)
- [Best Time to Buy and Sell Stock III / 买卖股票的最佳时机 III](https://junjiearaoxiong.github.io/algorithm-visuals/best-time-to-buy-and-sell-stock-iii/)
- [Best Time to Buy and Sell Stock IV / 买卖股票的最佳时机 IV](https://junjiearaoxiong.github.io/algorithm-visuals/best-time-to-buy-and-sell-stock-iv/)
- [Minimum Coin Combination / 最少硬币组合](https://junjiearaoxiong.github.io/algorithm-visuals/minimum-coin-combination/)
- [Matrix Pathways / 矩阵路径](https://junjiearaoxiong.github.io/algorithm-visuals/matrix-pathways/)
- [Neighborhood Burglary / 邻里盗窃](https://junjiearaoxiong.github.io/algorithm-visuals/neighborhood-burglary/)
- [Longest Common Subsequence / 最长公共子序列](https://junjiearaoxiong.github.io/algorithm-visuals/longest-common-subsequence/)
- [Maximum Subarray Sum / 最大子数组和](https://junjiearaoxiong.github.io/algorithm-visuals/maximum-subarray-sum/)
- [0/1 Knapsack / 0/1 背包](https://junjiearaoxiong.github.io/algorithm-visuals/knapsack/)
- [House Robber II / 打家劫舍 II](https://junjiearaoxiong.github.io/algorithm-visuals/house-robber-ii/)
- [Decode Ways / 解码方法](https://junjiearaoxiong.github.io/algorithm-visuals/decode-ways/)
- [Maximum Product Subarray / 乘积最大子数组](https://junjiearaoxiong.github.io/algorithm-visuals/maximum-product-subarray/)
- [Word Break / 单词拆分](https://junjiearaoxiong.github.io/algorithm-visuals/word-break/)
- [Longest Increasing Subsequence / 最长递增子序列](https://junjiearaoxiong.github.io/algorithm-visuals/longest-increasing-subsequence/)
- [Jump Game / 跳跃游戏](https://junjiearaoxiong.github.io/algorithm-visuals/jump-game/)
- [Gas Stations / 加油站](https://junjiearaoxiong.github.io/algorithm-visuals/gas-stations/)
- [Candies / 分发糖果](https://junjiearaoxiong.github.io/algorithm-visuals/candies/)

### 16 · Sort and Search / 排序与搜索

- [Dutch National Flag / 荷兰国旗问题](https://junjiearaoxiong.github.io/algorithm-visuals/dutch-national-flag/)
- [Sort an Array / 排序数组](https://junjiearaoxiong.github.io/algorithm-visuals/sort-an-array/)
- [Minimum Moves to Equal Array Elements II / 最小操作次数使数组元素相等 II](https://junjiearaoxiong.github.io/algorithm-visuals/minimum-moves-to-equal-array-elements-ii/)
- [Sort Linked List / 链表排序](https://junjiearaoxiong.github.io/algorithm-visuals/sort-linked-list/)

### 17 · Math and Geometry / 数学与几何

- [The Josephus Problem / 约瑟夫问题](https://junjiearaoxiong.github.io/algorithm-visuals/the-josephus-problem/)
- [Triangle Numbers / 三角形数字](https://junjiearaoxiong.github.io/algorithm-visuals/triangle-numbers/)
- [Missing Number / 丢失的数字](https://junjiearaoxiong.github.io/algorithm-visuals/missing-number/)
- [Power of Two / 2 的幂](https://junjiearaoxiong.github.io/algorithm-visuals/power-of-two/)
- [Count Primes / 计数质数](https://junjiearaoxiong.github.io/algorithm-visuals/count-primes/)
- [Stone Removal Game / 移除石头游戏](https://junjiearaoxiong.github.io/algorithm-visuals/stone-removal-game/)
- [Number of 1 Bits / 位 1 的个数](https://junjiearaoxiong.github.io/algorithm-visuals/number-of-1-bits/)
- [Counting Bits / 比特位计数](https://junjiearaoxiong.github.io/algorithm-visuals/counting-bits/)
- [Reverse Bits / 颠倒二进制位](https://junjiearaoxiong.github.io/algorithm-visuals/reverse-bits/)
- [Sum of Two Integers / 两整数之和](https://junjiearaoxiong.github.io/algorithm-visuals/sum-of-two-integers/)
- [Rotate Image / 旋转图像](https://junjiearaoxiong.github.io/algorithm-visuals/rotate-image/)
- [Spiral Matrix / 螺旋矩阵](https://junjiearaoxiong.github.io/algorithm-visuals/spiral-matrix/)
- [Set Matrix Zeroes / 矩阵置零](https://junjiearaoxiong.github.io/algorithm-visuals/set-matrix-zeroes/)
- [Lonely Integer / 只出现一次的整数](https://junjiearaoxiong.github.io/algorithm-visuals/lonely-integer/)
- [Swap Odd and Even Bits / 交换奇偶位](https://junjiearaoxiong.github.io/algorithm-visuals/swap-odd-and-even-bits/)
- [Reverse 32-Bit Integer / 反转 32 位整数](https://junjiearaoxiong.github.io/algorithm-visuals/reverse-32-bit-integer/)
- [Maximum Collinear Points / 最多共线点数](https://junjiearaoxiong.github.io/algorithm-visuals/maximum-collinear-points/)

### 18 · Databricks / 编程面试题

- [Lazy Array / 惰性数组](https://junjiearaoxiong.github.io/algorithm-visuals/lazy-array/)
- [Modified Tic Tac Toe / 可配置的井字棋](https://junjiearaoxiong.github.io/algorithm-visuals/modified-tic-tac-toe/)
- [Hit Counter / 五分钟请求计数](https://junjiearaoxiong.github.io/algorithm-visuals/hit-counter/)
- [MockHashMap Class Design / 读写速率统计](https://junjiearaoxiong.github.io/algorithm-visuals/mock-hashmap/)
- [Run-Length Encoded Iterator / 游程编码迭代器](https://junjiearaoxiong.github.io/algorithm-visuals/rle-iterator/)
- [Snapshot Interface / 快照集合](https://junjiearaoxiong.github.io/algorithm-visuals/snapshot-interface/)
- [Customer Revenue Management API / 客户收入与推荐奖励](https://junjiearaoxiong.github.io/algorithm-visuals/customer-revenue-management-api/)
- [Encoder / 游程编码与位打包](https://junjiearaoxiong.github.io/algorithm-visuals/encoder/)
- [Optimal Commute Path / 最优通勤路线](https://junjiearaoxiong.github.io/algorithm-visuals/optimal-commute-path/)
- [Maximum Sum / 不相邻房屋的最大收益](https://junjiearaoxiong.github.io/algorithm-visuals/maximum-sum/)
- [CIDR · Ordered Firewall Rules / 按顺序匹配地址前缀](https://junjiearaoxiong.github.io/algorithm-visuals/cidr/)
- [Path Between Nodes / 斐波那契树路径](https://junjiearaoxiong.github.io/algorithm-visuals/path-between-nodes/)
- [Permutation Query / 首个异位词的起点](https://junjiearaoxiong.github.io/algorithm-visuals/permutation-query/)
- [Interval Range / 按位置删除区间中的整数](https://junjiearaoxiong.github.io/algorithm-visuals/interval-range/)
- [String Interval Deletion / 删除覆盖串中的字符](https://junjiearaoxiong.github.io/algorithm-visuals/string-interval-deletion/)
- [Dependencies / 构建任务的瓶颈](https://junjiearaoxiong.github.io/algorithm-visuals/dependencies/)
- [File Directory · Encryption Cost / 文件目录的最小加密成本](https://junjiearaoxiong.github.io/algorithm-visuals/file-directory/)
- [Group Connection / 连通所有节点组](https://junjiearaoxiong.github.io/algorithm-visuals/group-connection/)
- [Falling Block / 方块下落距离](https://junjiearaoxiong.github.io/algorithm-visuals/falling-block/)
- [Server Failover / 数据库故障转移](https://junjiearaoxiong.github.io/algorithm-visuals/server-failover/)
- [Top K Values per Key / 每个键的前 K 大值](https://junjiearaoxiong.github.io/algorithm-visuals/top-k-values-per-key/)
- [Minimum Knight Moves / 骑士的最少移动次数](https://junjiearaoxiong.github.io/algorithm-visuals/minimum-knight-moves/)
- [Largest Square and Rectangle / 最大全 1 正方形与矩形](https://junjiearaoxiong.github.io/algorithm-visuals/largest-square-and-rectangle/)
- [Max Area of Island / 最大岛屿面积](https://junjiearaoxiong.github.io/algorithm-visuals/max-area-of-island/)
- [IP Range to CIDR Blocks / 连续地址的最少前缀块](https://junjiearaoxiong.github.io/algorithm-visuals/ip-range-to-cidr/)
- [LLVM · Integer Division / 用 LLVM IR 实现整数除法](https://junjiearaoxiong.github.io/algorithm-visuals/llvm-integer-division/)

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
