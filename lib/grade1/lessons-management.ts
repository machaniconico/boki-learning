import { ledger, type Grade1Lesson } from "./types.ts";

export const GRADE1_MANAGEMENT_LESSONS: Grade1Lesson[] = [
  {
    id: "l1-mgt-01", domain: "management", subject: "industrial", topic: "g1-mgt-standard",
    order: 9, title: "標準原価計算　材料費の差異分析", frequency: "A", estimatedMinutes: 25,
    summary: "実際の生産量に必要だったはずの材料費と実際の消費額を比べ、単価と数量の影響を分けます。",
    keyPoints: [
      "製品100個に1個当たり2kgが必要なら、標準数量は200kgです。標準単価500円で標準原価は100,000円です。",
      "実際には210kgを単価480円で消費しました。まず実際数量を標準単価で評価すると105,000円です。標準より5,000円多く使いました。",
      "実際額100,800円は中間値105,000円より4,200円低く、価格面では有利です。シングル・プランでは仕掛品に標準額を入れ、不利差異を借方、有利差異を貸方に分けます。",
    ],
    formulas: [
      { label: "価格差異（消費時）", expression: "（標準単価 − 実際単価）× 実際数量" },
      { label: "数量差異", expression: "（標準数量 − 実際数量）× 標準単価" },
    ],
    pitfall: "上の式では正が有利です。価格差異を購入時に把握する場合は購入数量を使います。",
    diagram: ledger("直接材料の消費仕訳", "実際原価で記帳した材料を払い出します。",
      [["仕掛品", 100000], ["材料数量差異", 5000]], [["材料", 100800], ["材料価格差異", 4200]]),
    miniQuiz: { question: "図の差異を合計すると？", choices: ["800円有利", "800円不利", "9,200円不利"], answerIndex: 1,
      explanation: "数量の不利5,000円から価格の有利4,200円を引くと実際額の超過800円が残ります。" },
  },
  {
    id: "l1-mgt-02", domain: "management", subject: "industrial", topic: "g1-mgt-process",
    order: 10, title: "総合原価計算　検査点と仕損の負担", frequency: "A", estimatedMinutes: 30,
    summary: "平均法で数量を整理し、終点で見つかった正常仕損の原価を誰が負担するか考えます。",
    keyPoints: [
      "月初100個に900個を投入し、完成700個、月末200個、終点仕損100個に分かれました。月末品の加工進捗度は50%です。",
      "月初分込みで始点材料費100,000円、加工費90,000円です。仕損を含む実在量は1,000個、加工換算量は700＋100＋200×50%＝900個です。",
      "月末品は検査前なので仕損費を負担しません。材料費20,000円と加工費10,000円を月末に残し、評価額ゼロの正常仕損を含む残額160,000円を完成品に配分します。",
    ],
    formulas: [
      { label: "月末加工換算量", expression: "月末数量 × 加工進捗度" },
      { label: "完成品総原価（仕損評価額ゼロ）", expression: "月初原価 ＋ 当月製造費用 − 月末原価" },
    ],
    pitfall: "月末品も検査点を過ぎている場合は、仕損費を完成品だけに負担させる前提を見直します。",
    diagram: { kind: "process-box", title: "終点検査のある工程", description: "月末品は実在量で示します。",
      opening: 100, input: 900, completed: 700, closing: 200, spoilage: 100, unit: "個" },
    miniQuiz: { question: "月末品の始点材料の換算量は？", choices: ["200個", "100個", "50個"], answerIndex: 0,
      explanation: "始点で全量投入するので加工が半分でも材料は200個分です。" },
  },
  {
    id: "l1-mgt-03", domain: "management", subject: "industrial", topic: "g1-mgt-department",
    order: 11, title: "部門別計算　補助部門間の用役", frequency: "A", estimatedMinutes: 25,
    summary: "動力と修繕が互いにサービスを提供する工場で、配賦方法による分母の違いを確認します。",
    keyPoints: [
      "部門個別費を直課し、共通費を面積などで各部門に配賦します。ここでは動力部門に120,000円が集まりました。",
      "動力供給量は切削600、組立300、修繕300kWhです。直接配賦法では製造部門だけの600対300で分け、切削80,000円、組立40,000円とします。",
      "階梯式で動力を先に配賦すると修繕も含む1,200kWhで割ります。修繕は受入額を含めて製造部門に配賦します。相互配賦法で双方の提供を完全に反映するには連立方程式を使います。",
    ],
    formulas: [
      { label: "直接配賦額", expression: "補助部門費 × 当該製造部門の用役消費量 ÷ 製造部門の用役消費量合計" },
      { label: "相互配賦時の動力総額", expression: "動力固有費 ＋ 修繕総額 × 動力向け修繕割合" },
    ],
    pitfall: "階梯式では配賦を終えた部門に費用を戻しません。",
    diagram: ledger("動力部門費", "直接配賦法で製造部門だけに配分します。", [["固有費", 120000]], [["切削", 80000], ["組立", 40000]]),
    miniQuiz: { question: "階梯式で動力を先に配賦すると修繕の受入額は？", choices: ["0円", "40,000円", "30,000円"], answerIndex: 2,
      explanation: "120,000円×300÷1,200＝30,000円です。" },
  },
  {
    id: "l1-mgt-04", domain: "management", subject: "costing", topic: "g1-mgt-cvp-direct",
    order: 12, title: "直接原価計算　損益分岐点と目標利益", frequency: "A", estimatedMinutes: 20,
    summary: "販売1個ごとに固定費を何円回収できるかを求め、黒字化に必要な販売量を逆算します。",
    keyPoints: [
      "販売単価1,500円から変動製造費800円と変動販売費100円を引くと、単位貢献利益は600円、貢献利益率は40%です。",
      "固定費300,000円を回収するには500個の販売が必要です。売上高750,000円で営業利益がゼロになり、以後1個ごとに600円ずつ増えます。",
      "直接原価計算では固定製造間接費を発生期に全額負担します。全部原価計算へ調整するときは期末在庫中の固定製造間接費を利益に加え、期首分を引きます。",
    ],
    formulas: [
      { label: "損益分岐点売上高", expression: "固定費 ÷ 貢献利益率" },
      { label: "目標販売量", expression: "（固定費 ＋ 目標営業利益）÷ 単位貢献利益" },
    ],
    pitfall: "目標が税引後なら、まず1から税率を引いた値で割って税引前に戻します。",
    diagram: { kind: "cvp-chart", title: "販売量と損益", description: "500個の販売で貢献利益と固定費が一致します。",
      price: 1500, variableCost: 900, fixedCost: 300000, breakEvenSales: 750000 },
    miniQuiz: { question: "営業利益60,000円に必要な販売量は？", choices: ["540個", "600個", "650個"], answerIndex: 1,
      explanation: "分岐点500個からさらに60,000÷600＝100個を販売します。" },
  },
  {
    id: "l1-mgt-05", domain: "management", subject: "costing", topic: "g1-mgt-capex",
    order: 13, title: "設備投資　正味現在価値による採否", frequency: "A", estimatedMinutes: 25,
    summary: "支出と回収の時点をそろえ、要求利益率を満たした後にいくら価値が残るかを求めます。",
    keyPoints: [
      "期首に180,000円を支出し、1年末に110,000円、2年末に121,000円の税引後純収入を得る設備を考えます。",
      "要求利益率10%なら、1年末分は1.1、2年末分は1.21で割ります。現在価値は各100,000円で、初期投資を引くと20,000円が残ります。",
      "資金制約のない独立案では正味現在価値が正なら採択します。収支を利益から組み立てる場合、減価償却で税額を減らした後に非現金費用の償却費を足し戻します。",
    ],
    formulas: [
      { label: "第n年末の現在価値", expression: "第n年末純収入 ÷（1 ＋ 割引率）^n" },
      { label: "正味現在価値", expression: "各年純収入の現在価値合計 − 初期投資額" },
    ],
    pitfall: "運転資金を終了時に回収する場合も、回収額は終了時から割り引きます。",
    diagram: { kind: "npv-cashflow", title: "2年間の投資収支", description: "各期の回収額は投資時点に換算済みです。",
      initialOutflow: 180000, presentValues: [100000, 100000], npv: 20000 },
    miniQuiz: { question: "初期支出だけが210,000円になると正味現在価値は？", choices: ["−10,000円", "10,000円", "21,000円"], answerIndex: 0,
      explanation: "回収額の現在価値200,000円から210,000円を引くので負になります。" },
  },
  {
    id: "l1-mgt-06", domain: "management", subject: "costing", topic: "g1-mgt-decision",
    order: 14, title: "業務的意思決定　自製か外注か", frequency: "A", estimatedMinutes: 20,
    summary: "将来の支出のうち選択で変わる金額を拾い、設備を別の用途に使える場合も比較します。",
    keyPoints: [
      "購入単価900円、自製変動費600円なら、自製1個につき300円を節約します。自製をやめると固定費150,000円のうち90,000円を削減できます。",
      "残る60,000円はどちらの案でも発生します。両案の差が消えるのは300個で、これを超えると自製の節約額が回避可能固定費を上回ります。",
      "外注すれば設備を貸して純収入30,000円を得られるなら、この額が自製の機会原価です。自製が負担する額は120,000円に増えます。",
    ],
    formulas: [
      { label: "自製の有利額", expression: "（購入単価 − 自製単位変動費）× 数量 − 回避可能固定費 − 機会原価" },
      { label: "無差別数量", expression: "（回避可能固定費 ＋ 機会原価）÷（購入単価 − 自製単位変動費）" },
    ],
    pitfall: "すでに支出して取り戻せない調査費は埋没原価です。比較に含めません。",
    diagram: { kind: "cvp-chart", title: "転用先がない場合の自製の採算", description: "購入総額を売上高に見立て、自製関連原価と比較します。交点は300個です。",
      price: 900, variableCost: 600, fixedCost: 90000, breakEvenSales: 270000 },
    miniQuiz: { question: "設備を貸せる場合の無差別数量は？", choices: ["200個", "300個", "400個"], answerIndex: 2,
      explanation: "回避可能固定費と失う貸付収入の合計120,000円を300円で割ります。" },
  },
];

export { GRADE1_MANAGEMENT_LESSONS as grade1ManagementLessons };
