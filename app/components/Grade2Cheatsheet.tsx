"use client";

export function Grade2Cheatsheet() {
  return (
    <section
      className="content-section cheatsheet-section"
      id="grade2-cheatsheet"
      aria-labelledby="cheatsheet-title"
    >
      <div className="section-heading">
        <div>
          <p className="eyebrow">EXAM DAY CHEATSHEET</p>
          <h2 id="cheatsheet-title">試験直前 総まとめチートシート</h2>
        </div>
        <button
          type="button"
          className="secondary-button no-print"
          onClick={() => window.print()}
        >
          印刷 / PDF保存する
        </button>
      </div>

      <div className="cheatsheet-grid">
        <article className="cheatsheet-card">
          <span className="subject-tag commercial">商業簿記</span>
          <h3>有価証券の4区分と期末評価</h3>
          <table className="cheat-table">
            <thead>
              <tr>
                <th>区分</th>
                <th>期末評価</th>
                <th>評価差額の処理</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>売買目的</td>
                <td>時価</td>
                <td>P/L（有価証券評価益／損）</td>
              </tr>
              <tr>
                <td>満期保有目的</td>
                <td>償却原価法</td>
                <td>P/L（有価証券利息）※時価評価しない</td>
              </tr>
              <tr>
                <td>子会社・関連会社</td>
                <td>取得原価</td>
                <td>原則評価替えなし</td>
              </tr>
              <tr>
                <td>その他有価証券</td>
                <td>時価</td>
                <td>B/S純資産（その他有価証券評価差額金）</td>
              </tr>
            </tbody>
          </table>
        </article>

        <article className="cheatsheet-card">
          <span className="subject-tag commercial">商業簿記</span>
          <h3>連結会計・純資産の鉄則</h3>
          <ul className="cheat-list">
            <li>
              <strong>のれん</strong> ＝ 取得原価 − (S社支配獲得日純資産 × 親会社持分比率)
            </li>
            <li>
              <strong>非支配株主持分</strong> ＝ S社純資産 × 非支配株主持分比率
            </li>
            <li>
              <strong>未実現利益（期末在庫）</strong> ＝ 期末内部在庫 × 売手の利益率（売上原価／繰越商品）
            </li>
            <li>
              <strong>利益準備金積立</strong> ＝ min(配当金×1/10, 資本金×1/4 − 既存準備金合計)
            </li>
            <li>
              <strong>繰延税金資産</strong> ＝ 将来減算一時差異 × 実効税率（相手：法人税等調整額）
            </li>
          </ul>
        </article>

        <article className="cheatsheet-card">
          <span className="subject-tag industrial">工業簿記</span>
          <h3>原価差異分析 公式まとめ（標準 − 実際）</h3>
          <ul className="cheat-list">
            <li>
              <strong>符号の鉄則</strong>：プラス＝有利差異（貸方）／マイナス＝不利差異（借方）
            </li>
            <li>
              <strong>材料価格差異</strong> ＝ (標準単価 − 実際単価) × 実際消費量
            </li>
            <li>
              <strong>材料数量差異</strong> ＝ 標準単価 × (標準消費量 − 実際消費量)
            </li>
            <li>
              <strong>賃率差異</strong> ＝ (標準賃率 − 実際賃率) × 実際直接作業時間
            </li>
            <li>
              <strong>作業時間差異</strong> ＝ 標準賃率 × (標準時間 − 実際時間)
            </li>
            <li>
              <strong>操業度差異</strong> ＝ 固定費率 × (実際操業度 − 基準操業度)
            </li>
          </ul>
        </article>

        <article className="cheatsheet-card">
          <span className="subject-tag industrial">工業簿記</span>
          <h3>総合原価計算・CVP分析の必須式</h3>
          <ul className="cheat-list">
            <li>
              <strong>当月投入換算量</strong> ＝ 完成数量 ＋ 月末換算量 − 月初換算量
            </li>
            <li>
              <strong>貢献利益率</strong> ＝ (売上高 − 変動費) ÷ 売上高 ＝ 1 − 変動費率
            </li>
            <li>
              <strong>損益分岐点売上高</strong> ＝ 固定費 ÷ 貢献利益率
            </li>
            <li>
              <strong>目標利益売上高</strong> ＝ (固定費 ＋ 目標営業利益) ÷ 貢献利益率
            </li>
            <li>
              <strong>安全余裕率</strong> ＝ (実際売上高 − 損益分岐点売上高) ÷ 実際売上高
            </li>
          </ul>
        </article>
      </div>
    </section>
  );
}
