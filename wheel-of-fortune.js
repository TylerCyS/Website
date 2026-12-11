var QUESTIONS = [
    ["Who wrote Candide?", "Voltaire"],
    ["Who is the owner of the Candide's first home?", "Baron Thunder-ten-tronckh", "Baron Thunder ten tronckh"],
    ["Who is Candide in love with?", "Cunegonde"],
    ["In what region does the story begin?", "Westphalia"],
    ["What does Candide say we must cultivate?", "Our garden", "The garden", "Garden"],
    ["What city is struck by an earthquake shortly after Candide arrives?", "Lisbon"],
    ["What is the name of the Jewish merchant who holds control over Cunegonde?", "Don Issachar", "Issachar"],
    ["What philospher does Pangloss represent", "Leibniz", "Gottfried Wilhelm Leibniz"],
    ["What disease does the old woman catch in Algiers?", "Plague", "The plague"],
    ["Which army recruits Candide after he leaves the castle?", "Bulgarians", "The Bulgarians", "Bulgarian army", "The Bulgarian army", "Bulgar army", "Bulgars", "The Bulgar army", "The Bulgars"],
    ["Who travels with Candide to Eldorado?", "Cacambo"],
    ["What philisophical view was Martin accused of being?", "Manichean", "Manichaeism"],
    ["What animals carry Candide's treasure out of El Dorado?", "Sheep", "Red sheep", "The red sheep"],
    ["Who does the old woman say her father was?", "Pope Urban X", "Urban X", "Pope Urban the Tenth", "Pope Urban 10", "Urban 10"],
    ["Who gives the disease to Pangloss before Candide finds him in Holland?", "Paquette"],      
    ["Which pessimistic scholar travels with Candide?", "Martin"],
    ["What religious order is Cunegonde's brother a part of?", "Jesuits"],
    ["Who takes care of Candide after he is whipped in Lisbon?", "The old woman", "Old woman"],
    ["How many former kings dine with Candide and Martin in Venice?", "Six", "6", "Six kings", "6 kings"],
    ["What Christian denomination does Jacques belong to?", "Anabaptists", "The Anabaptists", "Anabaptist", "Anabaptism"],
];
var alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
var configuredQuestions = QUESTIONS.map(([prompt, ...answers]) => ({
    prompt: prompt.trim().toUpperCase(),
    answers: answers.map(standardize).filter(Boolean)
}));
const incompleteSlot = configuredQuestions.findIndex(({ prompt, answers }) => Boolean(prompt) !== Boolean(answers.length));
const questions = incompleteSlot === -1 ? configuredQuestions.filter(({ prompt }) => prompt) : [];
const values = [100, 150, 200, 250, 300, 350, 400, 500];
const colors = ["#cfe4ff", "#ffe1b0", "#bde9db", "#f9cfe0"];
const bonus = 200;
const scores = [0, 0];
const guessed = new Set();
const letterButtons = [];
const scoreboard = document.getElementById("scoreboard");
const roundLabel = document.getElementById("round");
const board = document.getElementById("board");
const wheel = document.getElementById("wheel");
const keyboard = document.getElementById("keyboard");
const status = document.getElementById("status");
const spinButton = document.getElementById("spin");
const passButton = document.getElementById("pass");
const answerForm = document.getElementById("answer-form");
const answerInput = document.getElementById("answer");
const submitAnswer = document.getElementById("submit-answer");
const nextButton = document.getElementById("next");

var round = 0;
var team = 0;
var rotation = 0;
var points = 0;
var solvePoints = 0;
var phase = "spin";

function noAccents(value) {
    return value.normalize("NFD").replace(/\p{M}/gu, "");
}

