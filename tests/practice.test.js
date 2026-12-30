const test = require('node:test');
const assert = require('node:assert/strict');
const {compare, dayNumber, dailyMix, streak, newRecord, recordAttempt} = require('../static/js/practice');

test('scoring ignores casing, punctuation, spacing and Unicode composition', () => {
    assert.deepEqual(compare(" lets  meet at the cafe\u0301", 'Let’s meet at the café!'), {score: 100, tip: ''});
    assert.equal(compare('A MEDIUM please', 'A medium, please.').score, 100);
    assert.equal(compare('!!!', 'No.').score, 0);
    assert.equal(compare('train', 'trail').score, 80);
    assert.equal(compare('kitten', 'sitting').score, 57.1);
});

test('the first correction preserves the actual target spelling', () => {
    assert.equal(compare('I like tea', 'I like iced tea.').tip, 'Add “iced” after “like”.');
    assert.equal(compare('I really like tea', 'I like tea').tip, 'Leave out “really”.');
    assert.equal(compare('I live in Rome', 'I live in Paris.').tip, 'Try “Paris” instead of “Rome”.');
    assert.equal(compare('meet here', 'Let’s meet here').tip, 'Start with “Let’s”.');
    assert.equal(compare('I like', 'I like tea').tip, 'Add “tea” after “like”.');
});

test('the warm-up uses five different topics and changes at local midnight', () => {
    const sets = Array.from({length: 6}, (_, id) => Array.from({length: 8}, (_, i) => ({id, i})));
    const day = dayNumber(new Date(2026, 11, 31, 0, 0));
    const mix = dailyMix(sets, day);
    assert.equal(mix.length, 5);
    assert.equal(new Set(mix.map(item => item.id)).size, 5);
    assert.deepEqual(dailyMix(sets, dayNumber(new Date(2026, 11, 31, 23, 59))), mix);
    assert.equal(dayNumber(new Date(2027, 0, 1)), day + 1);
    assert.ok(dailyMix(sets, day + 1).every(item => !mix.includes(item)));
});

test('failed attempts affect average and review but do not advance or earn streaks', () => {
    const record = newRecord();
    const session = {scores: [], missed: []};
    assert.equal(recordAttempt(record, session, 50, 7), false);
    assert.equal(recordAttempt(record, session, 79.9, 7), false);
    assert.equal(streak(record.days, 7), 0);
    assert.deepEqual(session.missed, [0]);
    assert.equal(recordAttempt(record, session, 80, 8), true);
    assert.equal(recordAttempt(record, session, 100, 8), true);
    assert.deepEqual(session.scores, [80, 100]);
    assert.deepEqual(record.days, {8: 2});
    assert.equal(record.attempts, 4);
    assert.equal(record.points, 309.9);
});

test('a streak lasts through the next day and breaks after a full missed day', () => {
    const days = {4: 2, 6: 1, 7: 4};
    assert.equal(streak(days, 7), 2);
    assert.equal(streak(days, 8), 2);
    assert.equal(streak(days, 9), 0);
});
