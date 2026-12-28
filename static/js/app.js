'use strict';

const starterSets = {
    everyday: [
        ['How are you today?', 'I am doing well, thank you.'],
        ['What is your name?', 'My name is Alex.'],
        ['Where are you from?', 'I am from Bangkok.'],
        ['What do you do for work?', 'I work at a school.'],
        ['How do you get to work?', 'I take the bus.'],
        ['What do you do after work?', 'I go for a walk.'],
        ['Do you have any pets?', 'I have a small dog.'],
        ['What kind of music do you like?', 'I like jazz.'],
        ['Are you free this weekend?', 'I am free on Saturday.'],
        ['When should we meet?', 'Let’s meet at noon.']
    ],
    cafe: [
        ['What can I get for you?', 'I would like a latte, please.'],
        ['What size would you like?', 'A medium, please.'],
        ['Would you like that hot or iced?', 'I would like it iced.'],
        ['What kind of milk would you like?', 'Oat milk, please.'],
        ['Can I get you anything to eat?', 'Could I have a croissant?'],
        ['Is that for here or to go?', 'For here, please.'],
        ['Can I have a name for the order?', 'My name is Sam.'],
        ['How would you like to pay?', 'Can I pay by card?']
    ],
    travel: [
        ['Where are you flying today?', 'I am flying to London.'],
        ['May I see your passport?', 'Here is my passport.'],
        ['Are you checking any bags?', 'I have one suitcase.'],
        ['Which seat would you prefer?', 'A window seat, please.'],
        ['Do you need directions?', 'Where is the train station?'],
        ['Where would you like to go?', 'To the city center, please.'],
        ['How many tickets do you need?', 'Two tickets, please.'],
        ['Do you have a reservation?', 'I booked a room online.'],
        ['How long are you staying?', 'I am staying for three nights.'],
        ['Do you need any help?', 'What time is breakfast?']
    ]
};

const $ = selector => document.querySelector(selector);
const home = $('#import-section');
const practice = $('#practice-section');
const importButton = $('#import-btn');
const fileInput = $('#json-file-input');
const question = $('#current-question');
const answer = $('#target-answer');
const listenQuestion = $('#listen-question-btn');
const listenAnswer = $('#listen-answer-btn');
const startButton = $('#start-speaking-btn');
const stopButton = $('#stop-btn');
const nextButton = $('#next-btn');
const hint = $('#hint');
const changeMode = $('#change-mode');
const form = $('#typed-form');
const typedAnswer = $('#typed-answer');
const results = $('#results-section');
const speechStatus = $('#speech-status');
const showAnswer = $('#show-answer');
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;
const passMark = 80;

let questions = [];
let index = 0;
let scores = [];
let typing = !Recognition;
let recognition = null;
let playback = null;

for (const button of document.querySelectorAll('[data-open]')) {
    button.onclick = () => {
        stopPlayback();
        cancelRecording();
        $('#' + button.dataset.open).showModal();
    };
}
for (const button of document.querySelectorAll('[data-close]')) {
    button.onclick = () => button.closest('dialog').close();
}

const example = JSON.stringify([{ question: 'Where do you live?', answer: 'I live in Bangkok.' }], null, 2);
$('#example').textContent = example;
$('#download').href = 'data:application/json;charset=utf-8,' + encodeURIComponent(example);

for (const button of document.querySelectorAll('[data-set]')) {
    const items = starterSets[button.dataset.set].map(([question, answer]) => ({question, answer}));
    button.querySelector('.count span').textContent = items.length + ' questions';
    button.onclick = () => startSession(button.querySelector('strong').textContent, items);
}

importButton.onclick = () => fileInput.click();
fileInput.onchange = () => {
    importFile(fileInput.files[0]);
    fileInput.value = '';
};
const hero = $('.hero');
hero.ondragover = event => {
    event.preventDefault();
    hero.classList.add('drag');
};
hero.ondragleave = event => {
    if (!hero.contains(event.relatedTarget)) hero.classList.remove('drag');
};
hero.ondrop = event => {
    event.preventDefault();
    hero.classList.remove('drag');
    importFile(event.dataTransfer.files[0]);
};

async function importFile(file) {
    if (!file || importButton.disabled) return;
    const status = $('#import-status');
    status.textContent = '';
    if (!file.name.toLowerCase().endsWith('.json')) {
        status.textContent = 'Choose a .json file. Select View format for an example.';
        return;
    }
    const data = new FormData();
    data.append('file', file);
    importButton.disabled = true;
    $('#import-btn span').textContent = 'Importing…';
    try {
        const response = await fetch('/api/import-json', {method: 'POST', body: data});
        const result = await response.json();
        if (home.hidden) return;
        if (!result.success || !result.data.length) {
            status.textContent = result.error || 'Add at least one question and answer.';
            return;
        }
        startSession(file.name.slice(0, -5) || 'Imported questions', result.data);
    } catch {
        status.textContent = 'Could not import this file. Check your connection and try again.';
    } finally {
        importButton.disabled = false;
        $('#import-btn span').textContent = 'Import JSON';
    }
}

