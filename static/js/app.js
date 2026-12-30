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
        ['Do you need any help?', 'Could you tell me what time breakfast starts?']
    ],
    work: [
        ['How is the project going?', 'We are on track to finish by Friday.'],
        ['Can we meet tomorrow?', 'Would ten in the morning work for you?'],
        ['What are you working on?', 'I am preparing the sales report.'],
        ['Can you send me the slides?', 'I will email them after the meeting.'],
        ['Do you have any questions?', 'Could you explain the last point again?'],
        ['How was your presentation?', 'It went well and we got some useful feedback.'],
        ['Do you need a hand?', 'Could you check these numbers for me?'],
        ['When can we talk about the budget?', 'Let’s discuss it over lunch.']
    ],
    shopping: [
        ['Can I help you?', 'I am looking for a jacket.'],
        ['What size do you wear?', 'I wear a medium.'],
        ['What color would you like?', 'Do you have it in blue?'],
        ['Would you like to try it on?', 'Where are the fitting rooms?'],
        ['How does it fit?', 'It is a little big.'],
        ['Do you like this one?', 'Yes, I will take it.'],
        ['Do you need a bag?', 'No, thank you.'],
        ['Would you like a receipt?', 'Yes, please.']
    ],
    dining: [
        ['Do you have a booking?', 'We have a reservation for two under Lee.'],
        ['Where would you like to sit?', 'Could we have a table by the window?'],
        ['Can I get you some drinks?', 'We would like a bottle of sparkling water.'],
        ['Are you ready to order?', 'Could we have a few more minutes?'],
        ['What would you like to start with?', 'We will share the tomato soup.'],
        ['Have you decided on a main course?', 'I would like the grilled fish with rice.'],
        ['How is your meal?', 'It is delicious, thank you.'],
        ['Would you like to see the dessert menu?', 'Just the bill, please.']
    ]
};

const $ = selector => document.querySelector(selector);
const home = $('#import-section');
const practice = $('#practice-section');
const historyPage = $('#history');
const format = $('#format');
const storageKey = 'just-speak:v1';
const record = loadRecord();
const library = {};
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

let questions = [];
let index = 0;
let session;
let setId;
let today;
let typing = !Recognition || record.settings.typing === true;
let recognition = null;
let playback = null;

function loadRecord() {
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey));
        if (saved && saved.days && saved.sessions && saved.settings && Array.isArray(saved.recent)) return saved;
    } catch {
        $('#storage-warning').hidden = false;
    }
    return Practice.newRecord();
}

function save() {
    try {
        localStorage.setItem(storageKey, JSON.stringify(record));
    } catch {
        $('#storage-warning').hidden = false;
    }
}

for (const field of document.querySelectorAll('#settings input, #settings select')) {
    const key = field.type === 'checkbox' ? 'checked' : 'value';
    if (field.id in record.settings) field[key] = record.settings[field.id];
    field.addEventListener('change', () => {
        record.settings[field.id] = field[key];
        save();
    });
}

