const stations = [
  "Moonrise Junction",
  "River Bridge",
  "Dawn Valley"
];

const sentences = [
  "The night train waits under a silver moon.",
  "Golden lights ripple on the river below the bridge.",
  "The first ray of sunlight falls across my seat."
];

const station = document.getElementById("station");
const sentence = document.getElementById("sentence");
const answer = document.getElementById("answer");
const train = document.getElementById("train");
const wpm = document.getElementById("wpm");
const accuracy = document.getElementById("accuracy");
const time = document.getElementById("time");
const message = document.getElementById("message");
const next = document.getElementById("next");

let index = 0;
let seconds = 0;
let timer;
let started = false;

function loadStation() {
  clearInterval(timer);

  seconds = 0;
  started = false;

  station.textContent = "Station " + (index + 1) + " - " + stations[index];

  sentence.textContent = "";

  for (let i = 0; i < sentences[index].length; i++) {
    let letter = document.createElement("span");

    letter.textContent = sentences[index][i];

    sentence.appendChild(letter);
  }

  answer.value = "";
  answer.readOnly = false;
  answer.maxLength = sentences[index].length;

  train.style.left = "0px";

  wpm.textContent = "0";
  accuracy.textContent = "0%";
  time.textContent = "0s";

  message.textContent = "Start typing to begin.";

  next.disabled = true;

  if (index === 2) {
    next.textContent = "Ride again";
  } else {
    next.textContent = "Next station";
  }
}

function startTimer() {
  timer = setInterval(function () {
    seconds++;
    time.textContent = seconds + "s";
    calculateSpeed();
  }, 1000);
}

function calculateSpeed() {
  if (seconds > 0) {
    let speed = (answer.value.length / 5) * (60 / seconds);

    wpm.textContent = Math.round(speed);
  }
}

answer.addEventListener("input", function () {
  if (started === false) {
    started = true;
    startTimer();

    message.textContent = "Journey in progress.";
  }

  let typed = answer.value;
  let original = sentences[index];
  let correct = 0;

  for (let i = 0; i < original.length; i++) {
    let letter = sentence.children[i];

    letter.className = "";

    if (i < typed.length) {
      if (typed[i] === original[i]) {
        letter.className = "correct";
        correct++;
      } else {
        letter.className = "wrong";
      }
    }
  }

  if (typed.length > 0) {
    let result = (correct / typed.length) * 100;

    accuracy.textContent = Math.round(result) + "%";
  } else {
    accuracy.textContent = "0%";
  }

  let progress = correct / original.length;

  train.style.left = progress * (train.parentElement.clientWidth - 36) + "px";

  calculateSpeed();

  if (typed === original) {
    clearInterval(timer);

    answer.readOnly = true;
    next.disabled = false;

    message.textContent = "Arrived at " + stations[index] + "!";
  }
});

next.addEventListener("click", function () {
  index++;

  if (index === stations.length) {
    index = 0;
  }

  loadStation();
  answer.focus();
});

loadStation();