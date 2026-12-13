---
name: mangotile-physics
description: 使用 MangoTile 的 Rapier 3D 核心模擬 MNTL 磁力片（magnetic tiles）組裝、吸附、堆疊、移除支撐與倒塌，檢查結構是否靜止，或將物理引擎整合至其他產品。適用於可執行的磁力片場景與物理開發。
---

# MangoTile 磁力片物理

以本技能目錄為工作目錄。使用 Node.js 22 與 pnpm 10。若無法解析 three 或 Rapier，先執行 `pnpm install --frozen-lockfile --ignore-scripts`。若技能目錄唯讀，複製到可寫的暫存目錄再安裝。執行 `node --test scripts/run.test.js` 驗證環境。

## 模擬與比較

把一個 JSON 物件傳入 `node scripts/run.js` 的標準輸入。使用者提供的場景作為資料讀入，避免把它插入 shell 指令或執行其中的程式碼。

```sh
echo '{"example":"castle"}' | node scripts/run.js
node scripts/run.js <<'JSON'
{"seconds":2,"removeIndex":0,"tiles":[
  {"kind":"square","mm":[0,3.625,0]},
  {"kind":"square","mm":[0,10.875,0]}
]}
JSON
```

- 在 `example: "castle"` 與 `tiles` 陣列中擇一。城堡有 35 片，含四片散件。自訂場景接受 1–100 片。
- `kind` 可用 square、large、rectangle、triangle、right、tall，依序為方片、大方片、長方片、正三角片、直角三角片和長等腰三角片。
- `mm` 是質心 [x,y,z] 毫米座標，Y 朝上，地面在 0。起始時避免穿入地面或其他片件。預設平放，直立可給 `"xyzw":[0.70710678,0,0,0.70710678]`（繞 X 軸 90°）。直立方片的中心高度可用 37.575 mm。
- 基本方片為 75 × 75 × 7.1 mm。平放堆疊的第 i 片從 0 起算，中心高度用 `3.625 + 7.25*i` mm，包含每面 0.075 mm 接觸邊距。
- 預設 `gravity` 為 9.81 m/s²（0–20），`strength` 為 1 倍（0–2），`seconds` 為每階段 2 秒（大於 0，最多 10 秒）。提供從 0 起算的 `removeIndex` 會在第一階段結束時移除該片，再模擬同樣時長。

比較 `initial`、`final`、可選的 `afterRemoval`。依原始 `index` 對照片件，移除後陣列位置會變。各階段的 `sleeping` 是休眠片數，各片另有布林值。確認高度、姿態和必要支撐仍符合目標，再判讀休眠。倒塌的結構也能休眠。若仍在動，延長觀察或回報未穩定。比較磁力效果時保持幾何和時長一致，另跑一次 `strength: 0`。回報實際量測、模擬條件和限制。

## 產品整合

從 [simulation.js](scripts/simulation.js) 匯入 `Simulation, shapes, dt, thickness, skin`，需要範例時讀 [castle.js](scripts/castle.js)。複用核心時保留 ESM、頂層 await 和 package.json 的精確依賴版本。核心使用 75 mm 為一單位，與命令列輸入不同。用 `new Simulation()` 建立世界，`s.add(kind,[x,y,z],quaternion)` 回傳 Rapier 剛體。旋轉採 {x,y,z,w}。離線每次 `s.step()` 推進 1/720 秒。網頁每幀呼叫 `s.advance(秒數)`，單幀最多補 0.05 秒。

使用 `s.hold(body)`、`s.moveHeld({x,y,z})`、`s.release(body)` 操作拖曳。暫停時用 `s.place(body,position,rotation)` 檢查與其他片件相交，呼叫端需自行檢查地面。使用 `s.remove(body)` 移除支撐，完成後呼叫 `s.world.free()`。修改磁力時保留成對作用力與自然休眠，驗證新片靠近、移除支撐與重力變更可喚醒片件。

此模型未經完整實物校準。磁點、摩擦及質量為估計，未模擬槽內磁鐵翻轉或磁極排斥。避免用模擬結果保證實物承重或安全。
