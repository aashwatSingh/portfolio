import { expect, test } from 'vitest';
import data from '@/data/linecheck.json';
import { type Attempt, type Page, type Question, verify } from '@/lib/linecheck';
import cases from '../fixtures/linecheck.json';

const questions = data.questions as Question[];
const pages = data.pages as unknown as Record<string, Page[]>;

test(`gives the Python verifier's verdict, check by check, on ${cases.length} attempts`, () => {
  for (const c of cases) {
    const question = questions.find((q) => q.id === c.question)!;
    const verdict = verify(question, c as Attempt, pages[question.client]);
    const got = { status: verdict.status, checks: verdict.checks.map((k) => [k.name, k.ok, k.detail, k.citation]) };
    expect(got, JSON.stringify([c.question, c.answer, c.citations])).toEqual(c.expected);
  }
});

test('the scripted run catches 13 of 13 wrong numbers and answers 4 of 5 questions', () => {
  let wrong = 0;
  let caught = 0;
  let answered = 0;
  for (const q of questions) {
    const attempts = (data.attempts as Record<string, Attempt[]>)[q.id];
    const verdicts = attempts.map((a) => verify(q, a, pages[q.client]).status);
    attempts.forEach((a, i) => {
      if (a.answer !== q.gold) {
        wrong += 1;
        caught += Number(verdicts[i] === 'reject');
      }
    });
    answered += Number(verdicts.includes('accept'));
  }
  expect([wrong, caught, answered]).toEqual([13, 13, 4]);
});
