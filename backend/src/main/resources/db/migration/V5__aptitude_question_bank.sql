INSERT INTO questions (seed_key, type, topic_id, band, title, statement, options, correct_option, time_limit_sec)
SELECT bank.key, 'APTITUDE', topics.id, bank.band, bank.topic, bank.statement, bank.options, bank.answer, 90
FROM (VALUES
('apt-1', 'Quantitative Aptitude', 1, 'A carton contains 3 rows of 12 bottles. How many bottles are there?', '["38","36","35","40"]'::jsonb, 1),
('apt-2', 'Quantitative Aptitude', 2, 'An item originally costs ₹300. After a 20% discount, what is its price in rupees?', '["242","239","240","244"]'::jsonb, 2),
('apt-3', 'Quantitative Aptitude', 3, 'A worker completes a job in 9 days and another in 18 days. Working together at constant rates, how many days do they need?', '["8","5","10","6"]'::jsonb, 3),
('apt-4', 'Logical Reasoning', 1, 'Starting at 4, add 3 at each step. What is the fifth term?', '["16","18","15","20"]'::jsonb, 0),
('apt-5', 'Logical Reasoning', 2, 'In a queue someone is 4th from the front and 6th from the back. How many people are in the queue?', '["11","9","8","13"]'::jsonb, 1),
('apt-6', 'Logical Reasoning', 3, 'A sequence starts at 4. Each next term doubles the previous term and adds 1. What is the fourth term?', '["41","38","39","43"]'::jsonb, 2),
('apt-7', 'Quantitative Aptitude', 1, 'A carton contains 5 rows of 12 bottles. How many bottles are there?', '["62","59","64","60"]'::jsonb, 3),
('apt-8', 'Quantitative Aptitude', 2, 'An item originally costs ₹500. After a 20% discount, what is its price in rupees?', '["400","402","399","404"]'::jsonb, 0),
('apt-9', 'Quantitative Aptitude', 3, 'A worker completes a job in 15 days and another in 30 days. Working together at constant rates, how many days do they need?', '["12","10","9","14"]'::jsonb, 1),
('apt-10', 'Logical Reasoning', 1, 'Starting at 6, add 3 at each step. What is the fifth term?', '["20","17","18","22"]'::jsonb, 2),
('apt-11', 'Logical Reasoning', 2, 'In a queue someone is 6th from the front and 8th from the back. How many people are in the queue?', '["15","12","17","13"]'::jsonb, 3),
('apt-12', 'Logical Reasoning', 3, 'A sequence starts at 6. Each next term doubles the previous term and adds 1. What is the fourth term?', '["55","57","54","59"]'::jsonb, 0),
('apt-13', 'Quantitative Aptitude', 1, 'A carton contains 7 rows of 12 bottles. How many bottles are there?', '["86","84","83","88"]'::jsonb, 1),
('apt-14', 'Quantitative Aptitude', 2, 'An item originally costs ₹700. After a 20% discount, what is its price in rupees?', '["562","559","560","564"]'::jsonb, 2),
('apt-15', 'Quantitative Aptitude', 3, 'A worker completes a job in 21 days and another in 42 days. Working together at constant rates, how many days do they need?', '["16","13","18","14"]'::jsonb, 3),
('apt-16', 'Logical Reasoning', 1, 'Starting at 8, add 3 at each step. What is the fifth term?', '["20","22","19","24"]'::jsonb, 0),
('apt-17', 'Logical Reasoning', 2, 'In a queue someone is 8th from the front and 10th from the back. How many people are in the queue?', '["19","17","16","21"]'::jsonb, 1),
('apt-18', 'Logical Reasoning', 3, 'A sequence starts at 8. Each next term doubles the previous term and adds 1. What is the fourth term?', '["73","70","71","75"]'::jsonb, 2),
('apt-19', 'Quantitative Aptitude', 1, 'A carton contains 9 rows of 12 bottles. How many bottles are there?', '["110","107","112","108"]'::jsonb, 3),
('apt-20', 'Quantitative Aptitude', 2, 'An item originally costs ₹900. After a 20% discount, what is its price in rupees?', '["720","722","719","724"]'::jsonb, 0),
('apt-21', 'Quantitative Aptitude', 3, 'A worker completes a job in 27 days and another in 54 days. Working together at constant rates, how many days do they need?', '["20","18","17","22"]'::jsonb, 1),
('apt-22', 'Logical Reasoning', 1, 'Starting at 10, add 3 at each step. What is the fifth term?', '["24","21","22","26"]'::jsonb, 2),
('apt-23', 'Logical Reasoning', 2, 'In a queue someone is 10th from the front and 12th from the back. How many people are in the queue?', '["23","20","25","21"]'::jsonb, 3),
('apt-24', 'Logical Reasoning', 3, 'A sequence starts at 10. Each next term doubles the previous term and adds 1. What is the fourth term?', '["87","89","86","91"]'::jsonb, 0)
) AS bank(key, topic, band, statement, options, answer)
JOIN topics ON topics.name = bank.topic;
