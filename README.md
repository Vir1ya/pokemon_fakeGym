# 伪·道馆挑战

一个面向“精灵贝壳梦”社区的 Firefox/Chromium 浏览器扩展：在官方“道馆”导航右侧加入本地联盟大厅，包含八大道馆、随机八馆连战和 16 强冠军大赛。

## 当前功能

- 内容脚本在 `www.tuilixy.net` 的顶部导航插入“伪·道馆”；
- 点击后直接请求当前网页会话下的 `getpms` 接口；
- 解析社区的 XML + CDATA + HTML 返回格式；
- 八个属性道馆线性解锁；1v1 为练习，3v3/6v6 胜利授予永久徽章；
- 联盟大厅使用原创主视觉，道馆巡礼使用可交互的八馆区域地图；
- 集齐八徽章后永久开放八馆连战和冠军大赛；
- 八馆连战锁定六人队、随机道馆顺序、继承倒下状态，并提供“充分休整/艰苦补给”两种恢复规则；
- 冠军大赛生成完整随机 16 人签表，支持十六强至决赛的四轮晋级；
- 选择 1v1、3v3 或 6v6 规则，按顺序组织出战队伍；
- 为每只出战精灵分别选择 4 个战斗技能；
- 使用 PokeAPI 获取并缓存等级可用的伤害技能；
- 回合制战斗：速度、命中、属性克制、同属性加成和简化伤害；
- 队伍战支持倒下后强制换人，以及消耗一回合的主动换人；
- 对手会根据属性克制、预计伤害和剩余 HP 主动换人；
- 24 名大赛 NPC 拥有固定招牌队和王牌，签表支持悬浮查看六人阵容；
- 全局提供小白训练家、资深训练家、贝壳梦大师三档自适应难度，以最高等级和队伍中位数计算基准；
- 战斗按收回、登场、出招、扣血和倒下逐事件快速演出，日志始终记录实际受击目标；
- 本地保存徽章、连战、大赛签表、冠军次数和最近 50 场战绩；
- 战绩保存双方阵容、最终 HP 和技能，结算页展示五项百分制评分；
- 不读取密码，不读取或保存 Cookie，不修改社区精灵数据。

## 开发命令

```bash
npm install
npm run typecheck
npm test
npm run build
npm run package:firefox
npm run package:chromium
npm run package:all
```

构建产物在 `dist/`。`npm run build:firefox` 生成 Firefox 清单，`npm run build:chromium` 生成 Chrome、Edge、Brave 和 Opera 共用的 Chromium 清单。

Firefox 开发调试推荐运行 `npm run run:firefox`，或者打开 `about:debugging#/runtime/this-firefox`，选择“临时加载附加组件”，然后选择 `dist/manifest.json`。

`npm run package:firefox` 会把扩展文件本身打包到 `artifacts/`，不会把 `dist/` 目录再包一层。Firefox 的临时加载支持这个 ZIP；如果直接在普通 Firefox 中永久打开未签名 ZIP/XPI，会显示“文件已损坏”，这是 Firefox 的签名限制，不是压缩包内容损坏。要永久安装，需要提交 AMO 签名，或使用 Firefox Developer Edition/Nightly/ESR 的未签名扩展配置。

Chromium 调试时运行 `npm run build:chromium`，解压 `artifacts/pseudo-gym-chromium.zip` 后，在浏览器扩展管理页开启开发者模式并选择“加载已解压的扩展程序”。Chrome 使用 `chrome://extensions`，Edge 使用 `edge://extensions`。Chromium 商店发布包为 `artifacts/pseudo-gym-chromium.zip`。

用户需要先在社区网页中登录。若接口请求失败，插件会尝试读取当前页面里的携带精灵 DOM；如果两者都没有数据，会显示登录或重试提示。

## 当前边界

战斗仍采用简化规则，不实现特性、道具、天气、异常状态、暴击、复杂技能效果和社区奖励写回。馆主与大赛对手配置位于 `src/data/gym.ts`，进度仅保存在当前浏览器的扩展本地存储中；Firefox 与 Chromium 的存档不会自动互通。

原始抓包和账号数据文件已加入 `.gitignore`，不会作为公开 fixture 提交；测试使用 `tests/fixtures/getpms.sample.xml` 的脱敏样例。
