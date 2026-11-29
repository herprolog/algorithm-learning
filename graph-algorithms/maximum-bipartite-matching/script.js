
let leftCount = 4;
let rightCount = 4;

let edges = [
  { left: 0, right: 0 },
  { left: 0, right: 1 },
  { left: 1, right: 0 },
  { left: 1, right: 2 },
  { left: 2, right: 1 },
  { left: 2, right: 3 },
  { left: 3, right: 2 }
];

let steps = [];
let current = 0;

const editor = document.getElementById("edgesEditor");
const graph = document.getElementById("graph");

// エラーメッセージ
function showError(message) {
  document.getElementById("errorMessage").textContent =
    message;
}

// 頂点数を取得
function readCounts() {
  leftCount = Number(
    document.getElementById("leftCount").value
  );

  rightCount = Number(
    document.getElementById("rightCount").value
  );

  return (
    Number.isInteger(leftCount) &&
    Number.isInteger(rightCount) &&
    leftCount >= 1 &&
    leftCount <= 8 &&
    rightCount >= 1 &&
    rightCount <= 8
  );
}

// 辺の入力欄を作成
function renderEditor() {
  editor.innerHTML = "";

  edges.forEach((edge, index) => {
    const row = document.createElement("div");
    row.className = "edge-row";

    const leftLabel = document.createElement("span");
    leftLabel.textContent = "左側";

    const leftSelect = document.createElement("select");

    for (let i = 0; i < leftCount; i++) {
      const option = document.createElement("option");
      option.value = i;
      option.textContent = `L${i + 1}`;
      leftSelect.appendChild(option);
    }

    leftSelect.value = edge.left;

    const arrow = document.createElement("span");
    arrow.textContent = " ↔ ";

    const rightLabel = document.createElement("span");
    rightLabel.textContent = "右側";

    const rightSelect = document.createElement("select");

    for (let i = 0; i < rightCount; i++) {
      const option = document.createElement("option");
      option.value = i;
      option.textContent = `R${i + 1}`;
      rightSelect.appendChild(option);
    }

    rightSelect.value = edge.right;

    const remove = document.createElement("button");
    remove.textContent = "削除";
    remove.className = "danger";

    row.append(
      leftLabel,
      leftSelect,
      arrow,
      rightLabel,
      rightSelect,
      remove
    );

    editor.appendChild(row);

    leftSelect.addEventListener("change", () => {
      edges[index].left = Number(leftSelect.value);
    });

    rightSelect.addEventListener("change", () => {
      edges[index].right = Number(rightSelect.value);
    });

    remove.addEventListener("click", () => {
      edges.splice(index, 1);
      renderEditor();
    });
  });
}

// 辺を追加
document.getElementById("addEdgeBtn")
  .addEventListener("click", () => {
    if (!readCounts()) {
      showError("頂点数は1～8の整数にしてください。");
      return;
    }

    // まだ存在しない辺を探す
    for (let l = 0; l < leftCount; l++) {
      for (let r = 0; r < rightCount; r++) {
        const exists = edges.some(
          e => e.left === l && e.right === r
        );

        if (!exists) {
          edges.push({
            left: l,
            right: r
          });

          showError("");
          renderEditor();
          return;
        }
      }
    }

    showError("これ以上追加できる辺はありません。");
  });

// 入力値の確認
function validate() {
  if (!readCounts()) {
    showError("頂点数は1～8の整数にしてください。");
    return false;
  }

  for (const edge of edges) {
    if (
      !Number.isInteger(edge.left) ||
      !Number.isInteger(edge.right) ||
      edge.left < 0 ||
      edge.left >= leftCount ||
      edge.right < 0 ||
      edge.right >= rightCount
    ) {
      showError("辺の設定が正しくありません。");
      return false;
    }
  }

  // 同じ辺が重複していないか確認
  const keys = edges.map(
    e => `${e.left}-${e.right}`
  );

  if (new Set(keys).size !== keys.length) {
    showError("同じ頂点間に複数の辺は設定できません。");
    return false;
  }

  showError("");
  return true;
}

// 現在のマッチングをコピー
function copyMatching(matching) {
  return [...matching];
}

