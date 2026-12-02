# 世界书工坊（v5.21.0）

月相现在管两类世界书，**逻辑完全分开**：

| | 酒馆外部世界书 | 月相自有世界书 |
|---|---|---|
| 存在哪 | 酒馆的 `data/<user>/worlds/*.json` | 脚本自己：`localStorage['moon_phase_worldbook_library_v1']` |
| 月相能改什么 | 只改**启用状态** | 全量 CRUD（增删改、排序、导入导出） |
| 正文归谁 | 酒馆，月相只读 | 月相，玩家随便写 |
| 怎么进 prompt | 酒馆自己的 World Info 引擎 | 月相每轮自己拼一段注入 |

## 1. 数据结构

```js
// localStorage: moon_phase_worldbook_library_v1
{
  v: 1,
  books: [
    {
      id: 'wb_xxx',            // 内部 id，跟文件名无关
      name: '雨夜学园',          // 书名（可改）
      enabled: true,           // 整本是否注入
      entries: [ {...}, ... ], // 原样保存的条目对象（见下）
      meta: { ... },           // 导入时顶层的其它字段，导出时还原
      createdAt, updatedAt
    }
  ],
  external: {
    master: false,             // 接管总开关
    selected: { '书名': true }, // 玩家勾了哪些酒馆书
    snapshot: { '书名': false },// 接管前它是什么状态
    applied:  { '书名': true }  // 我们把它改成了什么
  }
}
```

### 条目为什么原样存

条目对象**就是导入时那份 JSON 里的对象**（深拷贝一份），编辑器只改它展示的字段：

- 标题优先后写回 `comment`（原来用 `name` / `title` 的就写回原字段）
- 关键词写回 `key`（原来叫 `keys` 的保持 `keys`）
- 次要关键词写回 `keysecondary`（原来叫 `secondary_keys` 的保持原名）
- 正文写回 `content`（原来叫 `value` 的保持 `value`）
- 启用写回 `disable`（只有这一条用 `enabled` 语义时才写 `enabled`）
- 顺序写回 `order`，常驻写回 `constant`

其它字段（`depth`、`probability`、`group`、`selective`、`extensions`、以及任何我们不认识的键）**一个字都不动**。编辑器底部有一个折叠区，会把这些字段的 JSON 原样列出来，玩家能看见「还有东西被保留着」。

### uid 与下标对齐

导出的格式是 `{ entries: { "0": {...}, "1": {...} } }`。JS 对象遇到整数键会按数值升序重排，所以如果保留原 uid 又调整过条目顺序，导出再导入就会整体错位。

因此：**每次结构性改动（新增 / 复制 / 删除 / 上下移）后，`uid` 一律重排为数组下标**，导出时键也用下标。这样三件事永远一致：列表顺序 = 导出键序 = 再导入后的数组顺序。世界书里的 `group` 用的是分组名而不是 uid，重排不影响引用。

## 2. 导入

认这几种形状：

```json
{ "name": "书名", "entries": { "0": {...}, "1": {...} } }   // 酒馆导出
{ "entries": [ {...}, {...} ] }                              // 数组
[ {...}, {...} ]                                             // 裸数组
{ "0": {...}, "1": {...} }                                   // 没包裹的裸表
```

校验规则：

- 不是合法 JSON → 报错，**不落库**
- 找不到任何条目 → 报错，不落库
- 条目既没正文也没关键词 → 跳过，并在提示里说明跳了几条
- 同名书已存在 → 自动加 `(2)` 后缀，不覆盖

## 3. 启用 / 接管 / 还原

### 自有书
`book.enabled` 就是开关，关掉整本不注入。删书前点两次「删除」才真删（防误触）。

### 外部书（酒馆的）

关键原则：**只在玩家明确要求时才动酒馆的开关，并且只还原自己动过的。**

1. 勾选一本书 = 记进 `selected`。接管关着的时候只记不动。
2. 打开「接管」= 遍历 `selected`：
   - 第一次碰到这本书 → 把当前状态记进 `snapshot`
   - 调用酒馆的启用接口把它打开，记进 `applied`
3. 关掉「接管」= 遍历 `applied`：
   - 现在还是我们设的那个值 → 还回 `snapshot`
   - 现在已经是别的值（玩家自己改过）→ **不动**，记进「玩家已覆盖」，只清记录

写状态走的是酒馆自己的 `#world_info` 多选框 + `change` 事件：ST 会自己重算 `selected_world_info` 并存盘，月相不去改它的内部数组 —— 这样不跟酒馆的设置体系打架，也不会被下一次 `settings` 覆盖。

拿不到那个下拉框（酒馆 UI 没挂载 / 版本不同）时，只读不写，并在界面上提示去酒馆面板手动勾。

**「月相关闭」的定义**：把「接管」开关关掉。脚本被卸载时不会自动还原 —— 因为那等于每次刷新页面都强行改一遍玩家的设置，比不还更烦人。卸载前想还原，先关掉开关。

## 4. 注入

自有书由 `injectMoonWorldbookPrompt()` 在每轮 `generation_started` 时拼一段进 system 区（position 0 / depth 2）：

- 勾了 `constant` 的条目：每轮都发
- 其余条目：**关键词在最近 4 条消息里出现过**才发
- 排序：常驻优先，其次按 `order` 从大到小
- 整段上限 6000 字，超了按上面的顺序截断
- 一本书都没启用 / 一条都没命中 → 清空这个注入键，不留空壳

同时也并进 `_collectAllWorldbooks`，所以核心规则探测、「从世界书搬时间线」、自检里的字数统计都能看到这些条目。

## 5. 已知限制

1. **关键词匹配比酒馆窄**：不跑正则、不吃 `probability`、不做 `keysecondary` 的与/或逻辑、不看 `scanDepth`。只做「关键词字面出现在最近 4 条消息里」。
2. **不写回酒馆文件**：自有书只活在月相这边。想让酒馆也用，导出 JSON 再从酒馆的「世界书 → 导入」走一遍。
3. **外部书只接管「全局启用」**：角色卡绑定的 lorebook（`chat_metadata.world_info`）不在接管范围内，那是每张卡自己的设定。
4. **同名书**：酒馆内部本来就允许重名，界面按名字匹配，重名时会取第一个。
5. **导出下载可能被拦**：iOS 内嵌浏览器会拦 `a[download]`，这时退到剪贴板；剪贴板也不可用就只提示失败（数据仍在库里的，不会丢）。

## 6. 对外函数（自检 / 测试用）

`wbReadLib` `wbSaveLib` `wbCreateBook` `wbDeleteBook` `wbRenameBook` `wbToggleBook` `wbCopyBook`
`wbAddEntry` `wbUpdateEntry` `wbPatchEntry` `wbDeleteEntry` `wbCopyEntry` `wbMoveEntry`
`wbParseWorldbookJson` `wbExportWorldbook`
`wbExternalState` `wbSetExternalEnabled` `wbSelectExternal` `wbApplyExternalAll` `wbRestoreExternalAll` `wbSetMaster` `wbExternalDrift`
`wbBuildPromptText` `injectMoonWorldbookPrompt` `wbCollectEntries` `wbAppendOwnBooks`
`openWorldbookManager` `closeWorldbookManager`
