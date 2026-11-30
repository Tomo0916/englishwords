# englishwords（英単語1400）— Claude 向けメモ

- 利用者（先生）は GUI 派。手順は画面操作で、細かく書く。返答は日本語
- 変更は `claude/…` ブランチに push してプルリクエストを作る。main に直接 push しない
- **PR は Claude がマージしてよい**（2026-11-30 先生の許可）。build と lint を通してから `gh api -X PUT repos/Tomo0916/englishwords/pulls/<n>/merge -f merge_method=merge`。結果だけ報告する
- PR を作る前に、前の PR が Merge 済みか確認する（Merge 後に同じブランチへ足しても main に入らない → 新しい PR）
- **ユーザーに見える改善をしたら、同じ PR で `src/changelog.ts` の先頭にお知らせを足す**（生徒向けのやさしい言葉で。講師だけの機能は `audience: 'teacher'`）
- 教材データ（data/、words の CSV）は著作物なので GitHub に置かない。secret key・Google の鍵を扱わない
- Supabase の SQL を変えたら `supabase/*.sql` に入れ、ローカルの Postgres で試してから、先生に SQL Editor での実行手順を伝える

- 学習アプリ化（2026-11-30）：ホームに英語／数学／社会のタブ。社会（日本地理）は `src/social/geo.ts`（地図は @svg-maps/japan、CC BY 4.0 なのでクレジットを消さない）。数学の証明問題は `src/math/proof/`（Tomo0916/proof の js から移したもの。`gen.ts` は intro.js の問題づくり部分）。元のアプリを直したら、こちらも合わせる
- バトル・アバター・表彰・対戦ルーム・学習の記録・宿題・確認テストの SQL は `supabase/battle.sql`（変えたら先生に再実行を頼む）
- 教科の中身：英語（Supabase の words）、数学（`src/math/`：calc.ts 計算・more.ts 4択・proof/ 証明）、社会（`src/social/geo.ts` 日本地理、`src/subjects/social.ts` 世界地理・歴史）、理科（`src/subjects/science.ts`）、国語（`src/subjects/japanese.ts`）。一問一答は `registerUnits` で足すだけで、練習・確認テスト・バトル・宿題・今日の1問に出る
- フォルダ名に `data` を使わない（.gitignore で GitHub に上がらず、公開のビルドが失敗する）。大きな変更のあとは、新しく clone して npm ci → npm run build で確かめる
