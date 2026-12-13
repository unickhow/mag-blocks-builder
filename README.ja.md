# Mag Blocks Builder

[English](README.md) · [繁體中文](README.zh-TW.md) · 日本語

磁石式ブロックの組み立てや支えを外した後の変化を Rapier 3D で計算します。Node.js 22 と pnpm 10 を用意してください。ブラウザーや AI アカウントがなくても実行できます。

## プロジェクトに導入する

[ZIP](mangotile-physics.zip) をダウンロードします。Codex と Gemini CLI は `.agents/skills` を共有できます。Claude Code では `dest=.claude/skills` に変更してください。更新時は既存のディレクトリを先に退避してください。

```sh
dest=.agents/skills
mkdir -p "$dest"
unzip -n "$HOME/Downloads/mangotile-physics.zip" -d "$dest"
pnpm --dir "$dest/mangotile-physics" install --frozen-lockfile --ignore-scripts
pnpm --dir "$dest/mangotile-physics" test
```

Codex では `$mangotile-physics`、Claude Code では `/mangotile-physics` を使います。Gemini CLI では信頼済みのプロジェクトで `/skills reload`、`/skills list` を実行し、次のように依頼します。

> 正方形のタイルを6枚重ねて、2秒後に一番下のタイルを外してください。残りの高さと休止状態を比較してください。

他の AI には [日本語ガイド](skills/mangotile-physics/references/ja.md) を読み込ませ、入力 JSON を作成します。スキルのディレクトリで `node scripts/run.js < scene.json` を実行し、結果を渡します。

## 開発と配布

リポジトリのルートで次のコマンドを実行します。3種類のツールへの一括インストールと JavaScript の組み込み例は [英語版](README.md) にあります。

```sh
pnpm --dir skills/mangotile-physics install --frozen-lockfile --ignore-scripts
pnpm --dir skills/mangotile-physics test
python3 package-skill.py
shasum -a 256 -c mangotile-physics.zip.sha256
```

基本の正方形は 75 × 75 × 7.1 mm です。質量、摩擦、磁石の位置は推定値で、磁石の反転や反発は未実装です。休止した構造が設計どおりか、高さと向きも確認してください。実物の耐荷重や安全性には実測が必要です。
