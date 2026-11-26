# Open77 Server Design

Open77ロールプレイサーバーの構想を、日本語で可視化・共有する静的サイトです。FiveMのロールプレイとRustの自由度・緊張感を組み合わせる構想を、システム相関図、フロー、ロードマップ、仕様書として閲覧できます。

サーバー仕様の確定前の内容は「構想段階」として表示し、未決事項を仕様書に残します。サイトのUIと構想データを分離し、データの編集を中心に更新できる構成です。

## 必要な環境

- Node.js 22.12以上（またはVite 8がサポートするバージョン）
- npm

## ローカルで起動

```bash
npm ci
npm run dev
```

Viteが表示するローカルURLをブラウザーで開きます。公開前の表示確認には `npm run build` と `npm run preview` を使えます。

## 構想データの編集

まず [AGENTS.md](AGENTS.md) の共同開発ガイドを確認してください。カテゴリやシステムのデータは `content/` に集約しています。

- `content/categories.json` — カテゴリ名、色、概要
- `content/systems.json` — 相関図のノードとステータス
- `content/relations.json` — 相関図のノード間の関係
- `content/specs.json` と `content/specs/*.md` — 仕様書の一覧・本文
- `content/flows/*.mmd` — Mermaidフローチャート
- `content/roadmap.json` — 開発ロードマップ

未確定の内容を推測で仕様確定にせず、ステータスを `concept`（構想段階）にします。ステータスの値は `concept`、`specified`、`developing`、`implemented` です。項目を追加する場合は各JSONのID参照を揃え、仕様書の「構想」と「未確定」を分けて記述します。

## 公開方法

GitHub Pagesの公開先は `https://<GitHubユーザー名>.github.io/open77-design/` です。Viteの `base` は `/open77-design/` に設定済みです。

1. リポジトリの Settings → Pages で、Build and deployment の Source を **GitHub Actions** にします。
2. 変更を `main` ブランチへPushすると、`.github/workflows/deploy.yml` がビルドとデプロイを自動で行います。
3. Actionsの `Deploy to GitHub Pages` ワークフローが完了するとサイトが公開されます。

公開ワークフローはGitHub Pages向けの静的成果物のみをデプロイします。バックエンドは必要ありません。公開操作は `main` へのPushを伴うため、Pushは依頼者の明示的な依頼があった場合にのみ行います。

## 技術構成

React、Vite、TypeScript、React Flow（`@xyflow/react`）、Tailwind CSS、Mermaid、React Markdownを利用します。
