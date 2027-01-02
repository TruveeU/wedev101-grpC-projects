const passages = [
  "Small steps taken every day create remarkable results over time. Focus on progress, not perfection, and keep moving forward.",
  "The secret of getting ahead is getting started. Build something useful, stay curious, and learn from every mistake you make.",
  "Technology becomes powerful when it solves real problems. Great ideas are only the beginning; consistent execution brings them to life.",
  "Do not compare your chapter one to someone else's chapter twenty. Give yourself time to learn, experiment, and become better.",
  "A calm mind and a clear goal can take you further than a rushed plan. Think carefully, act consistently, and enjoy the process.",
  "Good software is not written in one perfect attempt. It grows through small experiments, thoughtful debugging, clear decisions, and patient improvement.",
  "A strong team does more than divide the work. It shares context, challenges assumptions, communicates honestly, and takes responsibility for the result.",
  "Curiosity is a practical advantage. Ask better questions, test what you believe, and stay willing to change your mind when the evidence says otherwise.",
  "The best way to understand a complex idea is to build something with it. Start with a small version, observe what breaks, and improve it step by step.",
  "Consistency is often quieter than motivation. A focused hour repeated regularly can create more progress than an occasional burst of intense effort.",
  "When you make a mistake, look for the rule behind it. Fixing the underlying cause is more valuable than patching the same symptom again.",
  "Clear thinking begins when you separate facts from assumptions. Write down what you know, identify what is missing, and choose the next useful experiment.",
  "A useful product respects the time of its users. It removes friction, communicates clearly, and makes the important action feel natural.",
  "Learning to code is learning to reason precisely. Every variable has a purpose, every condition creates a path, and every function should do a clear job.",
  "Progress rarely follows a straight line. Some days are for building, some are for reading, and some are simply for understanding why yesterday's approach failed.",
  "Ambition becomes meaningful when it is connected to execution. Set a direction, measure your progress, and do the difficult work even when nobody is watching.",
  "A good decision is not always the easiest decision. Consider the trade-offs, understand the risks, and choose the option that supports the long-term goal.",
  "Technology changes quickly, but fundamentals compound. Learn how systems work, practise explaining your choices, and build projects that solve real problems.",
  "The internet makes information abundant, but attention is still limited. Choose what deserves your focus and give it enough time to become useful knowledge.",
  "Strong communication is a technical skill too. Explain the problem, show the evidence, describe the trade-offs, and make the next step easy to understand."
];

const wordBank = ("ability access account action active actual adapt add address advance advice affect after again against agency agent agree ahead aim air alert align allow almost alone along already also alter always amount analysis anchor angle answer apart appeal apply approach area argue arise around arrange art article aspect assess asset assist assume attach attempt attend attention author average avoid aware balance basic become begin benefit best better beyond big build business calculate calm camera candidate capital career careful carry case cause central change chapter character choose clear client close code collect combine comfort command common compare complete complex compute concept connect consider consistent control create creative current data debate decide decision deep define deliver demand design detail develop device digital direct discover discuss display distance distinct divide document domain double drive early easy edit effect effort element else enable end energy engineer enough ensure enter entire equal error escape establish estimate event evidence exact example execute exercise exist expand expect explain explore extra fact factor fail fair familiar feature feedback field figure file final finance find finish first fit focus follow form forward foundation free fresh friend from function future game generate genuine goal good grade graph great group grow guide habit handle happen hard hardware healthy help history honest idea identify improve include increase index industry influence input insight inspect instance instruction integrate interest interface internal interpret invest issue item job join journey judge keep key knowledge language large last learn least leave level library life light limit line link list local logic long look machine maintain major make manage many market match material matter measure memory method mind model modern moment money monitor month more move multiple music natural need network new next noise normal note notice number objective observe obtain obvious occur offer office often once open operate opportunity option order organise original outcome output own pace page pair paper parent part pattern people perfect perform period person phase phone physical pick place plan platform play point popular practice predict prefer prepare present pressure prevent price primary principle print priority problem process produce product program project promise proper prove provide public purpose quality question quick quiet random range rate reach read ready reason receive record reduce refer reflect regular relate release remain remember remove repeat replace report request require research resource respond result review risk role routine rule run safe sample save scale schedule science score search season second section secure select sense sentence series service session set share short show side signal simple since single skill small smooth social software solution solve source space speak special speed spend stable stage start state step still store strategy strong structure study subject success suggest support system take task teach team technology test text theory think thought time today together tool topic total track trade train transform translate travel treat trend true trust try type understand unique unit update useful user usual value variable various version view visible visit voice wait want way web week welcome well whole wide win wise work world write wrong year young zero").split(" ");

