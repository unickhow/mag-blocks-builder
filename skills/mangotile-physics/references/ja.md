# MangoTile Physics の使い方

[英語の仕様](../SKILL.md) · [繁體中文](zh-TW.md)

SKILL.md があるディレクトリで Node.js 22 と pnpm 10 を使います。書き込みできない場合はフォルダー全体を作業用ディレクトリにコピーします。

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm test
echo '{"example":"castle"}' | node scripts/run.js
node scripts/run.js <<'JSON'
{"seconds":2,"removeIndex":0,"tiles":[
  {"kind":"square","mm":[0,3.625,0]},
  {"kind":"square","mm":[0,10.875,0]}
]}
JSON
```

入力には城のサンプル（35枚）または `tiles`（1～100枚）を指定します。外部の JSON は `node scripts/run.js < scene.json` で読み込みます。実行環境がなければ入力と手順を示し、予測と実測を区別してください。

- `kind` は square（正方形）、large（大正方形）、rectangle（長方形）、triangle（正三角形）、right（直角三角形）、tall（二等辺三角形）から選びます。
- `mm` は中心座標 [x,y,z] です。Y 軸が上向きで床は 0 mm です。基本の正方形は 75 × 75 × 7.1 mm。平積みの中心高は下から i 枚目（0 始まり）で `3.625 + 7.25*i` mm です。直立させるには `xyzw` を [0.70710678,0,0,0.70710678]、中心高を 37.575 mm にします。
- 重力 `gravity` は 0～20 m/s²（既定 9.81）、磁力倍率 `strength` は 0～2（既定 1）、各段階の `seconds` は 0 秒超、10 秒以下（既定 2）です。
- `removeIndex` を指定すると最初の段階の後で該当のタイルを外し、同じ時間だけ再計算します。`initial`、`final`、`afterRemoval` を元の `index` で比較します。倒壊後も休止するので、休止枚数 `sleeping` に加えて高さ・姿勢・支えを確認します。

組み込み時は [simulation.js](../scripts/simulation.js) と [城の例](../scripts/castle.js) を参照してください。内部単位は 75 mm、時間刻みは 1/720 秒です。質量、摩擦、磁石の配置は推定値です。磁石の反転や反発は再現していないため、実物の耐荷重や安全性は実験で確認してください。
