import { Game } from "./game.js";
import { LEVELS } from "./levels.js";

const canvas = document.getElementById("gameCanvas");
const menuScreen = document.getElementById("menu-screen");
const levelGrid = document.getElementById("level-grid");
const btnPlay = document.getElementById("btn-play");
const btnLevels = document.getElementById("btn-levels");
const btnHowto = document.getElementById("btn-howto");
const btnSettings = document.getElementById("btn-settings");
const btnMusic = document.getElementById("btn-music");
const btnSettingsMusic = document.getElementById("btn-settings-music");
const btnSettingsSfx = document.getElementById("btn-settings-sfx");
const btnClearSave = document.getElementById("btn-clear-save");
const clueModal = document.getElementById("clue-modal");
const clueTag = document.getElementById("clue-tag");
const clueTitle = document.getElementById("clue-title");
const clueBody = document.getElementById("clue-body");
const logModal = document.getElementById("log-modal");
const logList = document.getElementById("log-list");
const logCount = document.getElementById("log-count");
const btnLog = document.getElementById("btn-log");
const btnMute = document.getElementById("btn-mute");
const btnRestart = document.getElementById("btn-restart");
const btnCloseClue = document.getElementById("btn-close-clue");
const btnCloseLog = document.getElementById("btn-close-log");

const ui = {
  updateLogCount(found, total) {
    logCount.textContent = `${found}/${total}`;
  },
  setMuted(muted) {
    btnMute.textContent = muted ? "SFX: OFF" : "SFX: ON";
  },
  showClue(clue) {
    clueTag.textContent = clue.tag;
    clueTitle.textContent = clue.title;
    clueBody.textContent = clue.text;
    clueModal.classList.remove("hidden");
  },
  hideClue() {
    clueModal.classList.add("hidden");
  },
  showLogs(logs) {
    logList.innerHTML = "";
    if (logs.length === 0) {
      const empty = document.createElement("p");
      empty.className = "log-empty";
      empty.textContent = "No data logs recovered yet. Explore the station and press E near glowing pads.";
      logList.appendChild(empty);
    } else {
      for (const log of logs) {
        const entry = document.createElement("div");
        entry.className = "log-entry";
        const heading = document.createElement("h3");
        heading.textContent = `${log.tag} — ${log.title}`;
        const body = document.createElement("p");
        body.textContent = log.text;
        entry.appendChild(heading);
        entry.appendChild(body);
        logList.appendChild(entry);
      }
    }
    logModal.classList.remove("hidden");
  },
  hideLogs() {
    logModal.classList.add("hidden");
  },
};

const game = new Game(canvas, ui);

function showMenuView(viewId) {
  document.querySelectorAll(".menu-view").forEach((el) => el.classList.add("hidden"));
  document.getElementById(viewId).classList.remove("hidden");
}

function renderLevelGrid() {
  levelGrid.innerHTML = "";
  LEVELS.forEach((lvl, idx) => {
    const unlocked = lvl.id <= game.unlockedLevel;
    const best = game.bestScores[String(lvl.id)] || 0;
    const btn = document.createElement("button");
    btn.className = "level-item";
    btn.disabled = !unlocked;
    btn.innerHTML = `
      <div class="lvl-name">${lvl.sector}: ${lvl.name}</div>
      <div class="lvl-meta">${unlocked ? `Best Score: ${best}` : "LOCKED"}</div>
    `;
    btn.addEventListener("click", () => {
      menuScreen.classList.add("hidden");
      game.startLevel(idx);
    });
    levelGrid.appendChild(btn);
  });
}

btnPlay.addEventListener("click", () => {
  menuScreen.classList.add("hidden");
  game.startLevel(0);
});

btnLevels.addEventListener("click", () => {
  renderLevelGrid();
  showMenuView("menu-levels");
});

btnHowto.addEventListener("click", () => showMenuView("menu-howto"));
btnSettings.addEventListener("click", () => {
  btnSettingsMusic.textContent = game.audio.musicMuted ? "AMBIENT MUSIC: OFF" : "AMBIENT MUSIC: ON";
  btnSettingsSfx.textContent = game.audio.muted ? "SOUND EFFECTS: OFF" : "SOUND EFFECTS: ON";
  showMenuView("menu-settings");
});

document.querySelectorAll("[data-back]").forEach((btn) => {
  btn.addEventListener("click", () => showMenuView(btn.dataset.back));
});

function syncMusicButtons(muted) {
  btnMusic.textContent = muted ? "MUSIC: OFF" : "MUSIC: ON";
  btnSettingsMusic.textContent = muted ? "AMBIENT MUSIC: OFF" : "AMBIENT MUSIC: ON";
}

btnMusic.addEventListener("click", () => syncMusicButtons(game.audio.toggleMusic()));
btnSettingsMusic.addEventListener("click", () => syncMusicButtons(game.audio.toggleMusic()));

btnSettingsSfx.addEventListener("click", () => {
  const muted = game.audio.toggleMute();
  ui.setMuted(muted);
  btnSettingsSfx.textContent = muted ? "SOUND EFFECTS: OFF" : "SOUND EFFECTS: ON";
});

btnClearSave.addEventListener("click", () => {
  game.clearProgress();
  btnClearSave.textContent = "PROGRESS RESET!";
  setTimeout(() => {
    btnClearSave.textContent = "RESET SAVED PROGRESS";
  }, 1400);
});

btnCloseClue.addEventListener("click", () => game.closeClueModal());
btnCloseLog.addEventListener("click", () => game.closeLogModal());
btnLog.addEventListener("click", () => {
  if (logModal.classList.contains("hidden")) {
    game.openLogModal();
  } else {
    game.closeLogModal();
  }
});
btnMute.addEventListener("click", () => ui.setMuted(game.audio.toggleMute()));
btnRestart.addEventListener("click", () => game.loadLevel(game.levelIndex));

game.start();
