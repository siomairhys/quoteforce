-- ========================================
-- API Key Generator SQL Script
-- ========================================
-- Instructions:
-- 1. Replace 'YOUR_USER_ID_HERE' with the actual user UUID from your database
-- 2. Replace 'Production API Key' with your desired key name
-- 3. Copy and paste this SQL into your database console
-- 4. The API key below is ready to use
-- ========================================

-- Generated API Key: qf_79852611290d2e632874540075e9de320753e4a10e8dd6d727040d837b81d4aa

INSERT INTO api_keys (id, user_id, name, key, is_active, created_at)
VALUES (
  gen_random_uuid(),
  'YOUR_USER_ID_HERE',
  'Production API Key',
  'qf_79852611290d2e632874540075e9de320753e4a10e8dd6d727040d837b81d4aa',
  true,
  NOW()
);

-- ========================================
-- To get your user ID, run this query first:
-- SELECT id, username, email FROM users;
-- ========================================
