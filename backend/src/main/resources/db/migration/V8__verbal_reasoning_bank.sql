INSERT INTO questions(seed_key,type,topic_id,band,title,statement,options,correct_option,time_limit_sec)
SELECT b.key,'APTITUDE',t.id,b.band,t.name,b.statement,b.options,b.answer,90
FROM (VALUES
('verbal-1', 1, 'Choose the word closest in meaning to concise.', '["brief","vague","formal","frequent"]'::jsonb, 0),
('verbal-2', 1, 'Which word is the opposite of temporary?', '["repeated","permanent","careful","sudden"]'::jsonb, 1),
('verbal-3', 1, 'Complete the sentence. Each of the reports ___ a summary.', '["contain","containing","contains","have contained"]'::jsonb, 2),
('verbal-4', 2, 'Choose the sentence with correct subject–verb agreement.', '["The list of changes are ready.","The lists of changes is ready.","The changes in the list is ready.","The list of changes is ready."]'::jsonb, 3),
('verbal-5', 2, 'Choose the closest paraphrase of: Approval is necessary for release.', '["A release requires approval.","Approval guarantees a release.","Every approval triggers a release.","Release comes before approval."]'::jsonb, 0),
('verbal-6', 2, 'In the sentence ''The patch mitigated the delay'', what did the patch do?', '["Measured the delay","Reduced the delay","Caused the delay","Guaranteed zero delay"]'::jsonb, 1),
('verbal-7', 3, 'Only reviewed reports are published. Some reviewed reports contain errors. Which conclusion follows?', '["Some published reports contain errors.","All reviewed reports are published.","Every published report has been reviewed.","No published report contains an error."]'::jsonb, 2),
('verbal-8', 3, 'A team said: If the trial succeeds, we will expand. The team expanded. Which statement follows from these facts alone?', '["The trial necessarily succeeded.","The trial necessarily failed.","The team never made a commitment.","Expansion alone does not establish that the trial succeeded."]'::jsonb, 3),
('verbal-9', 3, 'The pilot reduced average wait time, yet the longest wait increased. Which interpretation fits both facts?', '["An improvement in the mean can coexist with a worse maximum.","Every participant waited less.","The mean cannot reflect a reduction.","The longest wait determines the mean."]'::jsonb, 0)
) AS b(key,band,statement,options,answer) JOIN topics t ON t.name='Verbal Reasoning';
