import { Router } from 'express';
import { query } from '../db.js';
const router = Router();
router.get('/', async (req, res, next) => {
  try {
    const difficulty = ['easy','medium','hard'].includes(req.query.difficulty) ? req.query.difficulty : 'easy';
    const result = await query('SELECT id,title,difficulty,content FROM passages WHERE difficulty=$1 ORDER BY RANDOM() LIMIT 1', [difficulty]);
    res.json({ passage: result.rows[0] || null });
  } catch (err) { next(err); }
});
export default router;