const numberBank = [];
for (let n = 1000; n < 1600; n++) numberBank.push(String(n));
const symbolBank = ["!","?","@","#","$","%","&","*","+","=","_","-","/","\\","(",")","[","]","{","}",":",";","<",">","~","^","|"];

const textDisplay = document.getElementById("textDisplay");
const typingInput = document.getElementById("typingInput");
const wpmDisplay = document.getElementById("wpm");
const accuracyDisplay = document.getElementById("accuracy");
const timeDisplay = document.getElementById("time");
const durationSelect = document.getElementById("duration");
const testModeSelect = document.getElementById("testMode");
const restartBtn = document.getElementById("restartBtn");
const tryAgainBtn = document.getElementById("tryAgainBtn");
const result = document.getElementById("result");
const resultMessage = document.getElementById("resultMessage");
const punctuationToggle = document.getElementById("punctuationToggle");
const numbersToggle = document.getElementById("numbersToggle");
const themeSelect = document.getElementById("themeSelect");
const typingCard = document.querySelector(".typing-card");

let targetText = "";
let timeLeft = 30;
let timerId = null;
let started = false;
let finished = false;
let testStartedAt = null;
let wordTarget = 25;
let usedPassages = new Set();
let availableWords = [];
let availableNumbers = [];
let availableSymbols = [];
let wpmSamples = [];
let tabPressed = false;

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function refillPools() {
  availableWords = shuffle(wordBank);
  availableNumbers = shuffle(numberBank);
  availableSymbols = shuffle(symbolBank);
  usedPassages = new Set();
}

function takeUnique(poolName, fallbackPool) {
  let pool = poolName === "words" ? availableWords : poolName === "numbers" ? availableNumbers : availableSymbols;
  if (pool.length === 0) pool = shuffle(fallbackPool);
  const value = pool.pop();
  if (poolName === "words") availableWords = pool;
  else if (poolName === "numbers") availableNumbers = pool;
  else availableSymbols = pool;
  return value;
}

