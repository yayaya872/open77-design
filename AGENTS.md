# Open77 Design 共同開発ガイド

このリポジトリは、Open77ロールプレイサーバーの構想を共有する静的サイトです。サーバー仕様を追加・変更する場合は、まず `content/` のJSONとMarkdownを編集してください。表示ロジックに構想データを直接書かないでください。

## 構想データの編集手順

1. 対象カテゴリの `content/specs/<id>.md` を開き、「構想」「未確定」を分けて更新します。
2. `content/specs.json` の同じIDの概要・カテゴリ・ステータスを更新します。
3. 相関図に表示するシステムは `content/systems.json` に追加します。`categoryId` は `content/categories.json` のID、`specId` は仕様書IDを使います。
4. システム間の関係は `content/relations.json` に追加します。両端のIDが `systems.json` にあることを確認します。
5. 新しいカテゴリを設ける場合は、`categories.json`、`specs.json`、`systems.json`、仕様書の順に追加し、相関関係も必要に応じて定義します。
6. ロードマップは `content/roadmap.json`、フローチャートは `content/flows/*.mmd` を編集します。

## ステータス

JSONの `status` は次のいずれかです。

- `concept` — 構想段階。まだ仕様として合意されていない
- `specified` — 仕様確定。合意済みの仕様
- `developing` — 開発中
- `implemented` — 実装済み

根拠のない推測で仕様を確定しないでください。決まっていない内容はMarkdownの「未確定」に残し、ステータスは `concept` にします。サイト機能やツール構成が実装済みでも、ゲームサーバー側の仕様ステータスとは混同しないでください。

## データ形式

- JSONはUTF-8で保存し、既存のキー名とID参照を維持します。
- IDは英小文字とハイフンを基本にし、一度公開したIDは安易に変更しません。
- 仕様書はMarkdownです。見出しは短くし、「未確定」を明記します。
- Mermaidは `content/flows/` 配下の `.mmd` として管理します。
- UI文言・スタイル・コンポーネントは `src/` に置き、構想の事実を重複して持たせません。

## 確認

変更後は `npm run build` を実行し、型チェックと静的サイトのビルドが通ることを確認します。GitHub Pagesへの公開は `main` ブランチへのPushで自動実行されます。Pushは依頼者の明示的な依頼なしに行いません。
