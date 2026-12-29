import { Game } from "./game.js";

const canvas = document.getElementById("gameCanvas");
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
