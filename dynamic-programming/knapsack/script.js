
let items = [
  { name: "本", weight: 2, value: 3 },
  { name: "水筒", weight: 3, value: 4 },
  { name: "上着", weight: 4, value: 5 },
  { name: "お菓子", weight: 5, value: 6 }
];

let capacity = 7;
let dp = [];
let steps = [];
let current = 0;

// HTML要素を取得
const table = document.getElementById("dpTable");
const editor = document.getElementById("itemsEditor");

// 品物の入力欄を作成
function renderEditor() {
  editor.innerHTML = "";

  items.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "item-row";

    const name = document.createElement("input");
    name.type = "text";
    name.value = item.name;
    name.setAttribute("aria-label", "品物の名前");

    const weight = document.createElement("input");
    weight.type = "number";
    weight.min = "1";
    weight.step = "1";
    weight.value = item.weight;
    weight.setAttribute("aria-label", "重さ");

    const value = document.createElement("input");
    value.type = "number";
    value.min = "0";
    value.step = "1";
    value.value = item.value;
    value.setAttribute("aria-label", "価値");

    const remove = document.createElement("button");
    remove.textContent = "削除";
    remove.className = "danger";

    const nameLabel = document.createElement("span");
    nameLabel.textContent = "名前";

    const weightLabel = document.createElement("span");
    weightLabel.textContent = "重さ";

    const valueLabel = document.createElement("span");
    valueLabel.textContent = "価値";

    row.append(
      nameLabel, name,
      weightLabel, weight,
      valueLabel, value,
      remove
    );

    editor.appendChild(row);

    name.addEventListener("input", () => {
      items[index].name = name.value;
    });

    weight.addEventListener("input", () => {
      items[index].weight = weight.value;
    });

    value.addEventListener("input", () => {
      items[index].value = value.value;
    });

    remove.addEventListener("click", () => {
      items.splice(index, 1);
      renderEditor();
    });
  });
}

// 品物を追加
document.getElementById("addItemBtn")
  .addEventListener("click", () => {
    if (items.length >= 8) {
      showError("品物は最大8個までです。");
      return;
    }

    items.push({
      name: `品物${items.length + 1}`,
      weight: 1,
      value: 1
    });

    showError("");
    renderEditor();
  });

// エラーメッセージ
function showError(message) {
  document.getElementById("errorMessage").textContent =
    message;
}

// 入力値を確認
function validate() {
  capacity = Number(
    document.getElementById("capacity").value
  );

  if (!Number.isInteger(capacity) ||
      capacity < 1 || capacity > 20) {
    showError("容量は1～20の整数にしてください。");
    return false;
  }

  if (items.length === 0) {
    showError("品物を1つ以上設定してください。");
    return false;
  }

  for (const item of items) {
    item.weight = Number(item.weight);
    item.value = Number(item.value);

    if (!Number.isInteger(item.weight) ||
        item.weight < 1) {
      showError("品物の重さは1以上の整数にしてください。");
      return false;
    }

    if (!Number.isInteger(item.value) ||
        item.value < 0) {
      showError("品物の価値は0以上の整数にしてください。");
      return false;
    }

    if (!item.name.trim()) {
      showError("品物の名前を入力してください。");
      return false;
    }
  }

  showError("");
  return true;
}

// DP表を作成
function calculate() {
  if (!validate()) return;

  const n = items.length;

  dp = Array.from(
    { length: n + 1 },
    () => Array(capacity + 1).fill(0)
  );

  steps = [];

  for (let i = 1; i <= n; i++) {
    for (let w = 0; w <= capacity; w++) {
      const item = items[i - 1];

      if (item.weight > w) {
        dp[i][w] = dp[i - 1][w];

        steps.push({
          i, w,
          value: dp[i][w],
          kind: "skip",
          item
        });

      } else {
        const skip = dp[i - 1][w];

        const take =
          dp[i - 1][w - item.weight] + item.value;

        dp[i][w] = Math.max(skip, take);

        steps.push({
          i, w,
          value: dp[i][w],
          kind: take > skip ? "take" :
                take < skip ? "skip" : "tie",
          skip,
          take,
          item
        });
      }
    }
  }

  current = 0;
  render();
}

