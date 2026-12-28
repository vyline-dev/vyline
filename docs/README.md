# Vyline ドキュメント索引

最終更新: 2026-11-23

Vyline のドキュメントはすべてこの `docs/` にあります。入口は読む人ごとに分かれています。

- 使う人: [start-here.md](tutorials/start-here.md)
- 開発者: [developers/index.md](./developers/index.md)
- AI エージェント: [../AGENTS.md](../AGENTS.md)、続けて [developers/for-ai.md](./developers/for-ai.md)

どの文書が何の正本かは [DOCS_OWNERSHIP.md](./DOCS_OWNERSHIP.md)、書き方は [DOCS_FORMAT.md](./DOCS_FORMAT.md) にあります。公開サイトは <https://vyline-dev.github.io/vyline/> で、掲載するページは `website/site-data.ts` で選びます。

## 使う

| ドキュメント | 内容 |
| --- | --- |
| [start-here.md](tutorials/start-here.md) | 導入から最初の設定まで |
| [install/windows.md](./install/windows.md) / [linux.md](./install/linux.md) / [macos.md](./install/macos.md) | OS 別の導入 |
| [install/docker.md](./install/docker.md) | Docker でサーバーを立ててブラウザで使う |
| [install/cli.md](./install/cli.md) | Bun と `vyl` で起動する（全 OS 共通） |
| [features.md](reference/features.md) / [features.en.md](reference/features.en.md) | 機能の案内と制限 |
| [feature-capabilities.md](reference/feature-capabilities.md) | 機能ごとの実装・検証状況 |
| [how-to/update.md](./how-to/update.md) | アップデート |
| [how-to/themes.md](./how-to/themes.md) | テーマの作り方 |
| [explanation/animation-modes.md](./explanation/animation-modes.md) | アニメーションモード |
| [explanation/safe-sending.md](./explanation/safe-sending.md) | 送信結果が不明・拒否・制限のときの扱い |
| [reference/vyline-backup-restore.md](./reference/vyline-backup-restore.md) | VylineBackup の保存と復元 |
| [how-to/ios-backup-restore.md](./how-to/ios-backup-restore.md) | iOS の暗号化バックアップから履歴を取り込む |
| [how-to/desktop-history-restore.md](./how-to/desktop-history-restore.md) | Windows LINE Desktop の履歴を取り込む |
| [explanation/error-handling.md](./explanation/error-handling.md) / [English](./explanation/error-handling.en.md) | エラー表示と復旧 |
| [explanation/privacy-and-data.md](./explanation/privacy-and-data.md) / [English](./explanation/privacy-and-data.en.md) | データ保存、AI、サポートログの注意 |
| [how-to/custom-client.md](./how-to/custom-client.md) | カスタムクライアントの作り方 |
| [setup-account-handoff-debug.md](reference/setup-account-handoff-debug.md) | Setup、設定の引継ぎ、診断ログ |
| [subdevices.md](how-to/subdevices.md) | サブデバイス接続 |
| [openchat-square.md](reference/openchat-square.md) / [English](reference/openchat-square.en.md) | OpenChat / Square（Beta） |
| [ai-agent-beta.md](reference/ai-agent-beta.md) | Agent I（Beta） |
| [i18n.md](how-to/i18n.md) / [English](how-to/i18n.en.md) | UI の多言語対応 |
| [changes/releases.md](./changes/releases.md) / [English](./changes/releases.en.md) | リリース履歴と基準版 |
| [maintainers.md](explanation/maintainers.md) / [English](explanation/maintainers.en.md) | メンテナーと支援 |

## 運用する

| ドキュメント | 内容 |
| --- | --- |
| [selfhosting.md](how-to/selfhosting.md) | セルフホストとデータ永続化 |
| [deployment/docker.md](./deployment/docker.md) | Docker Compose の環境変数と更新 |
| [deployment/container-builds.md](./deployment/container-builds.md) | コンテナイメージの CI |
| [distribution.md](how-to/distribution.md) | 配布、アップデーター、リリース手順 |
| [versioning.md](reference/versioning.md) | プロダクトと workspace のバージョン |
| [explanation/security/threat-model.md](./explanation/security/threat-model.md) | 信頼境界と攻撃面 |
| [explanation/security/forward-secrecy.md](./explanation/security/forward-secrecy.md) | E2EE に前方秘匿性がないことと緩和策 |
| [explanation/security/findings-2026-08-31.md](./explanation/security/findings-2026-08-31.md) | 2026-08-31 のセキュリティ監査結果 |
| [explanation/security/e2ee-protocol-hardening.md](./explanation/security/e2ee-protocol-hardening.md) | E2EE プロトコル層ハードニング（M4・M5・M6・M7・L1・L2・L3） |
| [explanation/security/e2ee-closeout.md](./explanation/security/e2ee-closeout.md) | E2EE closeout 一覧（実装せず文書化で締める項目の結論） |
| [explanation/security/chatstore-encryption-design.md](./explanation/security/chatstore-encryption-design.md) | chatStore 暗号化の設計（SQLCipher 化の実現可能性と選択肢） |
| [explanation/security/self-key-rotation-design.md](./explanation/security/self-key-rotation-design.md) | 自己鍵ローテーションの設計（H3 緩和策のフォローアップ設計） |