// 最大二部マッチングを計算
function calculate() {
  if (!validate()) return;

  const adjacency = Array.from(
    { length: leftCount },
    () => []
  );

  edges.forEach(edge => {
    adjacency[edge.left].push(edge.right);
  });

  // 右側の各頂点と組になっている左側の頂点
  // -1 は未マッチングを表す
  let matchRight = Array(rightCount).fill(-1);

  steps = [];

  // 初期状態
  steps.push({
    left: -1,
    success: false,
    path: [],
    visited: [],
    matching: copyMatching(matchRight),
    message:
      "最初はどの頂点もマッチングされていません。左側の頂点から順番に探索を始めます。"
  });

  // 左側の頂点を順番に調べる
  for (let start = 0; start < leftCount; start++) {
    const visited = Array(rightCount).fill(false);
    const path = [];

    // 増加路をDFSで探索
    function dfs(left) {
      for (const right of adjacency[left]) {
        // 同じ右側の頂点を2回調べない
        if (visited[right]) continue;

        visited[right] = true;

        // 右側の頂点が未使用ならマッチング成立
        if (matchRight[right] === -1) {
          matchRight[right] = left;

          path.push({
            left,
            right
          });

          return true;
        }

        // すでに使用されている場合、
        // 現在の相手を別の頂点に移動できるか調べる
        const previousLeft = matchRight[right];

        if (dfs(previousLeft)) {
          matchRight[right] = left;

          path.push({
            left,
            right
          });

          return true;
        }
      }

      return false;
    }

    const success = dfs(start);

    // DFSの再帰から戻る順番を反転し、
    // 増加路の進行順に並べる
    path.reverse();

    let message = "";

    if (success) {
      message =
        `L${start + 1}から増加路が見つかりました。` +
        "既存のマッチングを入れ替えることで、" +
        "マッチング数を1つ増やしました。";
    } else {
      message =
        `L${start + 1}からは新しいマッチングを作れませんでした。` +
        "現在のマッチングを維持します。";
    }

    steps.push({
      left: start,
      success,
      path,
      visited: visited
        .map((value, index) => value ? index : -1)
        .filter(index => index !== -1),
      matching: copyMatching(matchRight),
      message
    });
  }

  current = 0;
  render();
}

// 現在のマッチング数
function getMatchingCount(matching) {
  return matching.filter(left => left !== -1).length;
}

// グラフを描画
function renderGraph() {
  const step = steps[current];

  const matching = step.matching;

  const currentPath = step.path || [];

  const width = 600;
  const height = Math.max(
    400,
    Math.max(leftCount, rightCount) * 48 + 100
  );

  const leftX = 130;
  const rightX = 470;

  function getY(index, count) {
    return height / 2 -
      (count - 1) * 24 +
      index * 48;
  }

  let html = "";

  // グループ名
  html += `
    <text x="${leftX}" y="28" class="graph-side-label">
      左側の頂点
    </text>
    <text x="${rightX}" y="28" class="graph-side-label">
      右側の頂点
    </text>
  `;

  // 辺を描画
  edges.forEach(edge => {
    const x1 = leftX;
    const y1 = getY(edge.left, leftCount);

    const x2 = rightX;
    const y2 = getY(edge.right, rightCount);

    const isMatched =
      matching[edge.right] === edge.left;

    const isCurrent = currentPath.some(
      p =>
        p.left === edge.left &&
        p.right === edge.right
    );

    let cls = "graph-edge";

    if (isMatched) {
      cls += " matched";
    }

    if (isCurrent) {
      cls += " current";
    }

    html += `
      <line
        x1="${x1}" y1="${y1}"
        x2="${x2}" y2="${y2}"
        class="${cls}"
      />
    `;
  });

  // 左側の頂点
  for (let i = 0; i < leftCount; i++) {
    const y = getY(i, leftCount);

    html += `
      <circle
        cx="${leftX}" cy="${y}" r="19"
        class="graph-node left"
      />
      <text
        x="${leftX}" y="${y}"
        class="graph-label"
      >L${i + 1}</text>
    `;
  }

  // 右側の頂点
  for (let i = 0; i < rightCount; i++) {
    const y = getY(i, rightCount);

    html += `
      <circle
        cx="${rightX}" cy="${y}" r="19"
        class="graph-node right"
      />
      <text
        x="${rightX}" y="${y}"
        class="graph-label"
      >R${i + 1}</text>
    `;
  }

  graph.setAttribute(
    "viewBox",
    `0 0 ${width} ${height}`
  );

  graph.innerHTML = html;
}

// 途中経過を描画
function render() {
  const step = steps[current];

  renderGraph();

  document.getElementById("progressBar").style.width =
    (current / (steps.length - 1) * 100) + "%";

  document.getElementById("progressText").textContent =
    `${current} / ${steps.length - 1} 頂点`;

  document.getElementById("prevBtn").disabled =
    current === 0;

  document.getElementById("nextBtn").disabled =
    current === steps.length - 1;

  document.getElementById("allBtn").disabled =
    current === steps.length - 1;

  updateExplanation(step);
  updateAnswer(step);
}

