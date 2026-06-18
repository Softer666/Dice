import {
  CATEGORY_DEFINITIONS,
  LOWER_CATEGORIES,
  UPPER_CATEGORIES,
  createGame,
  getCurrentPlayer,
  getPlayerTotals,
  getStandings,
  rollCurrentDice,
  scoreCategory,
  scoreCurrentTurn,
  setCurrentDice,
  toggleHold
} from "/dist/src/index.js";

const STORAGE_KEY = "kosci-sacoola:game-state:v2";
const LEGACY_STORAGE_KEY = "kosci-sacoola:game-state:v1";
const HISTORY_KEY = "kosci-sacoola:round-history:v1";

let state = null;

const setup = document.querySelector("#setup");
const game = document.querySelector("#game");
const setupForm = document.querySelector("#setupForm");
const playerCount = document.querySelector("#playerCount");
const playerCountButtons = document.querySelector("#playerCountButtons");
const playerFields = document.querySelector("#playerFields");
const startGameButton = document.querySelector("#startGameButton");
const continueGameButton = document.querySelector("#continueGameButton");
const newGameButton = document.querySelector("#newGameButton");
const rollButton = document.querySelector("#rollButton");
const manualRollForm = document.querySelector("#manualRollForm");
const manualRollButton = document.querySelector("#manualRollButton");
const manualDiceInputs = Array.from(document.querySelectorAll(".manual-die"));
const roundText = document.querySelector("#roundText");
const playerText = document.querySelector("#playerText");
const turnText = document.querySelector("#turnText");
const diceEl = document.querySelector("#dice");
const scoreboardEl = document.querySelector("#scoreboard");
const rankingEl = document.querySelector("#ranking");
const hintText = document.querySelector("#hintText");
const savedGameText = document.querySelector("#savedGameText");
const setupErrorText = document.querySelector("#setupErrorText");
const saveRoundButton = document.querySelector("#saveRoundButton");
const clearHistoryButton = document.querySelector("#clearHistoryButton");
const roundHistoryEl = document.querySelector("#roundHistory");
const turtleCelebration = document.querySelector("#turtleCelebration");
const closeTurtleCelebrationButton = document.querySelector("#closeTurtleCelebration");
const confettiEl = turtleCelebration.querySelector(".confetti");

initializeSetup();
updateSavedGameText();
renderConfetti();
void registerServiceWorker();

setupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  startGame();
});

startGameButton.addEventListener("click", () => {
  startGame();
});
window.startDiceGame = startGame;

function startGame() {
  setupErrorText.textContent = "";
  const players = getPlayerNamesFromFields();
  if (players.length < 1 || players.length > 10) {
    showSetupError("Wpisz liczbę graczy od 1 do 10.");
    return;
  }

  try {
    const nextState = createGame(players);
    state = nextState;
    saveGame();
    setup.hidden = true;
    game.hidden = false;
    render();
  } catch (error) {
    setup.hidden = false;
    game.hidden = true;
    showSetupError(error instanceof Error ? error.message : String(error));
  }
}

function showSetupError(message) {
  setupErrorText.textContent = message;
}

continueGameButton.addEventListener("click", () => {
  restoreGame();
});

newGameButton.addEventListener("click", () => {
  state = null;
  clearSavedGame();
  game.hidden = true;
  setup.hidden = false;
  updateSavedGameText();
});

rollButton.addEventListener("click", () => {
  updateState(() => rollCurrentDice(state), { celebrateTurtle: true });
});

manualRollForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const dice = manualDiceInputs.map((input) => Number(input.value));
  const rollNumber = Number(new FormData(manualRollForm).get("manualRollNumber"));

  updateState(() => setCurrentDice(state, dice, rollNumber), { celebrateTurtle: true });
});

closeTurtleCelebrationButton.addEventListener("click", () => {
  hideTurtleCelebration();
});

turtleCelebration.addEventListener("click", (event) => {
  if (event.target === turtleCelebration) {
    hideTurtleCelebration();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !turtleCelebration.hidden) {
    hideTurtleCelebration();
  }
});

saveRoundButton.addEventListener("click", () => {
  if (!state) {
    return;
  }

  const history = loadRoundHistory();
  const entry = createRoundHistoryEntry(history.length + 1);
  saveRoundHistory([entry, ...history]);
  state = createGame(state.players.map((player) => player.name));
  saveGame();
  render();
});

clearHistoryButton.addEventListener("click", () => {
  localStorage.removeItem(HISTORY_KEY);
  renderRoundHistory();
});

