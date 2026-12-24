'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const quiz = require('./dsai-quiz');

test('quiz blanks the load-bearing keyword, rotates by day', () => {
  const lessons = [
    { text: 'Always verify playback before claiming a song is playing.' },
    { text: 'Keep answers brief when the user is in a hurry.' }
  ];
  const q = quiz.makeQuiz(lessons, new Date('2026-12-24T10:00:00'));
  assert.match(q.question, /_____/);
  assert.ok(!q.question.toLowerCase().includes(q.answer.toLowerCase()));
  assert.ok(lessons.some((l) => l.text === q.lesson));
  assert.equal(quiz.makeQuiz([], new Date()), null);
  assert.equal(quiz.detectQuizRequest('quiz me'), 'quiz');
  assert.equal(quiz.detectQuizRequest('show answer'), 'answer');
  assert.equal(quiz.detectQuizRequest('answer the question'), null);
});