function startSession(title, items) {
    questions = items;
    $('#set-title').textContent = title;
    $('#import-status').textContent = '';
    $('progress').max = questions.length;
    home.hidden = true;
    practice.hidden = false;
    restart();
}

function restart() {
    index = 0;
    scores = [];
    $('#exercise').hidden = false;
    $('#completion-section').hidden = true;
    displayQuestion();
}

for (const button of document.querySelectorAll('.home, .brand')) {
    button.onclick = event => {
        event.preventDefault();
        stopPlayback();
        cancelRecording();
        practice.hidden = true;
        home.hidden = false;
        home.querySelector('h1').focus({preventScroll: true});
        window.scrollTo(0, 0);
    };
}

function displayQuestion() {
    stopPlayback();
    $('#progress-text').textContent = `Question ${index + 1} of ${questions.length}`;
    $('progress').value = index;
    question.textContent = questions[index].question;
    answer.textContent = questions[index].answer;
    revealAnswer(showAnswer.checked);
    results.hidden = true;
    speechStatus.textContent = '';
    typedAnswer.value = '';
    renderControls();
    question.focus({preventScroll: true});
    window.scrollTo(0, 0);
    if ($('#auto-play').checked) play(listenQuestion, question.textContent);
}

function revealAnswer(visible) {
    $('#answer-row').hidden = !visible;
    $('#toggle-answer').textContent = visible ? 'Hide' : 'Show';
    $('#toggle-answer').setAttribute('aria-expanded', String(visible));
    if (!visible && playback === listenAnswer) stopPlayback();
}

$('#toggle-answer').onclick = () => revealAnswer($('#answer-row').hidden);
showAnswer.onchange = () => revealAnswer(showAnswer.checked);
$('#restart-btn').onclick = restart;
nextButton.onclick = () => {
    stopPlayback();
    if (++index < questions.length) {
        displayQuestion();
        return;
    }
    $('#exercise').hidden = true;
    $('#completion-section').hidden = false;
    $('#progress-text').textContent = `${index} of ${index} passed`;
    const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    $('#summary').textContent = `You averaged ${Math.round(average * 10) / 10}% accuracy on passing attempts.`;
    $('#completion-section h1').focus();
};

function renderControls() {
    const passed = scores.length > index;
    startButton.hidden = typing || passed || !!recognition;
    $('#start-speaking-btn span').textContent = results.hidden ? 'Start speaking' : 'Try again';
    stopButton.hidden = !recognition;
    nextButton.hidden = !passed;
    $('#next-btn span').textContent = index + 1 === questions.length ? 'Finish practice' : 'Next question';
    form.hidden = !typing || passed;
    $('#typed-form label').textContent = results.hidden ? 'Your answer' : 'Try again';
    changeMode.hidden = !Recognition || passed || !!recognition;
    changeMode.textContent = typing ? 'Use microphone' : 'Type instead';
    listenAnswer.disabled = listenQuestion.disabled = !synth || !!recognition;
    if (passed) hint.textContent = '';
    else if (!Recognition) hint.textContent = 'Voice input is unavailable in this browser. Try Chrome or Edge to speak.';
    else if (typing) hint.textContent = '';
    else if (recognition) hint.textContent = 'Starting microphone…';
    else if (window.matchMedia('(pointer: coarse)').matches) hint.textContent = 'Match 80% of the target answer to pass.';
    else hint.textContent = 'Press Space to speak · 80% accuracy to pass';
}

changeMode.onclick = () => {
    stopPlayback();
    typing = !typing;
    speechStatus.textContent = '';
    renderControls();
    (typing ? typedAnswer : startButton).focus();
};

form.onsubmit = event => {
    event.preventDefault();
    if (!typedAnswer.value.trim()) {
        speechStatus.textContent = 'Type an answer before checking it.';
        typedAnswer.focus();
        return;
    }
    grade(typedAnswer.value.trim());
};

function grade(transcript) {
    stopPlayback();
    speechStatus.textContent = '';
    const score = calculateAccuracy(transcript, answer.textContent);
    const passed = score >= passMark;
    if (passed) scores.push(score);
    $('progress').value = scores.length;
    revealAnswer(true);
    $('#spoken-answer').textContent = transcript;
    $('#accuracy-score').textContent = score + '% accuracy';
    $('#accuracy-score').classList.toggle('pass', passed);
    $('#feedback-message').textContent = passed
        ? 'You passed! Well done.'
        : 'Compare your answer with the target. Aim for at least 80%.';
    results.hidden = false;
    renderControls();
    if (passed) nextButton.focus();
    else if (typing) typedAnswer.select();
    else startButton.focus();
}

// A separate recognition session keeps late callbacks from changing another question.
function cancelRecording() {
    if (!recognition) return;
    const active = recognition;
    recognition = null;
    active.abort();
    renderControls();
}