function updateState(next, options = {}) {
  try {
    state = next();
    saveGame();
    render();
    if (options.celebrateTurtle && state.turn.dice && isTurtleRoll(state.turn.dice)) {
      showTurtleCelebration();
    }
  } catch (error) {
    alert(error instanceof Error ? error.message : String(error));
  }
}

function restoreGame() {
  const saved = loadGame();
  if (!saved) {
    updateSavedGameText();
    return;
  }

  state = saved;
  setup.hidden = true;
  game.hidden = false;
  render();
}

function initializeSetup() {
  playerCount.value = "3";
  renderPlayerCountButtons(3);
  renderPlayerFields(3);
}

function renderPlayerCountButtons(activeCount) {
  playerCountButtons.replaceChildren();

  for (let count = 1; count <= 10; count += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = count === activeCount ? "count-button active" : "count-button";
    button.textContent = String(count);
    button.setAttribute("aria-pressed", String(count === activeCount));
    button.addEventListener("click", () => {
      const currentNames = getPlayerNamesFromFields();
      playerCount.value = String(count);
      renderPlayerCountButtons(count);
      renderPlayerFields(count, currentNames);
      setupErrorText.textContent = "";
    });
    playerCountButtons.append(button);
  }
}

function renderPlayerFields(count, names = []) {
  playerFields.replaceChildren();

  for (let index = 0; index < count; index += 1) {
    const label = document.createElement("label");
    label.className = "player-field";
    label.htmlFor = `player-${index + 1}`;

    const span = document.createElement("span");
    span.textContent = `Gracz ${index + 1}`;

    const input = document.createElement("input");
    input.id = `player-${index + 1}`;
    input.type = "text";
    input.autocomplete = "off";
    input.placeholder = `Nazwa gracza ${index + 1}`;
    input.value = names[index] ?? `Gracz ${index + 1}`;

    label.append(span, input);
    playerFields.append(label);
  }
}

function getPlayerNamesFromFields() {
  return Array.from(playerFields.querySelectorAll("input"))
    .map((input, index) => input.value.trim() || `Gracz ${index + 1}`);
}

function syncPlayerCount() {
  const currentNames = getPlayerNamesFromFields();
  if (playerCount.value === "") {
    return;
  }

  const count = clampPlayerCount(Number(playerCount.value));
  playerCount.value = String(count);
  renderPlayerCountButtons(count);
  renderPlayerFields(count, currentNames);
}

function clampPlayerCount(value) {
  if (!Number.isFinite(value)) {
    return 1;
  }

  return Math.min(10, Math.max(1, Math.trunc(value)));
}

function loadGame() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw && !legacyRaw) {
      return null;
    }

    const parsed = JSON.parse(raw ?? legacyRaw);
    if (!isValidSavedState(parsed)) {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      return null;
    }

    const migrated = migrateSavedState(parsed.state);
    if (legacyRaw && !raw) {
      state = migrated;
      saveGame();
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    return migrated;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    return null;
  }
}

function saveGame() {
  if (!state) {
    return;
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    version: 1,
    savedAt: new Date().toISOString(),
    state
  }));
  updateSavedGameText();
}

function clearSavedGame() {
  localStorage.removeItem(STORAGE_KEY);
}

function isValidSavedState(value) {
  return Boolean(
    value
      && value.version === 1
      && value.state
      && Array.isArray(value.state.players)
      && value.state.scorecards
      && value.state.turn
      && value.state.settings
  );
}

function migrateSavedState(savedState) {
  const handNumber = savedState.handNumber ?? savedState.round ?? 1;
  const settings = {
    ...savedState.settings,
    maxHands: savedState.settings.maxHands ?? savedState.settings.maxRounds ?? 19
  };
  delete settings.maxRounds;

  const migrated = {
    ...savedState,
    handNumber,
    settings
  };
  delete migrated.round;
  return migrated;
}

function updateSavedGameText() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    savedGameText.textContent = "";
    continueGameButton.hidden = true;
    return;
  }

  try {
    const saved = JSON.parse(raw);
    const count = saved.state?.players?.length ?? 0;
    savedGameText.textContent = `Zapisana gra: ${count} graczy.`;
    continueGameButton.hidden = false;
  } catch {
    savedGameText.textContent = "";
    continueGameButton.hidden = true;
  }
}

