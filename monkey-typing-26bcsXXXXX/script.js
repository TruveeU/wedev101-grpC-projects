const sentences = [
  "Practice makes progress when you focus on accuracy before chasing higher speed.",
  "JavaScript powers interactive web pages by updating the document object model in real time.",
  "Clean code is easy to read, simple to debug, and pleasant for teammates to maintain.",
  "Consistent typing habits help reduce mistakes and build steady rhythm on any keyboard.",
  "Every small project teaches you how events, state, and user interfaces work together."
];

const wordsContainer = document.getElementById("words-container");
const typingWrapper = document.getElementById("typing-wrapper");
const inputField = document.getElementById("input-field");
const timerDisplay = document.getElementById("timer");
const wpmDisplay = document.getElementById("wpm");
const accuracyDisplay = document.getElementById("accuracy");
const bestWpmDisplay = document.getElementById("best-wpm");
const resetBtn = document.getElementById("reset-btn");
const modeButtons = document.querySelectorAll(".mode-btn");
const resultsCard = document.getElementById("results-card");
const finalWpm = document.getElementById("final-wpm");
const finalAccuracy = document.getElementById("final-accuracy");
const finalChars = document.getElementById("final-chars");

let allLetters = [];
let selectedTime = 30;
let timeLeft = selectedTime;
let timerInterval = null;
let hasStarted = false;
let isFinished = false;
let tabPressed = false;

function getBestScoreKey(seconds) {
  return `typeMasterBest_${seconds}`;
}

function loadBestScore() {
  const saved = localStorage.getItem(getBestScoreKey(selectedTime));
  bestWpmDisplay.textContent = saved ? saved : "0";
}

function saveBestScore(wpm) {
  const currentBest = Number(localStorage.getItem(getBestScoreKey(selectedTime)) || 0);
  if (wpm > currentBest) {
    localStorage.setItem(getBestScoreKey(selectedTime), String(wpm));
    bestWpmDisplay.textContent = String(wpm);
  }
}

function renderRandomSentence() {
  const randomIndex = Math.floor(Math.random() * sentences.length);
  const text = sentences[randomIndex];

  wordsContainer.innerHTML = "";
  for (let i = 0; i < text.length; i++) {
    const span = document.createElement("span");
    span.className = "letter";
    span.textContent = text[i];
    wordsContainer.appendChild(span);
  }

  allLetters = document.querySelectorAll(".letter");
  if (allLetters.length > 0) {
    allLetters[0].classList.add("current");
  }
}

function calculateStats(inputValue) {
  let correctCount = 0;
  const typedLength = Math.min(inputValue.length, allLetters.length);

  for (let i = 0; i < typedLength; i++) {
    if (inputValue[i] === allLetters[i].textContent) {
      correctCount++;
    }
  }

  const elapsedSeconds = selectedTime - timeLeft;
  const minutes = elapsedSeconds > 0 ? elapsedSeconds / 60 : 1 / 60;
  const wpm = typedLength > 0 ? Math.max(0, Math.round((correctCount / 5) / minutes)) : 0;
  const accuracy = typedLength > 0 ? Math.round((correctCount / typedLength) * 100) : 100;

  return { wpm, accuracy, correctCount, typedLength };
}

function updateStatsDisplay(inputValue) {
  const { wpm, accuracy } = calculateStats(inputValue);
  wpmDisplay.textContent = String(wpm);
  accuracyDisplay.textContent = `${accuracy}%`;
}

function finishTest() {
  if (isFinished) return;
  isFinished = true;
  clearInterval(timerInterval);
  timerInterval = null;
  inputField.disabled = true;

  const { wpm, accuracy, correctCount, typedLength } = calculateStats(inputField.value);
  wpmDisplay.textContent = String(wpm);
  accuracyDisplay.textContent = `${accuracy}%`;
  saveBestScore(wpm);

  finalWpm.textContent = String(wpm);
  finalAccuracy.textContent = `${accuracy}%`;
  finalChars.textContent = `${correctCount} / ${typedLength}`;
  resultsCard.classList.remove("hidden");
}

function startTimer() {
  if (hasStarted) return;
  hasStarted = true;

  timerInterval = setInterval(() => {
    timeLeft--;
    timerDisplay.textContent = `${timeLeft}s`;
    updateStatsDisplay(inputField.value);

    if (timeLeft <= 0) {
      timeLeft = 0;
      timerDisplay.textContent = "0s";
      finishTest();
    }
  }, 1000);
}

function updateLetterDetails(input) {
  if (isFinished) return;

  // Prevent reading past the end of the rendered sentence
  if (input.length > allLetters.length) {
    input = input.slice(0, allLetters.length);
    inputField.value = input;
  }

  for (let i = 0; i < allLetters.length; i++) {
    const letterEl = allLetters[i];
    letterEl.classList.remove("correct", "incorrect", "current");

    if (i < input.length) {
      if (input[i] === letterEl.textContent) {
        letterEl.classList.add("correct");
      } else {
        letterEl.classList.add("incorrect");
      }
    }
  }

  // Only place .current when within bounds (also handles empty input at index 0)
  if (input.length < allLetters.length) {
    allLetters[input.length].classList.add("current");
  }

  updateStatsDisplay(input);

  if (input.length === allLetters.length && allLetters.length > 0) {
    finishTest();
  }
}

function resetTest() {
  clearInterval(timerInterval);
  timerInterval = null;
  hasStarted = false;
  isFinished = false;
  timeLeft = selectedTime;

  timerDisplay.textContent = `${timeLeft}s`;
  wpmDisplay.textContent = "0";
  accuracyDisplay.textContent = "100%";
  resultsCard.classList.add("hidden");

  inputField.disabled = false;
  inputField.value = "";
  renderRandomSentence();
  loadBestScore();
  inputField.focus();
}

inputField.addEventListener("input", (event) => {
  if (!hasStarted && event.target.value.length > 0) {
    startTimer();
  }
  updateLetterDetails(event.target.value);
});

inputField.addEventListener("focus", () => {
  typingWrapper.classList.add("focused");
});

inputField.addEventListener("blur", () => {
  typingWrapper.classList.remove("focused");
});

typingWrapper.addEventListener("click", () => {
  inputField.focus();
});

resetBtn.addEventListener("click", () => {
  resetTest();
});

modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    modeButtons.forEach((btn) => btn.classList.remove("active"));
    button.classList.add("active");
    selectedTime = Number(button.dataset.time);
    resetTest();
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    resetTest();
    return;
  }

  if (event.key === "Tab") {
    tabPressed = true;
    return;
  }

  if (event.key === "Enter" && tabPressed) {
    event.preventDefault();
    tabPressed = false;
    resetTest();
    return;
  }

  tabPressed = false;
});

document.addEventListener("DOMContentLoaded", () => {
  renderRandomSentence();
  loadBestScore();
  inputField.focus();
});
