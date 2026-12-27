import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
const router = Router();

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const b = req.body;
    const duration = Number(b.durationSeconds), elapsed = Number(b.elapsedSeconds);
    const gross = Number(b.grossWpm), net = Number(b.netWpm), accuracy = Number(b.accuracy);
    const correct = Number(b.correctChars), incorrect = Number(b.incorrectChars), total = Number(b.totalChars);
    if (![15,30,60,120].includes(duration) || ![elapsed,gross,net,accuracy,correct,incorrect,total].every(Number.isFinite) ||
        elapsed <= 0 || elapsed > duration + 2 || gross < 0 || net < 0 || accuracy < 0 || accuracy > 100 ||
        correct < 0 || incorrect < 0 || total < 0 || total > 10000) {
      return res.status(400).json({ message: 'The submitted test result is invalid.' });
    }
    const result = await query(
      `INSERT INTO typing_tests(user_id,passage_id,duration_seconds,elapsed_seconds,gross_wpm,net_wpm,accuracy,correct_chars,incorrect_chars,total_chars)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING id, duration_seconds, elapsed_seconds, gross_wpm, net_wpm, accuracy, correct_chars, incorrect_chars, total_chars, created_at`,
      [req.user.id, b.passageId || null, duration, elapsed, gross, net, accuracy, correct, incorrect, total]
    );
    res.status(201).json({ result: result.rows[0] });
  } catch (err) { next(err); }
});

router.get('/history', requireAuth, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT id,duration_seconds,elapsed_seconds,gross_wpm,net_wpm,accuracy,correct_chars,incorrect_chars,total_chars,created_at
       FROM typing_tests WHERE user_id=$1 ORDER BY created_at DESC LIMIT 30`, [req.user.id]);
    res.json({ results: result.rows });
  } catch (err) { next(err); }
});

router.get('/summary', requireAuth, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT COUNT(*)::int AS tests, COALESCE(ROUND(AVG(net_wpm),1),0) AS average_wpm,
       COALESCE(ROUND(MAX(net_wpm),1),0) AS best_wpm, COALESCE(ROUND(AVG(accuracy),1),0) AS average_accuracy
       FROM typing_tests WHERE user_id=$1`, [req.user.id]);
    res.json({ summary: result.rows[0] });
  } catch (err) { next(err); }
});
export default router;
