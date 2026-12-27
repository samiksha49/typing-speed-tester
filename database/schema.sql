CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(30) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS passages (
  id SERIAL PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  difficulty VARCHAR(10) NOT NULL CHECK (difficulty IN ('easy','medium','hard')),
  content TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS typing_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  passage_id INTEGER REFERENCES passages(id) ON DELETE SET NULL,
  duration_seconds INTEGER NOT NULL CHECK (duration_seconds IN (15,30,60,120)),
  elapsed_seconds NUMERIC(7,2) NOT NULL,
  gross_wpm NUMERIC(7,2) NOT NULL,
  net_wpm NUMERIC(7,2) NOT NULL,
  accuracy NUMERIC(5,2) NOT NULL,
  correct_chars INTEGER NOT NULL,
  incorrect_chars INTEGER NOT NULL,
  total_chars INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_typing_tests_user_date ON typing_tests(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_typing_tests_net_wpm ON typing_tests(net_wpm DESC);

INSERT INTO passages (title, difficulty, content)
SELECT v.title, v.difficulty, v.content
FROM (VALUES
 ('A Calm Morning','easy','A calm morning gives us time to plan the day. A little practice every day can build a useful skill. Stay focused, take a breath, and keep moving forward.'),
 ('Small Daily Habits','easy','Small daily habits can lead to great results. Read a page, learn a word, and practice with care. Progress takes time, but every step matters.'),
 ('The Power of Practice','medium','Consistent practice is more valuable than a single burst of effort. Set a clear goal, measure your progress, and learn from each mistake.'),
 ('Digital Productivity','medium','Digital tools help people organize information, collaborate with teams, and complete tasks efficiently. Good habits make technology more useful.'),
 ('Technology and Learning','hard','Technology continues to reshape how communities communicate, collaborate, and solve complex problems. Thoughtful experimentation, reliable feedback, and disciplined practice encourage meaningful improvement.')
) AS v(title,difficulty,content)
WHERE NOT EXISTS (SELECT 1 FROM passages);
