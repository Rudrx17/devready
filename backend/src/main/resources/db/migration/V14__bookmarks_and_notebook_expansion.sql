CREATE TABLE question_bookmarks (
    user_id     BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    question_id BIGINT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    note        TEXT NOT NULL DEFAULT '',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, question_id)
);

CREATE INDEX idx_bookmarks_user ON question_bookmarks (user_id, updated_at DESC);

-- Expand Practice Notebook coverage to the remaining 21 aptitude questions (33/33 total).
UPDATE questions q SET skill = m.skill, worked_solution = m.solution
FROM (VALUES
    ('apt-1', 'Multiplication basics', 'Multiply the number of rows by bottles per row: 3 × 12 = 36.'),
    ('apt-7', 'Multiplication basics', 'Multiply the number of rows by bottles per row: 5 × 12 = 60.'),
    ('apt-13', 'Multiplication basics', 'Multiply the number of rows by bottles per row: 7 × 12 = 84.'),
    ('apt-19', 'Multiplication basics', 'Multiply the number of rows by bottles per row: 9 × 12 = 108.'),
    ('apt-4', 'Arithmetic patterns', 'Starting at 4 and adding 3 four times gives 4 + 4 × 3 = 16.'),
    ('apt-10', 'Arithmetic patterns', 'Starting at 6 and adding 3 four times gives 6 + 4 × 3 = 18.'),
    ('apt-16', 'Arithmetic patterns', 'Starting at 8 and adding 3 four times gives 8 + 4 × 3 = 20.'),
    ('apt-22', 'Arithmetic patterns', 'Starting at 10 and adding 3 four times gives 10 + 4 × 3 = 22.'),
    ('apt-6', 'Doubling sequences', 'Compute step by step: 4 → 9 → 19 → 39 (each term is 2 × previous + 1).'),
    ('apt-12', 'Doubling sequences', 'Compute step by step: 6 → 13 → 27 → 55 (each term is 2 × previous + 1).'),
    ('apt-18', 'Doubling sequences', 'Compute step by step: 8 → 17 → 35 → 71 (each term is 2 × previous + 1).'),
    ('apt-24', 'Doubling sequences', 'Compute step by step: 10 → 21 → 43 → 87 (each term is 2 × previous + 1).'),
    ('verbal-1', 'Vocabulary & grammar', 'Concise means giving information clearly and in few words, so brief is closest in meaning.'),
    ('verbal-2', 'Vocabulary & grammar', 'Temporary means lasting only a limited time; its opposite is permanent.'),
    ('verbal-3', 'Vocabulary & grammar', 'The subject is "Each" (singular), so the singular verb "contains" is required.'),
    ('verbal-4', 'Vocabulary & grammar', '"The list" is singular despite the plural modifier "of changes", so "The list of changes is ready." agrees.'),
    ('verbal-5', 'Vocabulary & grammar', 'If approval is necessary for release, a release cannot happen without it — it requires approval.'),
    ('verbal-6', 'Vocabulary & grammar', 'To mitigate means to make something less severe or painful, so the patch reduced the delay.'),
    ('verbal-7', 'Logical deduction', '"Only reviewed reports are published" guarantees every published report has been reviewed, without guaranteeing every reviewed report is published.'),
    ('verbal-8', 'Logical deduction', 'Converse error: the statement guarantees expansion if the trial succeeds, not that expansion can only happen after a successful trial.'),
    ('verbal-9', 'Logical deduction', 'Average time can drop when most users become faster even if one outlier experiences a longer wait.')
) AS m(seed_key, skill, solution)
WHERE q.seed_key = m.seed_key;

INSERT INTO practice_prompts(skill, statement, options, correct_option, solution) VALUES
    ('Multiplication basics', 'A tray holds 6 rows of 14 cups. How many cups are on the tray?', '["78","84","86","92"]'::jsonb, 1, 'Split 6 × 14 into 6 × 10 + 6 × 4 = 60 + 24 = 84.'),
    ('Multiplication basics', 'A box packs 8 layers of 15 notebooks. How many notebooks are inside?', '["110","115","120","128"]'::jsonb, 2, '8 × 15 = 4 × 30 = 120.'),
    ('Multiplication basics', 'There are 4 shelves with 18 books each. How many books are there in total?', '["72","64","68","76"]'::jsonb, 0, '4 × 18 = 4 × 10 + 4 × 8 = 40 + 32 = 72.'),
    ('Arithmetic patterns', 'Starting at 5, add 4 at each step. What is the fifth term?', '["17","21","25","20"]'::jsonb, 1, 'There are 4 jumps from term 1 to term 5: 5 + 4 × 4 = 21.'),
    ('Arithmetic patterns', 'Starting at 20, subtract 3 at each step. What is the fourth term?', '["8","14","11","12"]'::jsonb, 2, 'Three jumps down by 3 gives 20 − 3 × 3 = 11.'),
    ('Arithmetic patterns', 'What is the sixth term of the sequence 2, 7, 12, 17, …?', '["27","22","25","32"]'::jsonb, 0, 'The step is +5. Term 6 = 2 + 5 × 5 = 27.'),
    ('Doubling sequences', 'A sequence starts at 3. Each next term doubles the previous term and adds 1. What is the fourth term?', '["27","29","31","33"]'::jsonb, 2, '3 → 7 → 15 → 31.'),
    ('Doubling sequences', 'A sequence starts at 5. Each next term doubles the previous term and subtracts 1. What is the fourth term?', '["33","35","31","39"]'::jsonb, 0, '5 → 9 → 17 → 33.'),
    ('Doubling sequences', 'A sequence starts at 2. Each next term doubles the previous term and adds 2. What is the fourth term?', '["28","30","32","34"]'::jsonb, 1, '2 → 6 → 14 → 30.'),
    ('Vocabulary & grammar', 'Choose the word closest in meaning to ambiguous.', '["unclear","certain","brief","rapid"]'::jsonb, 0, 'Ambiguous means open to more than one interpretation or unclear.'),
    ('Vocabulary & grammar', 'Complete the sentence. Neither the manager nor the developers ___ notified.', '["was","were","is","has been"]'::jsonb, 1, 'With "neither…nor", the verb agrees with the nearer subject ("developers", plural), so "were".'),
    ('Vocabulary & grammar', 'Which word is the opposite of scarce?', '["fragile","narrow","abundant","optional"]'::jsonb, 2, 'Scarce means in short supply; its opposite is abundant.'),
    ('Logical deduction', 'All laptops in Lab A have SSDs. Device X does not have an SSD. What follows?', '["Device X is not in Lab A.","Device X is broken.","Some laptops lack SSDs.","Device X is in Lab B."]'::jsonb, 0, 'By contrapositive, lacking an SSD rules out being a laptop in Lab A.'),
    ('Logical deduction', 'No interns have admin keys. Maya has an admin key. What follows?', '["Maya is an intern.","Maya wrote the key system.","Maya is not an intern.","All employees have admin keys."]'::jsonb, 2, 'Since no intern holds an admin key, Maya cannot be an intern.'),
    ('Logical deduction', 'Median response time improved while average response time worsened. Which explanation fits?', '["Every request slowed down.","A small number of very slow requests pulled up the average.","The median cannot improve.","Response times are always equal."]'::jsonb, 1, 'Extreme slow outliers inflate the mean without necessarily raising the median.');
