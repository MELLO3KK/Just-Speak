'use strict';

// Local calendar days, independent of daylight-saving changes.
const Practice = (() => {
    function dayNumber(date = new Date()) {
        return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
    }

    function dailyMix(sets, day) {
        const groups = Object.values(sets);
        return Array.from({length: 5}, (_, offset) => {
            const topic = (day + offset) % groups.length;
            const group = groups[topic];
            return group[(day + 3 * topic) % group.length];
        });
    }

    function clean(text) {
        return text.normalize()
            .replace(/[.,!?;:"“”()[\]{}…–—-]+/g, ' ')
            .trim().replace(/\s+/g, ' ');
    }

    function normalize(text) {
        return clean(text).toLowerCase().replace(/['’]/g, '').trim().replace(/ +/g, ' ');
    }

    function distance(a, b) {
        if (a.length < b.length) return distance(b, a);
        const row = Array.from({length: b.length + 1}, (_, i) => i);
        for (let i = 1; i <= a.length; i++) {
            let diagonal = row[0];
            row[0] = i;
            for (let j = 1; j <= b.length; j++) {
                const old = row[j];
                row[j] = Math.min(old + 1, row[j - 1] + 1, diagonal + (a[i - 1] !== b[j - 1]));
                diagonal = old;
            }
        }
        return row[b.length];
    }

    function compare(transcript, target) {
        const actual = normalize(transcript);
        const expected = normalize(target);
        if (actual === expected) return {score: 100, tip: ''};
        const a = Array.from(actual);
        const b = Array.from(expected);
        const length = Math.max(a.length, b.length);
        const score = Math.round((length - distance(a, b)) * 1000 / length) / 10;

        // Offer one actionable correction at a time, using the next word for context.
        const tokens = text => clean(text).split(' ').filter(word => normalize(word));
        const words = tokens(transcript);
        const goal = tokens(target);
        const same = (i, j) => words[i] && goal[j] && normalize(words[i]) === normalize(goal[j]);
        let i = 0;
        while (same(i, i)) i++;
        let tip;
        if (!words[i] || same(i, i + 1)) {
            tip = i ? 'Add “' + goal[i] + '” after “' + goal[i - 1] + '”.' : 'Start with “' + goal[i] + '”.';
        } else if (!goal[i] || same(i + 1, i)) {
            tip = 'Leave out “' + words[i] + '”.';
        } else {
            tip = 'Try “' + goal[i] + '” instead of “' + words[i] + '”.';
        }
        return {score, tip};
    }

    function streak(days, today) {
        let cursor = days[today] ? today : today - 1;
        const end = cursor;
        while (days[cursor]) cursor--;
        return end - cursor;
    }

    function newRecord() {
        return {days: {}, sessions: {}, recent: [], attempts: 0, points: 0, settings: {}};
    }

    function recordAttempt(record, session, score, day) {
        record.attempts++;
        record.points += score;
        const index = session.scores.length;
        if (score < 80) {
            if (!session.missed.includes(index)) session.missed.push(index);
            return false;
        }
        session.scores.push(score);
        record.days[day] = (record.days[day] || 0) + 1;
        return true;
    }

    return {dayNumber, dailyMix, compare, streak, newRecord, recordAttempt};
})();

if (typeof module !== 'undefined') module.exports = Practice;