function standardize(value) {
    return noAccents(value.toLowerCase())
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function drawWheel() {
    var context = wheel.getContext("2d");
    var slice = 2 * Math.PI / values.length;
    context.translate(120, 120);

    values.forEach((value, index) => {
    var center = index * slice - Math.PI / 2;
    context.beginPath();
    context.moveTo(0, 0);
    context.arc(0, 0, 118, center - slice / 2, center + slice / 2);
    context.closePath();
    context.fillStyle = colors[index % colors.length];
    context.fill();
    context.strokeStyle = "#172133";
    context.stroke();
    context.fillStyle = "#172133";
    context.font = "bold 18px sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(value, 80 * Math.cos(center), 80 * Math.sin(center));
    });
}

function allLettersVisible() {
    return [...noAccents(questions[round].prompt)].every(letter => !alphabet.includes(letter) || guessed.has(letter));
}

function render() {
    scoreboard.replaceChildren();
    scores.forEach((score, index) => {
    var item = document.createElement("div");
    item.className = "score";
    item.classList.toggle("active", team === index && phase !== "done" && questions.length > 0);
    item.textContent = `Team ${index + 1}: ${score}`;
    scoreboard.append(item);
    });

    board.replaceChildren();
    if (questions.length) {
    roundLabel.textContent = `Question ${round + 1} of ${questions.length}`;
    for (var word of questions[round].prompt.split(/\s+/)) {
        var group = document.createElement("span");
        group.className = "word";
        for (const letter of word) {
        var tile = document.createElement("span");
        var key = noAccents(letter);
        var isLetter = alphabet.includes(key);
        tile.className = isLetter ? "tile" : "tile punctuation";
        tile.textContent = !isLetter || guessed.has(key) || phase === "complete" || phase === "done" ? letter : "";
        group.append(tile);
        }
        board.append(group);
    }
    }

    var active = questions.length > 0 && !["spinning", "complete", "done"].includes(phase);
    spinButton.disabled = !active || phase !== "spin" || allLettersVisible();
    passButton.disabled = !active;
    var canAnswer = active && phase === "spin" && (solvePoints > 0 || allLettersVisible());
    answerInput.disabled = !canAnswer;
    submitAnswer.disabled = !canAnswer;
    nextButton.disabled = phase !== "complete" && !(active && allLettersVisible());
    nextButton.textContent = round === questions.length - 1 ? "Finish game" : "Next question";
    for (var button of letterButtons) {
    var used = guessed.has(button.textContent);
    button.disabled = phase !== "pick" || used;
    button.classList.toggle("used", used);
    }
}

function passTurn(message = "") {
    team = 1 - team;
    solvePoints = 0;
    phase = "spin";
    answerInput.value = "";
    var instruction = allLettersVisible() ? "answer the question." : "spin to pick a letter.";
    status.textContent = `${message}Team ${team + 1}, ${instruction}`;
    render();
}

function guess(letter) {
    if (phase !== "pick" || guessed.has(letter)) return;
    guessed.add(letter);
    if (!noAccents(questions[round].prompt).includes(letter)) {
    passTurn(`No ${letter}. `);
    return;
    }

    solvePoints = points;
    phase = "spin";
    status.textContent = allLettersVisible()
    ? `Team ${team + 1}, answer the question.`
    : `Team ${team + 1}, try to solve or spin again.`;
    render();
}

spinButton.addEventListener("click", () => {
    var index = Math.floor(Math.random() * values.length);
    var target = (360 - index * 360 / values.length) % 360;
    rotation += 1080 + (target - rotation % 360 + 360) % 360;
    phase = "spinning";
    status.textContent = "Spinning…";
    wheel.style.transform = `rotate(${rotation}deg)`;
    render();

    window.setTimeout(() => {
    points = values[index];
    phase = "pick";
    status.textContent = `Team ${team + 1} spun ${points}. Pick a letter.`;
    render();
    }, 920);
});

passButton.addEventListener("click", () => passTurn());

answerForm.addEventListener("submit", event => {
    event.preventDefault();
    if (submitAnswer.disabled) return;

    var answer = standardize(answerInput.value);
    if (!answer) {
    status.textContent = `Team ${team + 1}, enter an answer.`;
    return;
    }
    if (!questions[round].answers.includes(answer)) {
    passTurn("Incorrect. ");
    return;
    }

    var earned = solvePoints + bonus;
    scores[team] += earned;
    phase = "complete";
    status.textContent = `Correct! Team ${team + 1} earned ${earned} points.`;
    render();
});

nextButton.addEventListener("click", () => {
    if (round < questions.length - 1) {
    round++;
    guessed.clear();
    passTurn();
    return;
    }

    phase = "done";
    var winner = scores[0] > scores[1] ? 1 : 2;
    status.textContent = scores[0] === scores[1] ? "Game over. It's a tie!" : `Game over. Team ${winner} wins!`;
    render();
});

for (const letter of alphabet) {
    var button = document.createElement("button");
    button.type = "button";
    button.textContent = letter;
    button.addEventListener("click", () => guess(letter));
    keyboard.append(button);
    letterButtons.push(button);
}

drawWheel();
if (questions.length) status.textContent = "Team 1, spin to pick a letter.";
render();