## API

| ドキュメント | 内容 |
| --- | --- |
| [reference/api/openapi.md](./reference/api/openapi.md) | OpenAPI / Swagger |
| [reference/api/public-api.md](./reference/api/public-api.md) | アカウント固定の API トークンと HTTPS 運用 |
| [reference/api/mcp.md](./reference/api/mcp.md) | 読み取り専用の MCP Server |
| [reference/api/media-batch.md](./reference/api/media-batch.md) | 複数メディアの一括送信 |
| [api-rpc-mapping.md](reference/api-rpc-mapping.md) | BFF API と LINE RPC の対応 |
| [theme-api.md](reference/theme-api.md) | VyTheme API |

## 開発する

| ドキュメント | 内容 |
| --- | --- |
| [developers/index.md](./developers/index.md) | 開発者向けの読む順序 |
| [onboarding.md](tutorials/onboarding.md) | 初日のチェックリスト |
| [architecture.md](explanation/architecture.md) | 層構造とデータフロー |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | 機能追加の流れ（辞書 → Desktop → domain → BFF） |
| [development.md](how-to/development.md) | 開発コマンドと環境変数 |
| [development-worktrees.md](how-to/development-worktrees.md) | 1 task = 1 branch = 1 git worktree |
| [performance.md](explanation/performance.md) | 起動時間・CPU・メモリの計測 |
| [login-flow.md](reference/login-flow.md) | QR / Email E2EE ログイン |
| [developers/multi-account.md](./developers/multi-account.md) | 複数アカウントのデータ分離 |
| [developers/vyl-cli.md](./developers/vyl-cli.md) | `vyl` CLI |
| [developers/backend-cli.md](./developers/backend-cli.md) | GUI なしでアカウント・履歴・既読を操作する `bun run cli` |
| [reference/protocol/dictionary.md](./reference/protocol/dictionary.md) | RPC 辞書と Desktop 検証表 |
| [tools/vyline-search.md](./tools/vyline-search.md) | Desktop 解析ツール（[免責](./tools/DISCLAIMER.md)、[unpack](./tools/unpack.md)、[find-native](./tools/find-native-symbol.md)、[delta](./tools/desktop-delta.md)） |
| [templates/](../docs-internal/templates/) | 新規ドキュメントの雛形 |
| [../CHANGELOG.md](../CHANGELOG.md) | 変更履歴 |

パッケージごとの説明は各パッケージの README にあります: [protocol](../packages/protocol/README.md)、[themes](../packages/themes/README.md)、[cli](../packages/cli/README.md)、[Cloudflare 構成](../cloudflare/README.md)。

## 記録（現在の仕様の正本ではない）

ここにある文書は、その時点での調査・計画・作業の記録です。現在の挙動の根拠にするときは、コードで確かめ直してください。

| 場所 | 内容 |
| --- | --- |
| [analysis/](../docs-internal/analysis/README.md) | 機能別の解析メモ |
| [explanation/design/](./explanation/design/) | 設計メモと監査 |
| [../docs-internal/tasks/STATUS.md](../docs-internal/tasks/STATUS.md) / [PHASES.md](../docs-internal/tasks/PHASES.md) | 進捗ボードとフェーズの受け入れ条件 |
| [tasks/](../docs-internal/tasks/) | 個別の計画と残作業 |
| [sessions/](../docs-internal/sessions/) | 作業セッションの記録 |
| [reports/](../docs-internal/reports/README.md) | `bun run vyline:delta` の出力先 |
| [../docs-internal/history/v0.5.0.md](../docs-internal/history/v0.5.0.md) | v0.5.0-beta からの移行メモ |
