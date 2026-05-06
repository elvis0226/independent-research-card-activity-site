(function () {
  const cards = Array.isArray(window.CARD_DATA) ? window.CARD_DATA : [];
  const stages = [
    { name: "主題訂定", color: "#f2b36c" },
    { name: "資料蒐集", color: "#8fd0df" },
    { name: "資料整理", color: "#9ed9ae" },
    { name: "成果發表", color: "#f4d56e" }
  ];

  const modeLabels = {
    ordered: "按順序出現",
    "random-repeat": "隨機出現，可重複",
    "random-once": "隨機出現，不重複"
  };

  const state = {
    clusterName: "",
    drawMode: "ordered",
    activeStage: stages[0].name,
    selectedIds: new Set(),
    customQuestions: Object.fromEntries(stages.map(function (stage) {
      return [stage.name, []];
    })),
    cardOrder: [],
    runDeck: [],
    runIndex: 0,
    history: []
  };

  const stageTabs = document.getElementById("stageTabs");
  const questionList = document.getElementById("questionList");
  const customList = document.getElementById("customList");
  const clusterName = document.getElementById("clusterName");
  const activeStageLabel = document.getElementById("activeStageLabel");
  const activeStageTitle = document.getElementById("activeStageTitle");
  const activityView = document.getElementById("activityView");
  const workspace = document.querySelector(".workspace");
  const sidePanel = document.querySelector(".side-panel");
  const bigCard = document.getElementById("bigCard");
  const currentQuestion = document.getElementById("currentQuestion");
  const historyList = document.getElementById("historyList");

  function getStage(name) {
    return stages.find(function (stage) {
      return stage.name === name;
    }) || stages[0];
  }

  function getStageCards(stageName) {
    return cards.filter(function (card) {
      return card.stage === stageName;
    });
  }

  function getCardImage(card) {
    return "./assets/cards/" + card.id + "_" + card.stage + "_" + card.sub + ".png";
  }

  function getPresetKey(id) {
    return "preset-" + id;
  }

  function getCustomKey(stageName, index) {
    return "custom-" + stageName + "-" + index;
  }

  function buildConfiguredDeck() {
    const selected = cards.filter(function (card) {
      return state.selectedIds.has(card.id);
    }).map(function (card) {
      return {
        type: "preset",
        key: getPresetKey(card.id),
        id: card.id,
        stage: card.stage,
        sub: card.sub,
        question: card.question,
        difficulty: card.difficulty,
        image: getCardImage(card)
      };
    });

    const custom = stages.flatMap(function (stage) {
      return state.customQuestions[stage.name]
        .map(function (question, index) {
          return question.trim() ? {
            type: "custom",
            key: getCustomKey(stage.name, index),
            id: null,
            stage: stage.name,
            sub: index + 1,
            question: question.trim(),
            difficulty: null,
            image: ""
          } : null;
        })
        .filter(Boolean);
    });

    const deck = selected.concat(custom);
    const byKey = new Map(deck.map(function (card) {
      return [card.key, card];
    }));
    const ordered = state.cardOrder
      .map(function (key) {
        return byKey.get(key);
      })
      .filter(Boolean);
    const orderedKeys = new Set(ordered.map(function (card) {
      return card.key;
    }));
    const unordered = deck.filter(function (card) {
      return !orderedKeys.has(card.key);
    });

    return ordered.concat(unordered);
  }

  function shuffle(items) {
    const clone = items.slice();

    for (let index = clone.length - 1; index > 0; index -= 1) {
      const picked = Math.floor(Math.random() * (index + 1));
      const temp = clone[index];
      clone[index] = clone[picked];
      clone[picked] = temp;
    }

    return clone;
  }

  function renderStageTabs() {
    stageTabs.innerHTML = stages.map(function (stage) {
      const selectedCount = getStageCards(stage.name).filter(function (card) {
        return state.selectedIds.has(card.id);
      }).length;
      const customCount = state.customQuestions[stage.name].filter(function (question) {
        return question.trim();
      }).length;
      const activeClass = stage.name === state.activeStage ? " active" : "";

      return [
        "<button class=\"stage-tab" + activeClass + "\" type=\"button\" data-stage=\"" + stage.name + "\" style=\"--stage-color:" + stage.color + "\">",
        "<strong>" + stage.name + "</strong>",
        "<span>" + selectedCount + " 張既有卡，" + customCount + " 張自訂</span>",
        "</button>"
      ].join("");
    }).join("");

    stageTabs.querySelectorAll("[data-stage]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.activeStage = button.dataset.stage;
        render();
      });
    });
  }

  function renderQuestions() {
    const stage = getStage(state.activeStage);
    const stageCards = getStageCards(stage.name);

    activeStageLabel.textContent = "Step 1 - " + stage.name;
    activeStageTitle.textContent = "選擇要取用的問題";
    questionList.innerHTML = stageCards.map(function (card) {
      const checked = state.selectedIds.has(card.id) ? " checked" : "";

      return [
        "<label class=\"question-item\">",
        "<input type=\"checkbox\" data-card-id=\"" + card.id + "\"" + checked + ">",
        "<span>",
        "<strong>Q" + card.id + " " + card.question + "</strong>",
        "<span class=\"question-meta\">",
        "<span>主編號 " + card.id + "</span>",
        "<span>階段編號 Q" + card.sub + "</span>",
        "<span>難度 " + card.difficulty + "</span>",
        "</span>",
        "</span>",
        "</label>"
      ].join("");
    }).join("");

    questionList.querySelectorAll("[data-card-id]").forEach(function (checkbox) {
      checkbox.addEventListener("change", function () {
        const id = Number(checkbox.dataset.cardId);

        if (checkbox.checked) {
          state.selectedIds.add(id);
          ensureCardOrder();
        } else {
          state.selectedIds.delete(id);
          removeCardFromOrder(getPresetKey(id));
        }

        updateSummary();
        renderStageTabs();
      });
    });
  }

  function renderCustomQuestions() {
    const stageName = state.activeStage;
    const stageQuestions = state.customQuestions[stageName];

    customList.innerHTML = "";
    stageQuestions.forEach(function (question, index) {
      const row = document.createElement("div");
      row.className = "custom-row";
      row.innerHTML = [
        "<input type=\"text\" value=\"" + escapeAttribute(question) + "\" placeholder=\"輸入自訂問題\">",
        "<button type=\"button\" aria-label=\"刪除自訂問題\">刪除</button>"
      ].join("");

      row.querySelector("input").addEventListener("input", function (event) {
        stageQuestions[index] = event.target.value;
        ensureCardOrder();
        updateSummary();
        renderStageTabs();
      });

      row.querySelector("button").addEventListener("click", function () {
        removeCardFromOrder(getCustomKey(stageName, index));
        stageQuestions.splice(index, 1);
        normalizeCustomOrder(stageName);
        render();
      });

      customList.appendChild(row);
    });

    if (stageQuestions.length === 0) {
      customList.innerHTML = "<p class=\"eyebrow\">目前沒有自訂問題。</p>";
    }
  }

  function updateSummary() {
    ensureCardOrder();
    const deck = buildConfiguredDeck();
    const selectedStages = new Set(deck.map(function (card) {
      return card.stage;
    }));

    state.clusterName = clusterName.value.trim();
    document.getElementById("summaryName").textContent = state.clusterName || "尚未命名";
    document.getElementById("summaryStages").textContent = selectedStages.size + " 個";
    document.getElementById("summaryCards").textContent = deck.length + " 張";
    document.getElementById("summaryMode").textContent = modeLabels[state.drawMode];

    document.getElementById("stageSummary").innerHTML = stages.map(function (stage) {
      const stageDeck = deck.filter(function (card) {
        return card.stage === stage.name;
      });

      return [
        "<article class=\"stage-summary-card\" style=\"--stage-color:" + stage.color + "\">",
        "<strong>" + stage.name + "</strong>",
        "<span>" + stageDeck.length + " 張可用問題</span>",
        "</article>"
      ].join("");
    }).join("");

    renderOrderList(deck);
  }

  function ensureCardOrder() {
    const naturalOrder = cards.filter(function (card) {
      return state.selectedIds.has(card.id);
    }).map(function (card) {
      return getPresetKey(card.id);
    });

    stages.forEach(function (stage) {
      state.customQuestions[stage.name].forEach(function (question, index) {
        if (question.trim()) {
          naturalOrder.push(getCustomKey(stage.name, index));
        }
      });
    });

    const validKeys = new Set(naturalOrder);
    state.cardOrder = state.cardOrder.filter(function (key) {
      return validKeys.has(key);
    });

    naturalOrder.forEach(function (key) {
      if (!state.cardOrder.includes(key)) {
        state.cardOrder.push(key);
      }
    });
  }

  function removeCardFromOrder(key) {
    state.cardOrder = state.cardOrder.filter(function (item) {
      return item !== key;
    });
  }

  function normalizeCustomOrder(stageName) {
    state.cardOrder = state.cardOrder.filter(function (key) {
      return !key.startsWith("custom-" + stageName + "-");
    });
    ensureCardOrder();
  }

  function renderOrderList(deck) {
    const orderList = document.getElementById("orderList");

    if (!orderList) {
      return;
    }

    const currentDeck = deck || buildConfiguredDeck();

    if (currentDeck.length === 0) {
      orderList.innerHTML = "<p class=\"eyebrow\">選好卡牌後，這裡可以調整順序。</p>";
      return;
    }

    orderList.innerHTML = currentDeck.map(function (card, index) {
      const stage = getStage(card.stage);
      const label = card.type === "preset"
        ? "主編號 " + card.id + "｜階段編號 Q" + card.sub
        : "自訂問題｜階段編號 自訂 " + card.sub;

      return [
        "<article class=\"order-card\" style=\"--stage-color:" + stage.color + "\">",
        "<div>",
        "<span>" + (index + 1) + ". " + card.stage + "｜" + label + "</span>",
        "<strong>" + escapeHtml(card.question) + "</strong>",
        "</div>",
        "<div class=\"order-actions\">",
        "<button type=\"button\" data-order-move=\"up\" data-order-key=\"" + escapeAttribute(card.key) + "\"" + (index === 0 ? " disabled" : "") + " aria-label=\"上移\">↑</button>",
        "<button type=\"button\" data-order-move=\"down\" data-order-key=\"" + escapeAttribute(card.key) + "\"" + (index === currentDeck.length - 1 ? " disabled" : "") + " aria-label=\"下移\">↓</button>",
        "</div>",
        "</article>"
      ].join("");
    }).join("");

    orderList.querySelectorAll("[data-order-move]").forEach(function (button) {
      button.addEventListener("click", function () {
        moveOrder(button.dataset.orderKey, button.dataset.orderMove);
      });
    });
  }

  function moveOrder(key, direction) {
    ensureCardOrder();
    const index = state.cardOrder.indexOf(key);
    const targetIndex = direction === "up" ? index - 1 : index + 1;

    if (index < 0 || targetIndex < 0 || targetIndex >= state.cardOrder.length) {
      return;
    }

    const temp = state.cardOrder[index];
    state.cardOrder[index] = state.cardOrder[targetIndex];
    state.cardOrder[targetIndex] = temp;
    render();
  }

  function startActivity() {
    const deck = buildConfiguredDeck();

    if (deck.length === 0) {
      window.alert("請至少選擇或自訂一張問題卡。");
      return;
    }

    state.runDeck = state.drawMode === "ordered" ? deck : shuffle(deck);
    state.runIndex = 0;
    state.history = [];
    workspace.hidden = true;
    sidePanel.hidden = true;
    activityView.hidden = false;

    document.getElementById("activityTitle").textContent = state.clusterName || "獨立研究卡牌活動";
    document.getElementById("activityModeLabel").textContent = modeLabels[state.drawMode];
    renderRun();
  }

  function drawCard() {
    if (!state.runDeck.length) {
      return;
    }

    let picked;

    if (state.drawMode === "random-repeat") {
      picked = state.runDeck[Math.floor(Math.random() * state.runDeck.length)];
      state.runIndex += 1;
    } else {
      if (state.runIndex >= state.runDeck.length) {
        window.alert("這組卡牌已全部出完，可以重置進度後再開始。");
        return;
      }

      picked = state.runDeck[state.runIndex];
      state.runIndex += 1;
    }

    state.history.unshift(picked);
    renderRun(picked);
  }

  function renderRun(card) {
    const total = state.runDeck.length;
    const visibleIndex = state.drawMode === "random-repeat" ? state.history.length : Math.min(state.runIndex, total);
    document.getElementById("runProgress").textContent = visibleIndex + " / " + total;
    document.getElementById("runStage").textContent = card ? card.stage : "等待抽卡";

    if (!card) {
      bigCard.classList.remove("drawn");
      bigCard.innerHTML = [
        "<div class=\"card-face card-back\">",
        "<span>獨立研究</span>",
        "<strong>抽一張問題卡</strong>",
        "</div>"
      ].join("");
      currentQuestion.innerHTML = "<p>按下抽卡後，這裡會顯示目前問題與階段。</p>";
    } else {
      const stage = getStage(card.stage);
      bigCard.style.setProperty("--stage-color", stage.color);
      bigCard.classList.remove("drawn");
      window.requestAnimationFrame(function () {
        bigCard.classList.add("drawn");
      });

      bigCard.innerHTML = card.type === "preset"
        ? "<div class=\"card-face\"><img class=\"card-image\" src=\"" + card.image + "\" alt=\"Q" + card.id + " 卡牌\"></div>"
        : [
          "<div class=\"card-face custom-card-face\">",
        "<small>" + card.stage + "｜階段編號 自訂 " + card.sub + "</small>",
          "<strong>" + escapeHtml(card.question) + "</strong>",
          "</div>"
        ].join("");

      currentQuestion.style.setProperty("--stage-color", stage.color);
      currentQuestion.innerHTML = [
        "<p class=\"eyebrow\">" + getCardNumberLabel(card) + "</p>",
        "<h3>" + escapeHtml(card.question) + "</h3>",
        "<p>可先讓學生安靜思考 30 秒，再請同桌交換答案，最後挑一組分享研究下一步。</p>"
      ].join("");
    }

    historyList.innerHTML = state.history.map(function (item) {
      return "<li>" + getCardNumberLabel(item) + "：" + escapeHtml(item.question) + "</li>";
    }).join("");
  }

  function getCardNumberLabel(card) {
    if (card.type === "preset") {
      return card.stage + "｜主編號 " + card.id + "｜階段編號 Q" + card.sub;
    }

    return card.stage + "｜自訂問題｜階段編號 自訂 " + card.sub;
  }

  function exportJson() {
    const payload = {
      app: "independent-research-card-activity",
      version: 1,
      clusterName: clusterName.value.trim(),
      drawMode: state.drawMode,
      selectedIds: Array.from(state.selectedIds),
      customQuestions: state.customQuestions,
      cardOrder: state.cardOrder
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const filename = (payload.clusterName || "獨立研究卡牌活動設定").replace(/[\\/:*?"<>|]+/g, "_") + ".json";

    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  function loadJson(file) {
    const reader = new FileReader();

    reader.addEventListener("load", function () {
      try {
        const payload = JSON.parse(String(reader.result || "{}"));
        state.selectedIds = new Set((payload.selectedIds || []).map(Number));
        state.customQuestions = Object.assign(
          Object.fromEntries(stages.map(function (stage) { return [stage.name, []]; })),
          payload.customQuestions || {}
        );
        stages.forEach(function (stage) {
          state.customQuestions[stage.name] = (state.customQuestions[stage.name] || []).slice(0, 5);
        });
        state.drawMode = payload.drawMode || "ordered";
        state.cardOrder = Array.isArray(payload.cardOrder) ? payload.cardOrder : [];
        clusterName.value = payload.clusterName || "";
        document.querySelectorAll("[name='drawMode']").forEach(function (radio) {
          radio.checked = radio.value === state.drawMode;
        });
        render();
      } catch (error) {
        window.alert("這個 JSON 無法載入，請確認是活動設定檔。");
      }
    });

    reader.readAsText(file, "utf-8");
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "\"": "&quot;",
        "'": "&#039;"
      }[char];
    });
  }

  function escapeAttribute(value) {
    return escapeHtml(value).replace(/`/g, "&#096;");
  }

  function render() {
    renderStageTabs();
    renderQuestions();
    renderCustomQuestions();
    updateSummary();
  }

  clusterName.addEventListener("input", updateSummary);

  document.querySelectorAll("[name='drawMode']").forEach(function (radio) {
    radio.addEventListener("change", function () {
      state.drawMode = radio.value;
      updateSummary();
    });
  });

  document.getElementById("selectAllStage").addEventListener("click", function () {
    getStageCards(state.activeStage).forEach(function (card) {
      state.selectedIds.add(card.id);
    });
    render();
  });

  document.getElementById("clearStage").addEventListener("click", function () {
    getStageCards(state.activeStage).forEach(function (card) {
      state.selectedIds.delete(card.id);
    });
    state.customQuestions[state.activeStage] = [];
    render();
  });

  document.getElementById("addCustomQuestion").addEventListener("click", function () {
    const questions = state.customQuestions[state.activeStage];

    if (questions.length >= 5) {
      window.alert("每個階段最多可以新增 5 張自訂問題卡。");
      return;
    }

    questions.push("");
    renderCustomQuestions();
    renderStageTabs();
    updateSummary();
    const inputs = customList.querySelectorAll("input");
    if (inputs.length) {
      inputs[inputs.length - 1].focus();
    }
  });

  document.getElementById("useSampleButton").addEventListener("click", function () {
    clusterName.value = "獨立研究暖身抽卡";
    state.selectedIds = new Set([1, 5, 11, 27, 36, 54, 60, 76, 84, 96]);
    state.customQuestions["主題訂定"] = ["如果只能用一張便利貼說明你的研究，你會寫什麼？"];
    state.customQuestions["資料蒐集"] = ["你今天找到的資料中，哪一份最需要再查證？"];
    state.cardOrder = [];
    render();
  });

  document.getElementById("startActivityButton").addEventListener("click", startActivity);
  document.getElementById("drawButton").addEventListener("click", drawCard);
  document.getElementById("saveJsonButton").addEventListener("click", exportJson);
  document.getElementById("loadJsonInput").addEventListener("change", function (event) {
    if (event.target.files && event.target.files[0]) {
      loadJson(event.target.files[0]);
    }
  });

  document.getElementById("backToSetupButton").addEventListener("click", function () {
    activityView.hidden = true;
    workspace.hidden = false;
    sidePanel.hidden = false;
  });

  document.getElementById("resetRunButton").addEventListener("click", function () {
    state.runIndex = 0;
    state.history = [];
    if (state.drawMode !== "ordered") {
      state.runDeck = shuffle(buildConfiguredDeck());
    }
    renderRun();
  });

  render();
})();