// DP表を表示
function render() {
  let html = "<thead><tr><th>品物＼容量</th>";

  for (let w = 0; w <= capacity; w++) {
    html += `<th>${w}</th>`;
  }

  html += "</tr></thead><tbody>";

  for (let i = 0; i <= items.length; i++) {
    html += `<tr><th>${i}個まで</th>`;

    for (let w = 0; w <= capacity; w++) {
      const index = steps.findIndex(
        s => s.i === i && s.w === w
      );

      let cls = "";

      if (i === 0 || index < current) {
        cls = "done";
      }

      if (index === current - 1 && i !== 0) {
        cls = "current";
      }

      const value =
        i === 0 || index < current
          ? dp[i][w]
          : "·";

      html += `<td class="${cls}">${value}</td>`;
    }

    html += "</tr>";
  }

  html += "</tbody>";

  table.innerHTML = html;

  document.getElementById("progressBar").style.width =
    (current / steps.length * 100) + "%";

  document.getElementById("progressText").textContent =
    `${current} / ${steps.length} マス`;

  document.getElementById("prevBtn").disabled =
    current === 0;

  document.getElementById("nextBtn").disabled =
    current === steps.length;

  document.getElementById("allBtn").disabled =
    current === steps.length;

  updateExplanation();
  updateAnswer();
}

// 解説を更新
function updateExplanation() {
  const title = document.getElementById("stepTitle");
  const exp = document.getElementById("explanation");
  const calc = document.getElementById("calculation");

  if (current === 0) {
    title.textContent = "表の意味を確認しよう";

    exp.textContent =
      "dp[i][w]は、最初のi個の品物を使い、容量w以内で得られる最大価値です。品物を0個しか使えない行から始めます。";

    calc.innerHTML =
      "<p>dp[0][w] = 0</p><p>品物を1つも使わないので、価値は0です。</p>";

    return;
  }

  const s = steps[current - 1];
  const item = s.item;

  title.textContent =
    `dp[${s.i}][${s.w}] を計算`;

  if (s.kind === "skip") {
    if (item.weight > s.w) {
      exp.textContent =
        `品物「${item.name}」の重さは${item.weight}です。容量${s.w}には入らないため、1つ上の行の値を引き継ぎます。`;
    } else {
      exp.textContent =
        `品物「${item.name}」を入れない方が価値が高いため、1つ上の行の値を引き継ぎます。`;
    }

    calc.innerHTML =
      `<p>dp[${s.i}][${s.w}] = dp[${s.i - 1}][${s.w}] = ${s.value}</p>`;

  } else {
    let decision = "";

    if (s.kind === "take") {
      decision = "入れる方が価値が大きいです。";
    } else if (s.kind === "tie") {
      decision = "どちらを選んでも価値は同じです。";
    }

    exp.textContent =
      `品物「${item.name}」（重さ${item.weight}・価値${item.value}）を入れる場合と、入れない場合を比較します。${decision}`;

    calc.innerHTML = `
      <p>① 入れない場合</p>
      <p>dp[${s.i - 1}][${s.w}] = ${s.skip}</p>

      <p>② 入れる場合</p>
      <p>
        dp[${s.i - 1}][${s.w - item.weight}]
        + ${item.value}
        = ${s.take}
      </p>

      <p><strong>
        max(${s.skip}, ${s.take}) = ${s.value}
      </strong></p>
    `;
  }
}

// 最終結果を表示
function updateAnswer() {
  if (current !== steps.length) {
    document.getElementById("finalValue").textContent = "—";
    document.getElementById("chosenItems").textContent = "—";
    document.getElementById("totalWeight").textContent = "—";

    document.getElementById("answerNote").textContent =
      "最後まで進めると結果が表示されます。";

    return;
  }

  let w = capacity;
  let chosen = [];

  // DP表を逆向きにたどる
  for (let i = items.length; i > 0; i--) {
    if (dp[i][w] !== dp[i - 1][w]) {
      chosen.push(items[i - 1]);
      w -= items[i - 1].weight;
    }
  }

  chosen.reverse();

  const totalWeight = chosen.reduce(
    (sum, item) => sum + item.weight, 0
  );

  document.getElementById("finalValue").textContent =
    dp[items.length][capacity];

  document.getElementById("chosenItems").textContent =
    chosen.map(item => item.name).join("、") || "なし";

  document.getElementById("totalWeight").textContent =
    totalWeight;

  document.getElementById("answerNote").textContent =
    `容量${capacity}以内で、価値${dp[items.length][capacity]}を達成しました。`;
}

// ボタン操作
document.getElementById("nextBtn")
  .addEventListener("click", () => {
    if (current < steps.length) {
      current++;
      render();
    }
  });

document.getElementById("prevBtn")
  .addEventListener("click", () => {
    if (current > 0) {
      current--;
      render();
    }
  });

document.getElementById("allBtn")
  .addEventListener("click", () => {
    current = steps.length;
    render();
  });

document.getElementById("resetBtn")
  .addEventListener("click", () => {
    current = 0;
    render();
  });

// 計算開始
document.getElementById("calculateBtn")
  .addEventListener("click", calculate);

// 初期表示
renderEditor();
calculate();