function makePassage() {
  if (testModeSelect.value === "words") {
    const count = wordTarget;
    const words = [];
    for (let i = 0; i < count; i++) {
      let word = takeUnique("words", wordBank);
      if (numbersToggle.checked && Math.random() < 0.16) word = takeUnique("numbers", numberBank);
      if (punctuationToggle.checked && Math.random() < 0.2) {
        const marks = [".", ",", "!", "?", ";", ":"];
        word += marks[Math.floor(Math.random() * marks.length)];
      }
      words.push(word);
    }
    return words.join(" ");
  }

  const desiredLength = Number(durationSelect.value) === 15 ? 95 :
    Number(durationSelect.value) === 30 ? 190 :
    Number(durationSelect.value) === 60 ? 390 : 760;
  let text = "";
  let attempts = 0;
  while (text.length < desiredLength && attempts < passages.length * 2) {
    const unused = passages.filter((_, index) => !usedPassages.has(index));
    if (unused.length === 0) usedPassages.clear();
    const available = passages.map((p, i) => ({p, i})).filter(item => !usedPassages.has(item.i));
    const choice = available[Math.floor(Math.random() * available.length)];
    usedPassages.add(choice.i);
    let paragraph = choice.p;
    if (!punctuationToggle.checked) paragraph = paragraph.replace(/[.,!?;:'"()-]/g, "");
    text += (text ? " " : "") + paragraph;
    attempts++;
  }
  if (numbersToggle.checked) {
    const additions = [];
    for (let i = 0; i < Math.max(4, Math.floor(desiredLength / 100)); i++) additions.push(takeUnique("numbers", numberBank));
    text += " " + additions.join(" ");
  }
  return text;
}

function renderText() {
  const typedText = typingInput.value;
  textDisplay.innerHTML = "";
  [...targetText].forEach((character, index) => {
    const span = document.createElement("span");
    span.className = "letter";
    span.textContent = character;
    if (index < typedText.length) {
      span.classList.add(typedText[index] === character ? "correct" : "incorrect");
    } else if (index === typedText.length && !finished) {
      span.classList.add("current");
    }
    textDisplay.appendChild(span);
  });
  const current = textDisplay.querySelector(".current");
  if (current) current.scrollIntoView({block:"nearest", inline:"nearest"});
}

function countCharacters(input, target) {
  let correct = 0, incorrect = 0, extra = 0;
  for (let i = 0; i < input.length; i++) {
    if (i >= target.length) extra++;
    else if (input[i] === target[i]) correct++;
    else incorrect++;
  }
  const missed = Math.max(0, target.length - input.length);
  return {correct, incorrect, extra, missed, typed:input.length};
}

function calculateStats() {
  const counts = countCharacters(typingInput.value, targetText);
  const elapsed = started ? Math.max(1, (Date.now() - testStartedAt) / 1000) : 0;
  const minutes = Math.max(elapsed / 60, 1 / 60);
  const raw = Math.round((counts.typed / 5) / minutes);
  const net = Math.max(0, Math.round((counts.correct / 5) / minutes));
  const accuracy = counts.typed === 0 ? 100 : Math.round((counts.correct / counts.typed) * 100);
  wpmDisplay.textContent = net;
  accuracyDisplay.textContent = accuracy + "%";
  return {...counts, raw, net, accuracy};
}

function startTimer() {
  if (started || finished) return;
  started = true;
  testStartedAt = Date.now();
  timerId = setInterval(() => {
    if (testModeSelect.value === "time") {
      timeLeft = Math.max(0, timeLeft - 1);
      timeDisplay.textContent = timeLeft;
      const stats = calculateStats();
      wpmSamples.push(stats.net);
      if (timeLeft <= 0) endTest();
    } else {
      const wordsTyped = typingInput.value.trim() ? typingInput.value.trim().split(/\s+/).length : 0;
      timeDisplay.textContent = Math.max(0, wordTarget - wordsTyped);
      const stats = calculateStats();
      wpmSamples.push(stats.net);
      if (wordsTyped >= wordTarget) endTest();
    }
  }, 1000);
}

function getConsistency() {
  if (wpmSamples.length < 2) return "—";
  const mean = wpmSamples.reduce((sum, value) => sum + value, 0) / wpmSamples.length;
  const variance = wpmSamples.reduce((sum, value) => sum + (value - mean) ** 2, 0) / wpmSamples.length;
  const deviation = Math.sqrt(variance);
  return Math.max(0, Math.round(100 - (deviation / Math.max(mean, 1)) * 100)) + "%";
}

function getBestKey() {
  const mode = testModeSelect.value;
  const length = mode === "time" ? durationSelect.value + "s" : wordTarget + "w";
  return `typeMasterBest_${mode}_${length}_${punctuationToggle.checked}_${numbersToggle.checked}`;
}

function updatePersonalBest(value = null) {
  const key = getBestKey();
  const best = Number(localStorage.getItem(key) || 0);
  if (value !== null && value > best) localStorage.setItem(key, String(value));
  const updated = Number(localStorage.getItem(key) || 0);
  document.getElementById("personalBest").textContent = updated ? updated : "—";
}

function endTest() {
  if (finished) return;
  clearInterval(timerId);
  finished = true;
  typingInput.disabled = true;
  const stats = calculateStats();
  const consistency = getConsistency();
  document.getElementById("resultRaw").textContent = stats.raw;
  document.getElementById("resultNet").textContent = stats.net;
  document.getElementById("resultAccuracy").textContent = stats.accuracy + "%";
  document.getElementById("resultConsistency").textContent = consistency;
  document.getElementById("resultCorrect").textContent = stats.correct;
  document.getElementById("resultIncorrect").textContent = stats.incorrect;
  document.getElementById("resultExtra").textContent = stats.extra;
  document.getElementById("resultMissed").textContent = stats.missed;
  resultMessage.textContent = "You completed the session. Keep practising and make every keystroke count.";
  updatePersonalBest(stats.net);
  result.classList.remove("hidden");
  renderText();
}

function resetTest() {
  clearInterval(timerId);
  timerId = null;
  started = false;
  finished = false;
  testStartedAt = null;
  wpmSamples = [];
  refillPools();

  if (testModeSelect.value === "time") {
    timeLeft = Number(durationSelect.value);
    timeDisplay.textContent = timeLeft;
    document.getElementById("timeCaption").textContent = "SECONDS LEFT";
    document.getElementById("lengthLabel").textContent = "Time";
    durationSelect.innerHTML = '<option value="15">15 sec</option><option value="30">30 sec</option><option value="60">60 sec</option><option value="120">120 sec</option>';
    durationSelect.value = String(timeLeft);
  } else {
    const previous = [10,25,50,100].includes(Number(durationSelect.value)) ? Number(durationSelect.value) : 25;
    wordTarget = previous;
    timeDisplay.textContent = wordTarget;
    document.getElementById("timeCaption").textContent = "WORDS LEFT";
    document.getElementById("lengthLabel").textContent = "Words";
    durationSelect.innerHTML = '<option value="10">10 words</option><option value="25" selected>25 words</option><option value="50">50 words</option><option value="100">100 words</option>';
    durationSelect.value = String(wordTarget);
  }

  typingInput.value = "";
  typingInput.disabled = false;
  wpmDisplay.textContent = "0";
  accuracyDisplay.textContent = "100%";
  result.classList.add("hidden");
  targetText = makePassage();
  renderText();
  updatePersonalBest();
  typingInput.focus();
}

function switchMode() {
  if (testModeSelect.value === "words") {
    durationSelect.innerHTML = '<option value="10">10 words</option><option value="25" selected>25 words</option><option value="50">50 words</option><option value="100">100 words</option>';
    durationSelect.value = "25";
  } else {
    durationSelect.innerHTML = '<option value="15">15 sec</option><option value="30" selected>30 sec</option><option value="60">60 sec</option><option value="120">120 sec</option>';
    durationSelect.value = "30";
  }
  resetTest();
}

typingInput.addEventListener("input", () => {
  if (finished) return;
  if (!started && typingInput.value.length > 0) startTimer();

  renderText();
  calculateStats();

  if (testModeSelect.value === "time") {
    // Extend the target only if the user reaches its end; no text is cut off.
    if (typingInput.value.length >= targetText.length) {
      targetText += " " + makePassage();
      renderText();
    }
  } else {
    const wordsTyped = typingInput.value.trim() ? typingInput.value.trim().split(/\s+/).length : 0;
    if (wordsTyped >= wordTarget && typingInput.value.endsWith(" ")) endTest();
  }
});

typingInput.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    event.preventDefault();
    resetTest();
  }
  if (event.key === "Tab") {
    tabPressed = true;
    event.preventDefault();
  } else if (event.key === "Enter" && tabPressed) {
    event.preventDefault();
    tabPressed = false;
    resetTest();
  } else {
    tabPressed = false;
  }
});

typingInput.addEventListener("focus", () => typingCard.classList.remove("is-blurred"));
typingInput.addEventListener("blur", () => typingCard.classList.add("is-blurred"));
textDisplay.addEventListener("click", () => typingInput.focus());

restartBtn.addEventListener("click", resetTest);
tryAgainBtn.addEventListener("click", resetTest);
testModeSelect.addEventListener("change", switchMode);
durationSelect.addEventListener("change", resetTest);
punctuationToggle.addEventListener("change", resetTest);
numbersToggle.addEventListener("change", resetTest);
themeSelect.addEventListener("change", () => {
  document.body.dataset.theme = themeSelect.value;
  localStorage.setItem("typeMasterTheme", themeSelect.value);
});

document.addEventListener("DOMContentLoaded", () => {
  const savedTheme = localStorage.getItem("typeMasterTheme") || "serika";
  themeSelect.value = savedTheme;
  document.body.dataset.theme = savedTheme;
  resetTest();
});
