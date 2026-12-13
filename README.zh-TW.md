# Mag Blocks Builder

[English](README.md) · 繁體中文 · [日本語](README.ja.md)

這裡維護 MangoTile 的物理核心、城堡範例、命令列模擬器和 Agent Skill。技能名稱沿用 `mangotile-physics`。

## 透過 Claude Code 市集安裝

在 Claude Code 內執行下列指令。本機試用時，將 `OWNER/mag-blocks-builder` 換成這個倉庫的絕對路徑。發布到 GitHub 後，將 OWNER 換成實際帳號或組織名稱。

```text
/plugin marketplace add OWNER/mag-blocks-builder
/plugin install mag-blocks-builder@mag-blocks-builder
/reload-plugins
```

安裝後可直接試用。

```text
/mag-blocks-builder:mangotile-physics 模擬城堡兩秒，回報休眠片數與屋頂高度。
```

新版 Claude Code 也可用 `/plugin install mag-blocks-builder --marketplace OWNER/mag-blocks-builder` 一次加入並安裝。更新時依序執行 `/plugin marketplace update mag-blocks-builder`、`/plugin update mag-blocks-builder@mag-blocks-builder` 和 `/reload-plugins`。

請準備 Node.js 22 與 pnpm 10。首次執行時可能需要允許安裝鎖定版本的依賴。外掛沒有自動安裝腳本。Claude Code 請在市集外掛與下方獨立技能中擇一，避免載入兩份。

## 安裝獨立 Agent Skill

這個技能可讓支援 Agent Skills 的工具在沒有瀏覽器的環境模擬磁力片、量測位移、檢查休眠與拆除支撐的結果。獨立使用只需要 Node.js 22、pnpm 10 及技能內的兩個依賴。這是非官方 MNTL 近似模型。

### 從 ZIP 安裝

下載 [mangotile-physics.zip](./mangotile-physics.zip)。在希望使用技能的專案根目錄執行以下指令，將 ZIP 路徑換成下載位置。若已安裝同名技能，先備份本機修改。

```sh
mkdir -p .agents/skills
unzip -n ~/Downloads/mangotile-physics.zip -d .agents/skills
pnpm --dir .agents/skills/mangotile-physics install --frozen-lockfile --ignore-scripts
pnpm --dir .agents/skills/mangotile-physics test
```

上例的 `.agents/skills` 適用於 Codex 和 Gemini CLI。Claude Code 請將路徑改成 `.claude/skills`。若要供所有專案使用，在相應目錄前加上 `$HOME/`。更新時請先移走舊目錄，`unzip -n` 會跳過已存在的檔案。

### 同時安裝到三種工具

在目標專案執行以下指令，將路徑換成本機原始碼位置，或在公開後使用 GitHub 擁有者與倉庫名稱。

```sh
npx skills@1.7.4 add /path/to/mag-blocks-builder --skill mangotile-physics -a codex claude-code gemini-cli --copy
for dir in .agents/skills .claude/skills; do
  pnpm --dir "$dir/mangotile-physics" install --frozen-lockfile --ignore-scripts
  pnpm --dir "$dir/mangotile-physics" test
done
```

Codex 可用 `$mangotile-physics`，Claude Code 可用 `/mangotile-physics`。Gemini CLI 在受信任的工作區內執行 `/skills reload` 和 `/skills list` 後，以自然語言描述任務。其他 AI 可讀取 [繁中使用指南](skills/mangotile-physics/references/zh-TW.md)，產生場景 JSON，再從技能目錄執行 `node scripts/run.js < scene.json`。無法執行程式時，請將實際輸出提供給 AI 分析。

> 使用 mangotile-physics 模擬六片方片堆疊，等結構穩定後抽掉底片，比較剩下五片的中心高度和休眠狀態。

也可以從專案根目錄直接取得 JSON 結果。

```sh
echo '{"example":"castle","seconds":2}' | node .agents/skills/mangotile-physics/scripts/run.js
```

[SKILL.md](skills/mangotile-physics/SKILL.md) 說明自訂場景輸入、毫米座標與產品整合。安裝依賴會取得 Three.js 和 Rapier，ZIP 不含 node_modules。

