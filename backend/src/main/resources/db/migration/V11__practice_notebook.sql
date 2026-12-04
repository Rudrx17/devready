ALTER TABLE questions ADD COLUMN skill TEXT, ADD COLUMN worked_solution TEXT;

UPDATE questions q SET skill = m.skill, worked_solution = m.solution
FROM (VALUES
    ('apt-2', 'Percentages', 'A 20% discount leaves 80% of the price. Multiply ₹300 by 0.8 to get ₹240.'),
    ('apt-3', 'Work rates', 'In 18 days the first worker completes two jobs and the second completes one. Together they complete three jobs in 18 days, so one job takes 6 days.'),
    ('apt-5', 'Queue positions', 'Add the two positions and subtract the person counted twice: 4 + 6 − 1 = 9.'),
    ('apt-8', 'Percentages', 'A 20% discount leaves 80% of the price. Multiply ₹500 by 0.8 to get ₹400.'),
    ('apt-9', 'Work rates', 'In 30 days the first worker completes two jobs and the second completes one. Together they complete three jobs in 30 days, so one job takes 10 days.'),
    ('apt-11', 'Queue positions', 'Add the two positions and subtract the person counted twice: 6 + 8 − 1 = 13.'),
    ('apt-14', 'Percentages', 'A 20% discount leaves 80% of the price. Multiply ₹700 by 0.8 to get ₹560.'),
    ('apt-15', 'Work rates', 'In 42 days the first worker completes two jobs and the second completes one. Together they complete three jobs in 42 days, so one job takes 14 days.'),
    ('apt-17', 'Queue positions', 'Add the two positions and subtract the person counted twice: 8 + 10 − 1 = 17.'),
    ('apt-20', 'Percentages', 'A 20% discount leaves 80% of the price. Multiply ₹900 by 0.8 to get ₹720.'),
    ('apt-21', 'Work rates', 'In 54 days the first worker completes two jobs and the second completes one. Together they complete three jobs in 54 days, so one job takes 18 days.'),
    ('apt-23', 'Queue positions', 'Add the two positions and subtract the person counted twice: 10 + 12 − 1 = 21.')
) AS m(seed_key,skill,solution) WHERE q.seed_key = m.seed_key;

-- Dedicated follow-ups never enter the timed assessment bank.
CREATE TABLE practice_prompts (
    id SERIAL PRIMARY KEY,
    skill TEXT NOT NULL,
    statement TEXT NOT NULL,
    options JSONB NOT NULL,
    correct_option SMALLINT NOT NULL,
    solution TEXT NOT NULL
);
INSERT INTO practice_prompts(skill,statement,options,correct_option,solution) VALUES
    ('Percentages', 'A club grows from 80 members to 100. What is the percentage increase?', '["20%","25%","80%","125%"]'::jsonb, 1, 'The gain is 20 members. Divide by the original 80: 20 / 80 × 100 = 25%.'),
    ('Percentages', 'After a 15% discount, a bag costs ₹680. What was the original price?', '["₹782","₹578","₹800","₹850"]'::jsonb, 2, '₹680 represents 85% of the original price. Divide 680 by 0.85 to get ₹800.'),
    ('Percentages', 'A price rises by 10% and then falls by 10%. What is the overall change?', '["1% decrease","No change","2% decrease","1% increase"]'::jsonb, 0, 'Starting at ₹100 gives ₹110 after the rise and ₹99 after the fall. The loss is ₹1 out of ₹100.'),
    ('Work rates', 'A pipe fills a tank in 6 hours. A drain empties a full tank in 12 hours. How long to fill an empty tank with both open?', '["4 hours","6 hours","9 hours","12 hours"]'::jsonb, 3, 'Net rate = 1/6 − 1/12 = 1/12 of a tank per hour. Filling one tank takes 12 hours.'),
    ('Work rates', 'A team finishes a job in 8 days. How much of the job remains after 3 days at the same rate?', '["3/8","5/8","5/3","1/8"]'::jsonb, 1, 'Three days complete 3/8 of the work. Subtracting from one whole job leaves 5/8.'),
    ('Work rates', 'A and B together finish a task in 4 hours. A alone needs 12 hours. How long would B need alone?', '["3 hours","8 hours","6 hours","16 hours"]'::jsonb, 2, 'B completes 1/4 − 1/12 = 1/6 of the task per hour, so B needs 6 hours.'),
    ('Queue positions', 'In a line of 28 people, Mira is ninth from the front. What is her position from the back?', '["19th","20th","21st","18th"]'::jsonb, 1, 'There are 28 − 9 = 19 people behind Mira. Count Mira as well to get 20th from the back.'),
    ('Queue positions', 'Arun is sixth from the front and Bela is fifteenth from the front. How many people stand strictly between them?', '["8","9","10","7"]'::jsonb, 0, 'Positions 7 through 14 are between them: 15 − 6 − 1 = 8.'),
    ('Queue positions', 'In a queue of 20, Ravi is fourth from the front. He swaps with the person fifth from the back. What is Ravi’s new position from the front?', '["14th","15th","17th","16th"]'::jsonb, 3, 'Fifth from the back is 20 − 5 + 1 = 16th from the front. Ravi takes that position.');

CREATE TABLE practice_attempts (
    id BIGSERIAL PRIMARY KEY,
    submission_id BIGINT NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    prompt_id INT REFERENCES practice_prompts(id),
    selected_option SMALLINT,
    correct BOOLEAN,
    opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    answered_at TIMESTAMPTZ,
    CHECK ((answered_at IS NULL AND selected_option IS NULL AND correct IS NULL)
        OR (answered_at IS NOT NULL AND selected_option IS NOT NULL AND correct IS NOT NULL))
);
CREATE INDEX practice_origin ON practice_attempts(submission_id,id);
CREATE UNIQUE INDEX practice_open ON practice_attempts(submission_id) WHERE answered_at IS NULL;
