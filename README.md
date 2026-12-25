# Cytoscape Network Visualization

インタラクティブなネットワーク可視化ツールです。GEXF/GraphML/CSV のインポート、計算指標によるスタイリング、凡例付きのネットワーク表現をブラウザで作成できます。

## 主な機能

- **複数フォーマット対応**: GEXF、GraphML、CSV/TSV（エッジリスト）をインポート可能
- **CSV列マッピング**: 始点・終点・重みの列を指定。日本語ヘッダや Excel からの貼り付けに対応。重複エッジは重みを合計して集約できる
- **有向 / 無向**: 無向グラフでは矢印を消し、共起ネットワークとして読める
- **計算指標**: 次数・重み付き次数・コミュニティ（Louvain）を自動計算し、サイズや色に割り当て
- **視覚符号化**: カテゴリ/連続の尺度切替、複数パレット（色覚安全を含む）、サイズ範囲、ラベル表示（すべて / 上位N / 選択時 / なし）
- **読める図**: 凡例（右上 / 右下 / なし）、ホバー属性、近傍ハイライト、タイトル・出典（URL を入れると出典がリンクになる）
- **サンプルデータセット**: 社会的ネットワーク、科学的ネットワーク、共起CSV
- **レイアウト**: Circle, Grid, Concentric, Breadthfirst, Cose, Random
- **書き出し**: PNG（タイトル・凡例・出典込み）と SVG
- **プロジェクトの保存とシェア**: 保存したプロジェクトを公開ページ（`share.html?id=<UUID>`）として共有。iframe での埋め込みにも対応

## 使い方

画面は左がグラフ、右が設定サイドバーです。サイドバーには「データ」「マッピング」「スタイル」「注釈」「書き出し」の5つのタブがあります。入力した内容はその場でグラフに反映されます。

ヘッダーには「サンプルデータ」「プロジェクトの読込」「プロジェクトの保存」「シェア」があります。

### データの読み込み（「データ」タブ）

- **ファイル**: GEXF（.gexf）、GraphML（.graphml）、CSV / TSV をドロップ領域に置くか、クリックして選びます
- **表の貼り付け**: Excel などからコピーしたエッジリスト（始点・終点・重み）を「表を貼り付け」欄に貼り、「列を指定して読み込む」を押します
- CSV と貼り付けでは、始点・終点・重みの列を確認する画面が開きます（`source`/`from`/`始点` と `target`/`to`/`終点` は自動で推定）。必要なら「重複エッジを集約」と「有向グラフ」を選びます
- 読み込んだデータの名前、ノード数、エッジ数、向きは「読込済みデータ」に出ます

読み込み後は、ノードサイズが次数、色がコミュニティ、エッジの太さが重みになります。

### サンプルデータセットの使用

ヘッダーの「サンプルデータ」から選びます。初回はリポジトリに同梱の Les Misérables が開きます。同梱しているデータセットは次のとおりです。

#### 社会的ネットワーク

