'use strict';

/*
 * Quiz me (web v80, BACKLOG 97): recall practice from DSAI's own
 * active lessons. A keyword is blanked out of a lesson sentence;
 * "show answer" reveals it. Selection rotates deterministically
 * by day so it feels like spaced repetition, not random noise.
 * No model call; quiz state is local.
 */

const fs = require('node:fs');
const path = require('node:path');

const STOP = new Set((
  'the a an and or but of at by for with about into through after over ' +
  'is are was were be been have has had do does will would can could ' +
  'this that these those as to in on from not when then than user task'
).split(' '));

function quizPath(learningDir) {
  return path.join(learningDir, 'quiz.json');
}

function pickKeyword(text) {
  const words = String(text).match(/[A-Za-z][A-Za-z'-]{3,}/g) || [];
  const candidates = words.filter((w) => !STOP.has(w.toLowerCase()));
  if (!candidates.length) return null;
  // Longest meaningful word is usually the load-bearing one.
  return candidates.sort((a, b) => b.length - a.length)[0];
}

function makeQuiz(lessons, today = new Date()) {
  const usable = (lessons || []).filter((l) => l && typeof l.text === 'string' && pickKeyword(l.text));
  if (!usable.length) return null;
  const dayNumber = Math.floor(Date.UTC(
    today.getFullYear(), today.getMonth(), today.getDate()) / 86400000);
  const lesson = usable[dayNumber % usable.length];
  const keyword = pickKeyword(lesson.text);
  const question = lesson.text.replace(
    new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'), '_____');
  return { question, answer: keyword, lesson: lesson.text };
}

function saveQuiz(learningDir, quiz) {
  fs.mkdirSync(learningDir, { recursive: true });
  fs.writeFileSync(quizPath(learningDir), JSON.stringify(quiz, null, 2));
}

function loadQuiz(learningDir) {
  try {
    const parsed = JSON.parse(fs.readFileSync(quizPath(learningDir), 'utf8'));
    return parsed && typeof parsed.answer === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

function detectQuizRequest(text) {
  if (typeof text !== 'string' || text.length > 60) return null;
  const value = text.trim();
  if (/^(quiz me|quiz|test me)[.!?]?$/i.test(value)) return 'quiz';
  if (/^(show answer|reveal answer)[.!?]?$/i.test(value)) return 'answer';
  return null;
}

module.exports = { quizPath, pickKeyword, makeQuiz, saveQuiz, loadQuiz, detectQuizRequest };