// 解説を更新
function updateExplanation(step) {
  const title = document.getElementById("stepTitle");
  const exp = document.getElementById("explanation");
  const calc = document.getElementById("calculation");

  if (current === 0) {
    title.textContent = "探索を始めよう";

    exp.textContent =
      "左側の頂点から順番に、マッチングできる右側の頂点を探します。";

    calc.innerHTML = `
      <p>現在のマッチング数：0</p>
      <p>まだどの頂点も使用されていません。</p>
    `;

    return;
  }

  const left = step.left;

  title.textContent =
    `L${left + 1} の探索結果`;

  exp.textContent = step.message;

  const pathText = step.path.length > 0
    ? step.path.map(
        p => `L${p.left + 1} → R${p.right + 1}`
      ).join(" → ")
    : "増加路は見つかりませんでした。";

  const visitedText = step.visited.length > 0
    ? step.visited.map(
        r => `R${r + 1}`
      ).join("、")
    : "なし";

  const count = getMatchingCount(step.matching);

  calc.innerHTML = `
    <p><strong>① 調べた右側の頂点</strong></p>
    <p>${visitedText}</p>

    <p><strong>② 増加路</strong></p>
    <p>${pathText}</p>

    <p><strong>③ 今回の結果</strong></p>
    <p>
      ${step.success
        ? "増加路を利用してマッチング数が1つ増えました。"
        : "マッチング数は変わりませんでした。"}
    </p>

    <p>
      現在のマッチング数：
      <strong>${count}</strong>
    </p>
  `;
}

// 最終結果を更新
function updateAnswer(step) {
  const count = getMatchingCount(step.matching);

  if (current !== steps.length - 1) {
    document.getElementById("finalValue").textContent = "—";
    document.getElementById("matchedVertices").textContent = "—";
    document.getElementById("unmatchedVertices").textContent = "—";
    document.getElementById("finalPairs").textContent = "—";

    document.getElementById("answerNote").textContent =
      "最後まで進めると結果が表示されます。";

    return;
  }

  const matchedLeft = new Set(
    step.matching.filter(left => left !== -1)
  );

  const unmatchedLeft = leftCount - count;
  const unmatchedRight = rightCount - count;

  document.getElementById("finalValue").textContent =
    count;

  document.getElementById("matchedVertices").textContent =
    count * 2;

  document.getElementById("unmatchedVertices").textContent =
    unmatchedLeft + unmatchedRight;

  const pairs = [];

  step.matching.forEach((left, right) => {
    if (left !== -1) {
      pairs.push({
        left,
        right
      });
    }
  });

  const pairContainer = document.createElement("div");
  pairContainer.className = "pair-list";

  if (pairs.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "マッチングはありません。";
    pairContainer.appendChild(empty);
  } else {
    pairs.forEach(pair => {
      const element = document.createElement("div");
      element.className = "pair";
      element.textContent =
        `L${pair.left + 1} ↔ R${pair.right + 1}`;

      pairContainer.appendChild(element);
    });
  }

  const finalPairs = document.getElementById("finalPairs");
  finalPairs.replaceChildren(pairContainer);

  document.getElementById("answerNote").textContent =
    `最大マッチング数は${count}です。` +
    "すべての左側の頂点について探索が完了しました。";
}

// 次のステップ
document.getElementById("nextBtn")
  .addEventListener("click", () => {
    if (current < steps.length - 1) {
      current++;
      render();
    }
  });

// 前のステップ
document.getElementById("prevBtn")
  .addEventListener("click", () => {
    if (current > 0) {
      current--;
      render();
    }
  });

// 最後まで進める
document.getElementById("allBtn")
  .addEventListener("click", () => {
    current = steps.length - 1;
    render();
  });

// 最初から
document.getElementById("resetBtn")
  .addEventListener("click", () => {
    current = 0;
    render();
  });

// 計算開始
document.getElementById("calculateBtn")
  .addEventListener("click", calculate);

// 頂点数変更時の処理
document.getElementById("leftCount")
  .addEventListener("change", () => {
    if (!readCounts()) {
      showError("頂点数は1～8の整数にしてください。");
      return;
    }

    edges = edges.filter(
      edge => edge.left < leftCount
    );

    showError("");
    renderEditor();
  });

document.getElementById("rightCount")
  .addEventListener("change", () => {
    if (!readCounts()) {
      showError("頂点数は1～8の整数にしてください。");
      return;
    }

    edges = edges.filter(
      edge => edge.right < rightCount
    );

    showError("");
    renderEditor();
  });

// 初期表示
renderEditor();
calculate();
