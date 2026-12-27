import { Router } from 'express';
import { query } from '../db.js';
const router = Router();
router.get('/', async (_req, res, next) => {
  try {
    const result = await query(
      `SELECT u.username, ROUND(MAX(t.net_wpm),1) AS best_wpm,
       ROUND(AVG(t.accuracy),1) AS average_accuracy, COUNT(t.id)::int AS tests
       FROM users u JOIN typing_tests t ON t.user_id=u.id
       GROUP BY u.id,u.username ORDER BY MAX(t.net_wpm) DESC LIMIT 20`);
    res.json({ leaders: result.rows });
  } catch (err) { next(err); }
});
export default router;