function render() {
  if (!state) {
    return;
  }

  const currentPlayer = getCurrentPlayer(state);
  roundText.textContent = String(state.handNumber);
  playerText.textContent = state.finished ? "Koniec gry" : `Rzuca: ${currentPlayer.name}`;
  turnText.textContent = `Rzut ${state.turn.rollNumber} / 3`;
  rollButton.disabled = state.finished || state.turn.rollNumber >= 3;
  manualRollButton.disabled = state.finished;
  for (const input of manualDiceInputs) {
    input.disabled = state.finished;
  }
  for (const input of manualRollForm.querySelectorAll("input[type='radio']")) {
    input.disabled = state.finished;
  }

  renderDice();
  renderScoreboard(currentPlayer.id);
  renderRanking();
  renderRoundHistory();
}

function renderDice() {
  diceEl.replaceChildren();
  const dice = state.turn.dice ?? ["?", "?", "?", "?", "?"];

  dice.forEach((die, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `die ${state.turn.held[index] ? "held" : ""}`;
    button.textContent = String(die);
    button.disabled = !state.turn.dice || state.finished;
    button.title = state.turn.held[index] ? "Zatrzymana" : "Kliknij, aby zatrzymać";
    button.addEventListener("click", () => updateState(() => toggleHold(state, index)));
    diceEl.append(button);
  });
}

function renderScoreboard(activePlayerId) {
  scoreboardEl.replaceChildren();
  hintText.textContent = state.turn.dice
    ? "Kliknij pole aktywnego gracza, aby wpisać wynik. Niepasująca figura wpisze 0."
    : "Rzuć kostkami, potem wybierz pole aktywnego gracza.";

  const table = document.createElement("table");
  table.className = "score-table";
  table.append(renderTableHead(activePlayerId));
  table.append(renderCategoryGroup("Góra", UPPER_CATEGORIES, activePlayerId));
  table.append(renderSummaryRow("Suma góry", "upperTotal", activePlayerId));
  table.append(renderCategoryGroup("Dół", LOWER_CATEGORIES, activePlayerId));
  table.append(renderSummaryRow("Suma dołu", "lowerTotal", activePlayerId));
  table.append(renderSummaryRow("Razem", "grandTotal", activePlayerId, true));
  scoreboardEl.append(table);
}

function renderTableHead(activePlayerId) {
  const thead = document.createElement("thead");
  const row = document.createElement("tr");
  row.append(createCell("th", "Kategoria", "category-head"));

  for (const player of state.players) {
    const th = createCell("th", player.name, player.id === activePlayerId ? "active-player" : "");
    row.append(th);
  }

  thead.append(row);
  return thead;
}

function renderCategoryGroup(title, categories, activePlayerId) {
  const tbody = document.createElement("tbody");
  const groupRow = document.createElement("tr");
  const groupCell = createCell("th", title, "group-row");
  groupCell.colSpan = state.players.length + 1;
  groupRow.append(groupCell);
  tbody.append(groupRow);

  for (const category of categories) {
    const row = document.createElement("tr");
    row.append(createCell("th", category.sheetLabel, "category-label"));

    for (const player of state.players) {
      row.append(renderScoreCell(player.id, category, activePlayerId));
    }

    tbody.append(row);
  }

  return tbody;
}

function renderScoreCell(playerId, category, activePlayerId) {
  const scorecard = state.scorecards[playerId];
  const used = scorecard[category.id];
  const active = playerId === activePlayerId;
  const td = createCell("td", "", active ? "active-cell" : "");

  if (used) {
    td.textContent = String(used.value);
    td.classList.add(used.scratched ? "scratched" : "filled");
    return td;
  }

  if (!active || !state.turn.dice || state.finished) {
    td.textContent = "";
    return td;
  }

  const score = scoreCategory(category.id, state.turn.dice, { firstThrow: state.turn.rollNumber === 1 });
  const button = document.createElement("button");
  button.type = "button";
  button.className = score.available ? "score-button" : "score-button scratch";
  button.textContent = score.available ? String(score.total) : "0";
  button.title = scoreText(score);
  button.addEventListener("click", () => {
    updateState(() => scoreCurrentTurn(state, category.id, { scratch: !score.available }));
  });
  td.append(button);
  return td;
}

function renderSummaryRow(label, key, activePlayerId, grand = false) {
  const tbody = document.createElement("tbody");
  const row = document.createElement("tr");
  row.className = grand ? "summary-row grand" : "summary-row";
  row.append(createCell("th", label, "category-label"));

  for (const player of state.players) {
    const totals = getPlayerTotals(state, player.id);
    const td = createCell("td", String(totals[key]), player.id === activePlayerId ? "active-cell" : "");
    row.append(td);
  }

  tbody.append(row);
  return tbody;
}

function createCell(tag, text, className = "") {
  const cell = document.createElement(tag);
  cell.textContent = text;
  if (className) {
    cell.className = className;
  }
  return cell;
}