- **Les Misérables** (63KB)
  - ヴィクトル・ユゴーの小説「レ・ミゼラブル」のキャラクター共演ネットワーク
  - 77ノード、254エッジ
  - 出典: [Gephi](https://gephi.org/datasets/)
  - 形式: GEXF

- **Game of Thrones** (36KB)
  - ゲーム・オブ・スローンズのキャラクター関係ネットワーク
  - 107ノード、353エッジ
  - 出典: [Melanie Walsh's GitHub](https://github.com/melaniewalsh/sample-social-network-datasets)
  - 形式: GraphML

- **Marvel Universe** (1.1MB)
  - マーベル・ユニバースのキャラクター共演ネットワーク
  - 6,439ノード、171,417エッジ
  - 出典: [Melanie Walsh's GitHub](https://github.com/melaniewalsh/sample-social-network-datasets)
  - 形式: GraphML

- **Quakers (17th Century)** (35KB)
  - 17世紀のクエーカー教徒の社会的ネットワーク
  - 174ノード、817エッジ
  - 出典: [Melanie Walsh's GitHub](https://github.com/melaniewalsh/sample-social-network-datasets)
  - 形式: GraphML

#### 科学的ネットワーク

- **EuroSiS** (1.6MB)
  - ヨーロッパのウェブグラフ
  - 1,285ノード、6,594エッジ
  - 出典: [GEXF公式サイト](https://gexf.net/data/)
  - 形式: GEXF

- **Diseasome** (545KB)
  - 疾患と遺伝子の関連ネットワーク
  - 1,419ノード、2,738エッジ
  - 出典: [GEXF公式サイト](https://gexf.net/data/)
  - 形式: GEXF

- **C. Elegans** (152KB)
  - 線虫の神経ネットワーク
  - 297ノード、2,148エッジ
  - 出典: [GEXF公式サイト](https://gexf.net/data/)
  - 形式: GEXF

- **Java Dependencies** (701KB)
  - Javaパッケージの依存関係グラフ
  - 1,538ノード、8,032エッジ
  - 出典: [Gephi](https://gephi.org/datasets/)
  - 形式: GEXF

- **Power Grid** (982KB)
  - アメリカの電力網トポロジー
  - 4,941ノード、6,594エッジ
  - 出典: [Gephi](https://gephi.org/datasets/)
  - 形式: GEXF

### 列の割り当て（「マッピング」タブ）

どの属性を何に使うかを選びます。読み込み時に次数・コミュニティが計算されるので、属性のないデータでも「サイズ = 次数」「色 = コミュニティ」から始められます。

- **ノード**: 色（属性と尺度：自動 / カテゴリ / 連続）、サイズ、ラベル
- **エッジ**: 色（属性と尺度）、太さ、ラベル

### 見た目（「スタイル」タブ）

- **レイアウト**: イージング（配置のアルゴリズムはグラフの下の「レイアウト」で選びます）
- **グラフ**: 向き（有向 / 無向）、矢印、線の形、背景
- **ノード**: 色のパレット、サイズの最小・最大、ラベルの表示（すべて / 上位N件 / 選択時 / なし）
- **エッジ**: 色のパレット

### 注釈（「注釈」タブ）

- **タイトル**: グラフの左上に出ます。初期値は読み込んだデータの名前です
- **出典・出典URL**: グラフの下に「出典: 」を付けて出ます。URL を入れると出典の本文がリンクになります
- **凡例の位置**: なし / 右上 / 右下

### グラフの操作

- ノードにカーソルを合わせると属性が出ます
- ノードをクリックすると近傍を強調します
- グラフの下の「レイアウト」で配置のアルゴリズムを切り替えられます。公開ページを見る人も同じように切り替えられます
- 表示を動かしたりノードを選んだりすると、グラフの下に「リセット」が出ます。押すと全体表示に戻り、強調も解けます

### 書き出し（「書き出し」タブ）

PNG (2x) と SVG を選べます。PNG にはタイトル、凡例、出典が入ります。SVG はグラフ本体だけです。

### プロジェクトの保存とシェア

- 「プロジェクトの保存」でグラフ、設定、注釈を保存し、「プロジェクトの読込」で開き直せます（ログインが必要）
- 「シェア」は保存済みのプロジェクトを公開ページにします。未保存のときは先に保存を求められます。同じプロジェクトをもう一度シェアすると、同じ URL の内容が更新されます
- ノードとエッジの合計が 20,000 を超えるグラフはシェアできません（公開ページが1件のデータをまるごと読み込むため）

## シェアの仕組み

| 項目 | 値 |
|---|---|
| 作成画面 | `https://cytoscape.dataviz.jp/` |
| 公開ページ | `https://cytoscape.dataviz.jp/share.html?id=<UUID>` |
| 埋め込み | `https://cytoscape.dataviz.jp/share.html?id=<UUID>&embed=1`（CTA とサイトリンクを出さない） |
| 言語 | `&lang=ja` / `&lang=en`（省略時はブラウザの言語） |
| 公開用の関数 | `publish-cytoscape-share`（`dataviz-core` の `supabase/functions/`） |
| テーブル | `public.cytoscape_shares`（`supabase/migrations/20261224_create_cytoscape_shares.sql`） |

- 作成画面は共通の `DVZSharePublish.publish()` で関数を呼びます。テーブルへ直接書き込むことはありません
- 関数は保存済みプロジェクトを読み、`chart_config`（`graph`、`settings`、注釈）を1行にまとめます。行は `source_project_id` で一意です
- テーブルの RLS は SELECT だけを公開しています。公開ページは匿名で1行を読み、保存されたノード位置のまま描きます。見る人は「レイアウト」で配置を切り替えられ、「リセット」で作成者の配置に戻せます
- 公開ページは作成画面と同じ `graph-view.js` と `annotation.js` で描くので、色・サイズ・ラベル・凡例・注釈が一致します

### 保存形式

```
version 2（現在）: { version: 2, chartType: 'cytoscape',
                    chartData: { graph, settings, annotateTitle, annotateSource, annotateSourceUrl, legendPosition } }
version 1（旧）  : { version: 1, chartType: 'cytoscape', data: <graph>, settings: { ..., title, source } }
```

`graph` は Cytoscape.js の `cy.json()`（スタイルシートを除く）です。旧形式も読み込めます。`chartType` のない最も古い形式（`cy.json()` そのもの）は作成画面では開けますが、シェアするには一度保存し直してください。

### 本番への出し方

シェアは、関数とテーブルが本番にあって初めて動きます。次の順で出します。

1. `dataviz-core` の `publish-cytoscape-share` をマージする
2. 本番の Supabase に `supabase/migrations/20261224_create_cytoscape_shares.sql` を適用する
3. `publish-cytoscape-share` をデプロイする（手順は `dataviz-core` の `supabase/README.md`）
4. このリポジトリの変更をマージする（GitHub Pages に公開される）

本番への適用とデプロイは、対象・コマンド・戻し方を確認したうえでオーナーが行います。

## 技術スタック

- **Cytoscape.js**: グラフ可視化ライブラリ
- **Graphology**: グラフデータ構造と Louvain コミュニティ検出
- **Graphology-library**: GEXF/GraphMLパーサー
- **Cytoscape-SVG**: SVGエクスポート機能

## ファイル構成

```
cytoscape/
├── index.html          # 作成画面
├── style.css           # 作成画面のレイアウトと設定サイドバー
├── script.js           # 作成画面のロジック（読込、設定、保存、シェア、書き出し）
├── share.html          # 公開ページ
├── share.js
├── share.css
├── chart.css           # グラフ・凡例・注釈の見た目（作成画面と公開ページで共用）
├── graph-view.js       # 描画、凡例、操作、保存形式（作成画面と公開ページで共用）
├── annotation.js       # タイトル・出典・凡例位置
├── network-utils.js    # CSV解析・列推定・エッジ集約
├── *.test.js           # ユニットテスト
├── supabase/migrations/  # cytoscape_shares テーブル
├── data/
│   └── samples/        # サンプルデータセット
│       ├── eurosis.gexf
│       ├── diseasome.gexf
│       ├── celegans.gexf
│       ├── java.gexf
│       ├── power-grid.gexf
│       ├── les-miserables.gexf
│       ├── game-of-thrones.graphml
│       ├── marvel.graphml
│       └── quakers.graphml
├── test.gexf           # テスト用GEXFファイル
└── test.graphml        # テスト用GraphMLファイル
```

## 開発

### ローカルサーバーの起動

```bash
# Pythonの場合
python -m http.server 8001

# Node.jsの場合
npx http-server -p 8001
```

ブラウザで `http://localhost:8001/?auth_debug` を開いてください（`?auth_debug` はローカルでだけ有効で、ログインなしで画面を確認できます）。

### テスト

```bash
node --test
```

CSV解析・列推定・重複エッジ集約（`network-utils.test.js`）、注釈（`annotation.test.js`）、設定と保存形式（`graph-view.test.js`）を確かめます。

### 新しいデータセットの追加

1. GEXF/GraphMLファイルを `data/samples/` に配置
2. `script.js` の `sampleDatasets` オブジェクトに、URL と名前（タイトルの初期値になる）を追加
3. ヘッダーの「サンプルデータ」に出すには、共通のサンプルカタログに登録する

## データセットのライセンスと出典

- **EuroSiS, Diseasome, C. Elegans**: [GEXF公式サイト](https://gexf.net/data/)
- **Java Dependencies, Power Grid, Les Misérables**: [Gephi Datasets](https://gephi.org/datasets/)
- **Game of Thrones, Marvel Universe, Quakers**: [Melanie Walsh's GitHub](https://github.com/melaniewalsh/sample-social-network-datasets) (教育目的で作成)

## ブラウザ対応

- Chrome (推奨)
- Firefox
- Safari
- Edge

## 既知の制限事項

- 非常に大きなグラフ（3,000ノードまたは20,000エッジ超）ではコミュニティ検出を省略します。10,000ノード以上は描画が重くなることがあります
- SIF形式は現在サポートされていません（GEXF/GraphML/CSVに変換してください）