for (const button of document.querySelectorAll('[data-open]')) {
    button.onclick = () => {
        stopPlayback();
        cancelRecording();
        $('#import-status').textContent = '';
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
    const id = button.dataset.set;
    const items = starterSets[id].map(([question, answer]) => ({question, answer}));
    library[id] = items;
    button.querySelector('.count span:last-child').textContent = Math.ceil(items.length / 2) + ' min';
    button.onclick = () => startSession(button.querySelector('strong').textContent, items, id);
}

$('#level').onchange = event => {
    const level = event.target.value;
    for (const button of document.querySelectorAll('[data-set]')) {
        button.hidden = !!level && button.dataset.level !== level;
    }
};

function refreshLibrary() {
    today = Practice.dayNumber();
    for (const [id, saved] of Object.entries(record.sessions)) {
        const limit = id === 'daily' ? 5 : library[id]?.length;
        if (!limit || !Array.isArray(saved?.scores) || saved.scores.length >= limit ||
            !Array.isArray(saved.missed) || saved.missed.some(i => !Number.isInteger(i) || i < 0 || i >= limit) ||
            (id === 'daily' && saved.day !== today)) delete record.sessions[id];
    }
    const count = record.sessions.daily?.scores.length || 0;
    $('#daily-btn span').textContent = count ? 'Resume warm-up' :
        record.completedDay === today ? 'Practice again' : 'Start warm-up';
    $('#daily-description').textContent = count ? `${count} of 5 questions passed. Pick up where you left off.` :
        record.completedDay === today ? 'Warm-up complete! A fresh mix arrives tomorrow.' :
        'A fresh mix of 5 questions to get you speaking.';
    for (const button of document.querySelectorAll('[data-set]')) {
        const id = button.dataset.set;
        const passed = record.sessions[id]?.scores.length;
        const length = library[id].length;
        button.querySelector('.count span').textContent = passed ? `${passed}/${length} passed` : length + ' questions';
        button.classList.toggle('started', !!passed);
    }
    $('#streak span').textContent = Practice.streak(record.days, today) + ' day streak';
}

$('#daily-btn').onclick = () => {
    refreshLibrary();
    startSession('Daily warm-up', Practice.dailyMix(library, today), 'daily');
};

refreshLibrary();
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !home.hidden) refreshLibrary();
});

importButton.onclick = () => fileInput.click();
fileInput.onchange = () => {
    importFile(fileInput.files[0]);
    fileInput.value = '';
};
document.ondragover = event => {
    event.preventDefault();
    if (!home.hidden) (format.open ? format : home).classList.add('drag');
};
document.ondragleave = event => {
    if (!event.relatedTarget) clearDrag();
};
function clearDrag() {
    home.classList.remove('drag');
    format.classList.remove('drag');
}
document.ondrop = event => {
    event.preventDefault();
    clearDrag();
    if (!home.hidden && !$('dialog[open]:not(#format)')) importFile(event.dataTransfer.files[0]);
};

async function importFile(file) {
    if (!file || importButton.disabled) return;
    const status = format.open ? $('#import-status') : $('#drop-status');
    status.textContent = '';
    if (!file.name.toLowerCase().endsWith('.json')) {
        status.textContent = 'Choose a .json file with questions and answers.';
        return;
    }
    const data = new FormData();
    data.append('file', file);
    importButton.disabled = true;
    $('#import-btn span').textContent = 'Importing…';
    try {
        const response = await fetch('/api/import-json', {method: 'POST', body: data});
        const result = await response.json();
        if (home.hidden || (status.id === 'import-status' && !format.open)) return;
        if (!result.success || !result.data.length) {
            status.textContent = result.error || 'Add at least one question and answer.';
            return;
        }
        format.close();
        startSession(file.name.slice(0, -5) || 'Imported questions', result.data);
    } catch {
        status.textContent = 'Could not import this file. Check your connection and try again.';
    } finally {
        importButton.disabled = false;
        $('#import-btn span').textContent = 'Choose JSON file';
    }
}

function startSession(title, items, id = null) {
    questions = items;
    setId = id;
    $('#set-title').textContent = title;
    $('#drop-status').textContent = '';
    $('#import-status').textContent = '';
    $('progress').max = questions.length;
    home.hidden = true;
    practice.hidden = false;
    session = record.sessions[id] || {scores: [], missed: [], day: Practice.dayNumber()};
    index = session.scores.length;
    $('#exercise').hidden = false;
    $('#completion-section').hidden = true;
    displayQuestion();
}

function navigate(page) {
    stopPlayback();
    cancelRecording();
    practice.hidden = true;
    home.hidden = page !== home;
    historyPage.hidden = page !== historyPage;
    $('#library-btn').removeAttribute('aria-current');
    $('#history-btn').removeAttribute('aria-current');
    $(page === home ? '#library-btn' : '#history-btn').setAttribute('aria-current', 'page');
    refreshLibrary();
    if (page === historyPage) renderHistory();
    page.querySelector('h1').focus({preventScroll: true});
    window.scrollTo(0, 0);
}