function startRecording() {
    if (recognition || !Recognition || startButton.hidden) return;
    stopPlayback();
    speechStatus.textContent = '';
    results.hidden = true;
    stopButton.disabled = false;
    try {
        const active = new Recognition();
        recognition = active;
        active.lang = 'en-US';
        active.interimResults = true;
        active.continuous = false;
        let transcript = '';
        active.onstart = () => {
            if (recognition === active) hint.textContent = 'Listening… Press Space when you’re done.';
        };
        active.onresult = event => {
            if (recognition !== active) return;
            transcript = Array.from(event.results, result => result[0].transcript.trim()).join(' ').trim();
            hint.textContent = transcript || 'Listening…';
        };
        active.onerror = event => {
            if (recognition !== active) return;
            const messages = {
                'not-allowed': 'Allow microphone access in your browser settings or type your answer.',
                'service-not-allowed': 'Voice input is blocked. Check your browser settings or type your answer.',
                'audio-capture': 'No microphone was found. Connect one or type your answer.',
                'network': 'Voice input could not connect. Check your connection or type your answer.',
                'no-speech': 'No speech detected. Move closer to the microphone and try again.'
            };
            recordingError(messages[event.error] || 'Voice input failed. Try again or type your answer.');
        };
        active.onend = () => {
            if (recognition !== active) return;
            recognition = null;
            if (transcript) grade(transcript);
            else recordingError('No speech detected. Try speaking again.');
        };
        active.start();
        renderControls();
        stopButton.focus();
    } catch {
        recordingError('Could not start the microphone. Try again or type your answer.');
    }
}

function recordingError(message) {
    recognition = null;
    speechStatus.textContent = message;
    renderControls();
    startButton.focus();
}

startButton.onclick = startRecording;
stopButton.onclick = () => {
    if (!recognition || stopButton.disabled) return;
    stopButton.disabled = true;
    hint.textContent = 'Checking your answer…';
    recognition.stop();
};
document.addEventListener('keydown', event => {
    if (event.code !== 'Space' || event.altKey || event.ctrlKey || event.metaKey) return;
    if (practice.hidden || typing || $('#exercise').hidden || $('dialog[open]')) return;
    // Leave Space available for keyboard activation of other focused controls.
    if (event.target.closest('button, a, input, select, textarea') &&
        event.target !== startButton && event.target !== stopButton) return;
    if (startButton.hidden && stopButton.hidden) return;
    event.preventDefault();
    if (!event.repeat) (recognition ? stopButton : startButton).click();
});

function stopPlayback() {
    if (!playback) return;
    playback.setAttribute('aria-pressed', 'false');
    playback = null;
    synth.cancel();
}

function play(button, text) {
    const wasPlaying = playback === button;
    stopPlayback();
    if (wasPlaying || !synth || recognition) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = Number($('#speed').value);
    playback = button;
    button.setAttribute('aria-pressed', 'true');
    utterance.onend = utterance.onerror = event => {
        if (playback !== button) return;
        playback = null;
        button.setAttribute('aria-pressed', 'false');
        if (event.error) speechStatus.textContent = 'Audio playback failed. Check your browser’s voice settings.';
    };
    synth.speak(utterance);
}

listenQuestion.onclick = () => play(listenQuestion, question.textContent);
listenAnswer.onclick = () => play(listenAnswer, answer.textContent);
$('#auto-play').disabled = $('#speed').disabled = !synth;
window.addEventListener('pagehide', () => {
    stopPlayback();
    cancelRecording();
});

function calculateAccuracy(spoken, expected) {
    // Normalize strings
    const spokenNormalized = spoken.trim().toLowerCase();
    const expectedNormalized = expected.trim().toLowerCase();

    // Handle empty strings
    if (spokenNormalized.length === 0 && expectedNormalized.length === 0) {
        return 100.0;
    }

    // Calculate max length
    const maxLength = Math.max(spokenNormalized.length, expectedNormalized.length);

    if (maxLength === 0) {
        return 100.0;
    }

    // Calculate Levenshtein distance
    const distance = levenshteinDistance(spokenNormalized, expectedNormalized);

    // Calculate similarity percentage
    const similarity = ((maxLength - distance) / maxLength) * 100;

    // Round to one decimal place
    return Math.round(similarity * 10) / 10;
}

/**
 * Calculate Levenshtein distance between two strings
 */
function levenshteinDistance(s1, s2) {
    if (s1.length < s2.length) {
        return levenshteinDistance(s2, s1);
    }

    if (s2.length === 0) {
        return s1.length;
    }

    let previousRow = Array.from({ length: s2.length + 1 }, (_, i) => i);

    for (let i = 0; i < s1.length; i++) {
        const currentRow = [i + 1];

        for (let j = 0; j < s2.length; j++) {
            const insertions = previousRow[j + 1] + 1;
            const deletions = currentRow[j] + 1;
            const substitutions = previousRow[j] + (s1[i] !== s2[j] ? 1 : 0);

            currentRow.push(Math.min(insertions, deletions, substitutions));
        }

        previousRow = currentRow;
    }

    return previousRow[previousRow.length - 1];
}