## 測試與打包

使用 Node.js 22、pnpm 10 和 Python 3，在倉庫根目錄執行以下指令。

```sh
pnpm --dir skills/mangotile-physics install --frozen-lockfile --ignore-scripts
pnpm --dir skills/mangotile-physics test
python3 package-skill.py
shasum -a 256 -c mangotile-physics.zip.sha256
```

ZIP 提供 Agent 安裝。發布前請確認授權。

若只需要在網頁使用引擎，請從網頁專案執行以下指令。假設兩個專案位於同一個父目錄。

```sh
mkdir -p vendor
pnpm --dir ../mag-blocks-builder/skills/mangotile-physics pack --pack-destination "$PWD/vendor"
pnpm add ./vendor/mangotile-physics-0.1.0.tgz
```

新版請先更新技能 package.json 的版本，將指令中的檔名換成新版本，並一併提交網頁的套件檔案與鎖檔。可從 `mangotile-physics/castle` 匯入 buildCastle 與 rotation。

## 研究與建模

磁力片透過塑膠外殼邊緣的磁鐵連接。相鄰的邊可對齊、折起形成牆面，也可能受載分離。[夢想家組合](https://www.angelbaby.com.tw/zh-hant/products/1320110400035-37)列出大小方形、正三角、直角三角與等腰三角。[魔術師組合](https://www.bb888.com.tw/products/mntlmagician)還有六角形、彩窗、球道與車件。此版實作前五種與長方形，未涵蓋特殊件。參考 [LDraw Nova](https://github.com/anteloc/ldraw-nova) 的零件組裝概念，未使用其程式或檔案格式。

[第三方比較](https://planet573.com/blog/d/10)提供 75 mm 級方片與 MNTL 厚度 7.1 mm 的依據。其餘片型比例依整數邊長推估。每單位面積 30 g、摩擦係數 0.45、恢復係數 0.08、每單位邊兩個磁點均為假設。磁點方向近似平行時，在 15 mm 內施加成對吸引力及阻尼，作用點偏離質心會產生力矩。未模擬磁鐵在槽內翻轉、極性排斥、塑膠變形或手部施力。拖曳時由指標控制位置。暫不能預測真實承重。

校準需逐片測量尺寸、重量、磁鐵位置，量測不同間隙與夾角下的吸力、拉脫力、滑動臨界角，最後以懸臂與疊塔實驗交叉驗證。

## 靜止與喚醒

磁力以持續作用力參與接觸求解，Rapier 在片件速度穩定降低後讓它們休眠。可用 `body.isSleeping()` 查詢。休眠期間仍會推進物理世界，碰撞、移除支撐、拖曳、靠近的磁點或改變重力與磁力都能重新觸發運動。使用 `sim.gravity` 與 `sim.strength` 調整參數，核心會負責喚醒。

## 堆疊與碰撞

以 1/720 秒步進，可用 geometry() 取得圓角凸包的核心頂點。每面使用 0.075 mm 的 [Rapier 接觸邊距](https://rapier.rs/javascript3d/classes/ColliderDesc.html#setContactSkin)，因此平放時穩定間距通常約 7.25 mm。靜態地面下方 0.1125 mm 另設鎖定支撐體，限制高負載下的沉陷。這些是數值求解參數，不代表實物具有空隙或雙層地板。

回歸測試涵蓋十二片方片、混合片型、六種片型從 120 mm 掉到四層同型片上，以及暫停時的放置檢查。落下測試量測相鄰中心高度差，無法保證任意角度與衝擊速度下都完全沒有局部穿透。

## 延伸

`simulation.js` 可直接在 Node 或瀏覽器匯入，無 DOM 依賴。長度單位為 75 mm，Y 朝上，時間為秒。gravity 使用 m/s²，strength 為無因次倍率。

```js
import { Simulation, dt } from 'mangotile-physics'
const sim = new Simulation()
const body = sim.add('square', [0, 1, 0])
sim.add('triangle', [0, 1, -0.84])
for (let i = 0; i < 1 / dt; i++) sim.step()
console.log(body.translation(), body.rotation())
sim.remove(body)
sim.world.free()
```