for (const button of document.querySelectorAll('.home, .brand, #library-btn')) {
    button.onclick = event => {
        event.preventDefault();
        navigate(home);
    };
}
$('#history-btn').onclick = $('#streak').onclick = () => navigate(historyPage);

function appendText(parent, tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    parent.append(element);
    return element;
}

function dayLabel(day, options) {
    return new Date(day * 86400000).toLocaleDateString(undefined, {...options, timeZone: 'UTC'});
}

function renderHistory() {
    $('#days').textContent = Practice.streak(record.days, today);
    $('#total').textContent = Object.values(record.days).reduce((sum, count) => sum + count, 0);
    $('#average').textContent = record.attempts ? Math.round(record.points / record.attempts) + '%' : '—';
    const week = $('#week');
    week.replaceChildren();
    const counts = Array.from({length: 7}, (_, i) => record.days[today - 6 + i] || 0);
    const peak = Math.max(...counts, 1);
    counts.forEach((count, i) => {
        const column = appendText(week, 'div', count);
        const bar = appendText(column, 'i', '');
        bar.style.height = 4 + count * 72 / peak + 'px';
        appendText(column, 'span', dayLabel(today - 6 + i, {weekday: 'short'}));
    });
    const recent = $('#recent');
    recent.replaceChildren();
    if (!record.recent.length) appendText(recent, 'p', 'Finish a set to see your first session here.');
    for (const entry of record.recent) {
        const row = appendText(recent, 'div', '');
        appendText(row, 'strong', entry.name);
        appendText(row, 'span', dayLabel(entry.day, {month: 'short', day: 'numeric'}));
        appendText(row, 'strong', entry.average + '%');
    }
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
$('#restart-btn').onclick = () => {
    if (setId === 'daily') $('#daily-btn').click();
    else startSession($('#set-title').textContent, questions, setId);
};
$('#review-btn').onclick = () => startSession('Review', session.missed.map(i => questions[i]));
nextButton.onclick = () => {
    stopPlayback();
    if (++index < questions.length) {
        displayQuestion();
        return;
    }
    $('#exercise').hidden = true;
    $('#completion-section').hidden = false;
    $('#progress-text').textContent = `${index} of ${index} passed`;
    const missed = session.missed.length;
    $('#summary').textContent = `${session.average}% average on passing attempts. ${index - missed} of ${index} passed on the first try.`;
    $('#review-btn').hidden = !missed;
    $('#review-btn').textContent = `Review ${missed} ${missed === 1 ? 'question' : 'questions'}`;
    $('#completion-section h1').focus();
};

function renderControls() {
    const passed = session.scores.length > index;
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
    record.settings.typing = typing;
    save();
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
    const {score, tip} = Practice.compare(transcript, answer.textContent);
    const day = Practice.dayNumber();
    const passed = Practice.recordAttempt(record, session, score, day);
    const completed = session.scores.length;
    if (completed === questions.length) {
        session.average = Math.round(session.scores.reduce((sum, value) => sum + value, 0) * 10 / completed) / 10;
        const name = setId ? $('#set-title').textContent : $('#set-title').textContent === 'Review' ? 'Review' : 'Imported set';
        record.recent.unshift({name, day, average: session.average});
        record.recent.length = Math.min(10, record.recent.length);
        if (setId === 'daily') record.completedDay = session.day;
        delete record.sessions[setId];
    } else if (setId) {
        record.sessions[setId] = session;
    }
    save();
    $('#streak span').textContent = Practice.streak(record.days, day) + ' day streak';
    $('progress').value = completed;
    revealAnswer(true);
    $('#spoken-answer').textContent = transcript;
    $('#accuracy-score').textContent = score + '% accuracy';
    $('#accuracy-score').classList.toggle('pass', passed);
    $('#feedback-message').textContent = passed
        ? (tip ? 'You passed! ' + tip : 'Perfect match! Well done.')
        : tip + ' Aim for at least 80%.';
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
