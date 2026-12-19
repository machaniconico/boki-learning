"use client";

import { useId } from "react";
import type { DiagramType } from "../../lib/lessons-grade2";

export function BokiDiagram({ type }: { type: DiagramType }) {
  // 同一ページに同じ図が複数あっても <marker> の id が衝突しないよう useId で一意化する。
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const navyId = `arrow-navy-${uid}`;
  const forestId = `arrow-forest-${uid}`;
  switch (type) {
    case "cost-flow":
      return (
        <figure className="diagram-frame">
          <svg
            viewBox="0 0 680 230"
            role="img"
            aria-label="工業簿記の勘定連絡図：材料・賃金・経費から直接費は仕掛品へ、間接費は製造間接費を経由して仕掛品、製品、売上原価へ流れる図"
          >
            <defs>
              <marker id={navyId} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#102a43" />
              </marker>
              <marker id={forestId} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#24563f" />
              </marker>
            </defs>
            {/* 費目別 */}
            <rect x="16" y="20" width="110" height="46" rx="8" fill="#fffdf7" stroke="#102a43" strokeWidth="1.6" />
            <text x="71" y="48" textAnchor="middle" fontSize="14" fontWeight="700" fill="#102a43">材料</text>

            <rect x="16" y="92" width="110" height="46" rx="8" fill="#fffdf7" stroke="#102a43" strokeWidth="1.6" />
            <text x="71" y="120" textAnchor="middle" fontSize="14" fontWeight="700" fill="#102a43">賃金・給料</text>

            <rect x="16" y="164" width="110" height="46" rx="8" fill="#fffdf7" stroke="#102a43" strokeWidth="1.6" />
            <text x="71" y="192" textAnchor="middle" fontSize="14" fontWeight="700" fill="#102a43">経費</text>

            {/* 製造間接費 */}
            <rect x="195" y="148" width="130" height="58" rx="8" fill="#eef5f1" stroke="#24563f" strokeWidth="1.8" />
            <text x="260" y="174" textAnchor="middle" fontSize="14" fontWeight="700" fill="#24563f">製造間接費</text>
            <text x="260" y="194" textAnchor="middle" fontSize="11" fill="#5f6f78">間接費を集計</text>

            {/* 仕掛品 */}
            <rect x="290" y="34" width="120" height="62" rx="8" fill="#f7f2e8" stroke="#102a43" strokeWidth="2" />
            <text x="350" y="62" textAnchor="middle" fontSize="15" fontWeight="700" fill="#102a43">仕掛品</text>
            <text x="350" y="82" textAnchor="middle" fontSize="11" fill="#5f6f78">製造中の原価</text>

            {/* 製品 */}
            <rect x="448" y="34" width="96" height="62" rx="8" fill="#fffdf7" stroke="#102a43" strokeWidth="1.8" />
            <text x="496" y="62" textAnchor="middle" fontSize="15" fontWeight="700" fill="#102a43">製品</text>
            <text x="496" y="82" textAnchor="middle" fontSize="11" fill="#5f6f78">完成品倉庫</text>

            {/* 売上原価 */}
            <rect x="576" y="34" width="92" height="62" rx="8" fill="#fdf1ed" stroke="#c94c35" strokeWidth="1.8" />
            <text x="622" y="62" textAnchor="middle" fontSize="14" fontWeight="700" fill="#c94c35">売上原価</text>
            <text x="622" y="82" textAnchor="middle" fontSize="11" fill="#5f6f78">販売済</text>

            {/* 直接費矢印 */}
            <path d="M 126 43 L 286 55" stroke="#102a43" strokeWidth="1.6" fill="none" markerEnd={`url(#${navyId})`} />
            <path d="M 126 112 L 286 72" stroke="#102a43" strokeWidth="1.6" fill="none" markerEnd={`url(#${navyId})`} />
            <text x="206" y="42" textAnchor="middle" fontSize="11" fontWeight="700" fill="#102a43">直接費（直行）</text>

            {/* 間接費矢印 */}
            <path d="M 126 52 L 194 162" stroke="#24563f" strokeWidth="1.3" strokeDasharray="4 3" fill="none" markerEnd={`url(#${forestId})`} />
            <path d="M 126 122 L 194 174" stroke="#24563f" strokeWidth="1.3" strokeDasharray="4 3" fill="none" markerEnd={`url(#${forestId})`} />
            <path d="M 126 187 L 194 184" stroke="#24563f" strokeWidth="1.3" strokeDasharray="4 3" fill="none" markerEnd={`url(#${forestId})`} />

            {/* 配賦矢印 */}
            <path d="M 325 162 Q 360 140 355 100" stroke="#24563f" strokeWidth="1.8" fill="none" markerEnd={`url(#${forestId})`} />
            <text x="394" y="136" fontSize="11" fontWeight="700" fill="#24563f">予定配賦</text>

            {/* 完成・販売矢印 */}
            <path d="M 410 65 L 444 65" stroke="#102a43" strokeWidth="1.8" fill="none" markerEnd={`url(#${navyId})`} />
            <text x="427" y="55" textAnchor="middle" fontSize="10" fill="#5f6f78">完成</text>
            <path d="M 544 65 L 572 65" stroke="#102a43" strokeWidth="1.8" fill="none" markerEnd={`url(#${navyId})`} />
            <text x="558" y="55" textAnchor="middle" fontSize="10" fill="#5f6f78">販売</text>
          </svg>
          <figcaption>図1：工業簿記の勘定連絡図（実線＝直接費・完成流れ／破線＝間接費の集計と配賦）</figcaption>
        </figure>
      );

    case "t-account":
      return (
        <figure className="diagram-frame">
          <svg
            viewBox="0 0 640 210"
            role="img"
            aria-label="製造間接費のT勘定：借方に実際発生額255,000円、貸方に予定配賦額240,000円と配賦差異15,000円（不利差異）を示す図"
          >
            <text x="320" y="26" textAnchor="middle" fontSize="15" fontWeight="700" fill="#102a43">製造間接費（T勘定）</text>
            <line x1="60" y1="38" x2="580" y2="38" stroke="#102a43" strokeWidth="2.2" />
            <line x1="320" y1="38" x2="320" y2="188" stroke="#102a43" strokeWidth="2.2" />

            <text x="76" y="64" fontSize="12" fill="#5f6f78">借方（実際発生額）</text>
            <text x="76" y="92" fontSize="13" fill="#172d3d">間接材料費・労務費・経費</text>
            <text x="304" y="92" textAnchor="end" fontSize="14" fontWeight="700" fill="#102a43">255,000</text>
            <line x1="76" y1="158" x2="306" y2="158" stroke="#d8cfbe" strokeWidth="1.5" />
            <text x="304" y="180" textAnchor="end" fontSize="14" fontWeight="700" fill="#102a43">255,000</text>

            <text x="336" y="64" fontSize="12" fill="#5f6f78">貸方（予定配賦額＋差異）</text>
            <text x="336" y="92" fontSize="13" fill="#172d3d">仕掛品（予定配賦）</text>
            <text x="564" y="92" textAnchor="end" fontSize="14" fontWeight="700" fill="#24563f">240,000</text>

            <rect x="332" y="108" width="240" height="36" rx="6" fill="#fdf1ed" stroke="#c94c35" strokeWidth="1.4" />
            <text x="342" y="131" fontSize="13" fontWeight="700" fill="#c94c35">配賦差異（不利差異）</text>
            <text x="564" y="131" textAnchor="end" fontSize="14" fontWeight="700" fill="#c94c35">15,000</text>

            <line x1="336" y1="158" x2="566" y2="158" stroke="#d8cfbe" strokeWidth="1.5" />
            <text x="564" y="180" textAnchor="end" fontSize="14" fontWeight="700" fill="#102a43">255,000</text>
          </svg>
          <figcaption>図2：製造間接費のT勘定（予定配賦額 ＜ 実際発生額 のとき、差額は不利差異＝借方差異）</figcaption>
        </figure>
      );

    case "process-box":
      return (
        <figure className="diagram-frame">
          <svg
            viewBox="0 0 640 220"
            role="img"
            aria-label="総合原価計算のボックス図：左側に月初仕掛品と当月投入、右側に完成品と月末仕掛品を配置した図"
          >
            <text x="320" y="24" textAnchor="middle" fontSize="15" fontWeight="700" fill="#102a43">総合原価計算 ボックス図（加工費：換算量）</text>
            <rect x="90" y="42" width="460" height="150" rx="6" fill="#fffdf7" stroke="#102a43" strokeWidth="2" />
            <line x1="320" y1="42" x2="320" y2="192" stroke="#102a43" strokeWidth="2" />
            {/* 左分割（月初・当月） */}
            <line x1="90" y1="92" x2="320" y2="92" stroke="#102a43" strokeWidth="1.4" />
            {/* 右分割（完成・月末） */}
            <line x1="320" y1="142" x2="550" y2="142" stroke="#102a43" strokeWidth="1.4" />

            <rect x="91" y="43" width="228" height="48" fill="#f7f2e8" />
            <text x="205" y="64" textAnchor="middle" fontSize="13" fontWeight="700" fill="#102a43">月初仕掛品</text>
            <text x="205" y="82" textAnchor="middle" fontSize="11" fill="#5f6f78">100個 × 50% ＝ 50個</text>

            <text x="205" y="132" textAnchor="middle" fontSize="13" fontWeight="700" fill="#102a43">当月投入（差額）</text>
            <text x="205" y="154" textAnchor="middle" fontSize="12" fill="#24563f" fontWeight="700">500 + 80 − 50 ＝ 530個</text>

            <text x="435" y="84" textAnchor="middle" fontSize="14" fontWeight="700" fill="#102a43">当月完成品</text>
            <text x="435" y="106" textAnchor="middle" fontSize="12" fill="#5f6f78">500個（100%）</text>

            <rect x="321" y="143" width="228" height="48" fill="#eef5f1" />
            <text x="435" y="164" textAnchor="middle" fontSize="13" fontWeight="700" fill="#24563f">月末仕掛品</text>
            <text x="435" y="182" textAnchor="middle" fontSize="11" fill="#5f6f78">200個 × 40% ＝ 80個</text>
          </svg>
          <figcaption>図3：加工費ボックス図（先入先出法では「当月投入原価 ÷ 当月投入換算量 × 月末換算量」で月末原価を算出）</figcaption>
        </figure>
      );

    case "schlatter":
      return (
        <figure className="diagram-frame">
          <svg
            viewBox="0 0 640 240"
            role="img"
            aria-label="シュラッター図：固定費予算と変動費率の予算線から、予算差異・能率差異・操業度差異を読み取る図"
          >
            <text x="320" y="22" textAnchor="middle" fontSize="14" fontWeight="700" fill="#102a43">製造間接費の差異分析（シュラッター図）</text>
            {/* 軸 */}
            <line x1="70" y1="196" x2="580" y2="196" stroke="#102a43" strokeWidth="1.8" />
            <line x1="70" y1="36" x2="70" y2="196" stroke="#102a43" strokeWidth="1.8" />

            {/* 固定費・変動費の基準線 */}
            <line x1="70" y1="138" x2="530" y2="138" stroke="#5f6f78" strokeDasharray="4 3" />
            <text x="64" y="142" textAnchor="end" fontSize="11" fill="#5f6f78">固定費</text>

            {/* 公式法変動予算線 */}
            <line x1="70" y1="138" x2="530" y2="66" stroke="#24563f" strokeWidth="2.2" />
            <text x="538" y="68" fontSize="11" fontWeight="700" fill="#24563f">予算許容額</text>

            {/* 標準配賦率線 */}
            <line x1="70" y1="196" x2="530" y2="66" stroke="#102a43" strokeWidth="2" />
            <text x="538" y="88" fontSize="11" fontWeight="700" fill="#102a43">標準配賦線</text>

            {/* 操業度目盛り（標準・実際・基準） */}
            <line x1="330" y1="62" x2="330" y2="196" stroke="#c94c35" strokeDasharray="3 3" />
            <line x1="410" y1="54" x2="410" y2="196" stroke="#102a43" strokeDasharray="3 3" />
            <line x1="530" y1="66" x2="530" y2="196" stroke="#5f6f78" strokeDasharray="3 3" />

            <text x="330" y="214" textAnchor="middle" fontSize="11" fill="#102a43">標準操業度</text>
            <text x="410" y="214" textAnchor="middle" fontSize="11" fontWeight="700" fill="#c94c35">実際操業度</text>
            <text x="530" y="214" textAnchor="middle" fontSize="11" fill="#5f6f78">基準操業度</text>

            {/* 実際発生点 */}
            <circle cx="410" cy="54" r="4.5" fill="#c94c35" />
            <text x="418" y="50" fontSize="11" fontWeight="700" fill="#c94c35">実際発生額</text>

            {/* 差異ラベル */}
            <text x="448" y="74" fontSize="11" fontWeight="700" fill="#c94c35">← 予算差異</text>
            <text x="430" y="124" fontSize="11" fontWeight="700" fill="#102a43">操業度差異</text>
            <text x="348" y="164" fontSize="11" fontWeight="700" fill="#24563f">能率差異</text>
          </svg>
          <figcaption>図4：シュラッター図（実際操業度での「予算許容額 − 実際発生額」が予算差異）</figcaption>
        </figure>
      );

    case "cvp-chart":
      return (
        <figure className="diagram-frame">
          <svg
            viewBox="0 0 640 230"
            role="img"
            aria-label="CVP分析グラフ：売上高線と総原価線（固定費＋変動費）が交差する損益分岐点を示す図"
          >
            <text x="320" y="22" textAnchor="middle" fontSize="14" fontWeight="700" fill="#102a43">CVP分析（損益分岐点グラフ）</text>
            {/* 軸 */}
            <line x1="80" y1="192" x2="570" y2="192" stroke="#102a43" strokeWidth="1.8" />
            <line x1="80" y1="36" x2="80" y2="192" stroke="#102a43" strokeWidth="1.8" />
            <text x="568" y="210" textAnchor="end" fontSize="11" fill="#5f6f78">販売数量 / 売上高</text>
            <text x="72" y="44" textAnchor="end" fontSize="11" fill="#5f6f78">金額</text>

            {/* 固定費線 */}
            <line x1="80" y1="142" x2="540" y2="142" stroke="#5f6f78" strokeDasharray="4 3" />
            <text x="130" y="172" fontSize="11" fill="#5f6f78">固定費</text>

            {/* 売上高線 */}
            <line x1="80" y1="192" x2="530" y2="42" stroke="#102a43" strokeWidth="2.2" />
            <text x="536" y="46" fontSize="11" fontWeight="700" fill="#102a43">売上高線</text>

            {/* 総原価線 */}
            <line x1="80" y1="142" x2="530" y2="76" stroke="#c94c35" strokeWidth="2.2" />
            <text x="536" y="80" fontSize="11" fontWeight="700" fill="#c94c35">総原価線</text>

            {/* 交点（損益分岐点） */}
            <line x1="348" y1="103" x2="348" y2="192" stroke="#24563f" strokeDasharray="4 3" strokeWidth="1.6" />
            <circle cx="348" cy="103" r="5" fill="#24563f" />
            <text x="348" y="210" textAnchor="middle" fontSize="11" fontWeight="700" fill="#24563f">損益分岐点（BEP）</text>
            <text x="458" y="84" fontSize="12" fontWeight="700" fill="#24563f">利益ゾーン</text>
            <text x="200" y="136" fontSize="12" fontWeight="700" fill="#c94c35">損失ゾーン</text>
          </svg>
          <figcaption>図5：CVP分析グラフ（損益分岐点売上高 ＝ 固定費 ÷ 貢献利益率）</figcaption>
        </figure>
      );
  }
}
