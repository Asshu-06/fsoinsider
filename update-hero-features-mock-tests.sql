-- Update hero_features to include Mock Tests
UPDATE website_settings
SET hero_features = '["Study Material", "Mock Tests", "Exam Updates", "Syllabus & Exam Pattern", "FSSAI Updates"]'::jsonb
WHERE id = (SELECT id FROM website_settings LIMIT 1);
