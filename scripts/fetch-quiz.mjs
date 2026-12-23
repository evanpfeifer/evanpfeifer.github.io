// Fetches ten trivia questions from Open Trivia DB and writes quiz.json.
// Run weekly by .github/workflows/weekly-quiz.yml. Usage: node scripts/fetch-quiz.mjs [outfile]
import { writeFileSync } from "node:fs";

const out = process.argv[2] || "quiz.json";
const r = await fetch("https://opentdb.com/api.php?amount=10&type=multiple&encode=url3986");
if (!r.ok) throw new Error(`Open Trivia DB: HTTP ${r.status}`);
const j = await r.json();
if (j.response_code !== 0 || !j.results?.length) throw new Error(`Open Trivia DB response_code ${j.response_code}`);
const dec = decodeURIComponent;
const questions = j.results.map((q) => ({
  category: dec(q.category),
  difficulty: dec(q.difficulty),
  question: dec(q.question),
  correct: dec(q.correct_answer),
  wrong: q.incorrect_answers.map(dec)
}));
const now = new Date();
const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - ((now.getUTCDay() + 6) % 7)));
const week = monday.toISOString().slice(0, 10);
writeFileSync(out, JSON.stringify({ week, source: "Open Trivia DB", questions }, null, 2) + "\n");
console.log(`quiz for week of ${week}: ${questions.length} questions`);