function scoreText(score) {
  if (!score) {
    return "Rzuć kostkami";
  }

  if (!score.available) {
    return "Nie pasuje, można skreślić";
  }

  const bonus = score.bonus ? ` + bonus ${score.bonus}` : "";
  return `${score.dicePoints}${bonus}`;
}

function renderRanking() {
  rankingEl.replaceChildren();
  const rows = getStandings(state);

  rows.forEach((totals, index) => {
    const player = state.players.find((candidate) => candidate.id === totals.playerId);
    const row = document.createElement("div");
    row.className = "rank-row";
    row.innerHTML = `<strong>${index + 1}</strong><span>${player?.name ?? totals.playerId}</span><strong>${totals.grandTotal}</strong>`;
    rankingEl.append(row);
  });

  if (state.players.length === 1) {
    const totals = getPlayerTotals(state, state.players[0].id);
    rankingEl.lastElementChild.title = `Góra: ${totals.upperTotal}, dół: ${totals.lowerTotal}`;
  }

  saveRoundButton.disabled = !hasAnyScore();
}

function createRoundHistoryEntry(roundNumber) {
  const standings = getStandings(state).map((totals, index) => {
    const player = state.players.find((candidate) => candidate.id === totals.playerId);
    return {
      place: index + 1,
      playerId: totals.playerId,
      name: player?.name ?? totals.playerId,
      points: totals.grandTotal,
      upper: totals.upperTotal,
      lower: totals.lowerTotal
    };
  });

  return {
    id: crypto.randomUUID(),
    roundNumber,
    savedAt: new Date().toISOString(),
    standings
  };
}

function loadRoundHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    if (parsed.version !== 1 || !Array.isArray(parsed.entries)) {
      localStorage.removeItem(HISTORY_KEY);
      return [];
    }

    return parsed.entries;
  } catch {
    localStorage.removeItem(HISTORY_KEY);
    return [];
  }
}

function saveRoundHistory(entries) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify({
    version: 1,
    entries
  }));
}

function renderRoundHistory() {
  roundHistoryEl.replaceChildren();
  const history = loadRoundHistory();
  clearHistoryButton.disabled = history.length === 0;

  if (history.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-history";
    empty.textContent = "Brak zapisanych rund.";
    roundHistoryEl.append(empty);
    return;
  }

  for (const entry of history) {
    const section = document.createElement("section");
    section.className = "history-round";

    const title = document.createElement("h3");
    title.textContent = `Runda ${entry.roundNumber}`;
    section.append(title);

    for (const row of entry.standings) {
      const div = document.createElement("div");
      div.className = "history-row";
      div.innerHTML = `<strong>${row.place}</strong><span>${row.name}</span><strong>${formatSigned(row.points)}</strong>`;
      section.append(div);
    }

    roundHistoryEl.append(section);
  }
}

function hasAnyScore() {
  return state.players.some((player) => Object.keys(state.scorecards[player.id] ?? {}).length > 0);
}

function formatSigned(value) {
  return value > 0 ? `+${value}` : String(value);
}

function isTurtleRoll(dice) {
  const counts = dice.reduce((nextCounts, die) => {
    nextCounts[die] = (nextCounts[die] ?? 0) + 1;
    return nextCounts;
  }, {});

  return counts[1] === 4 && counts[4] === 1;
}

function showTurtleCelebration() {
  turtleCelebration.hidden = false;
  turtleCelebration.classList.remove("celebrating");
  void turtleCelebration.offsetWidth;
  turtleCelebration.classList.add("celebrating");
  closeTurtleCelebrationButton.focus();
}

function hideTurtleCelebration() {
  turtleCelebration.hidden = true;
  turtleCelebration.classList.remove("celebrating");
}

function renderConfetti() {
  confettiEl.replaceChildren();
  const colors = ["#176b87", "#ef476f", "#ffd166", "#06d6a0", "#7c3aed", "#f97316"];

  for (let index = 0; index < 44; index += 1) {
    const piece = document.createElement("span");
    piece.style.setProperty("--x", `${(index * 23) % 100}%`);
    piece.style.setProperty("--delay", `${(index % 12) * 0.08}s`);
    piece.style.setProperty("--duration", `${2.2 + (index % 6) * 0.18}s`);
    piece.style.setProperty("--spin", `${index % 2 === 0 ? 1 : -1}`);
    piece.style.background = colors[index % colors.length];
    confettiEl.append(piece);
  }
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  try {
    await navigator.serviceWorker.register("/sw.js");
  } catch {
    // Offline support is optional; the app still works online if registration fails.
  }
}
