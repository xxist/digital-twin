-- Conversation sessions
CREATE TABLE sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  visitor_id TEXT,
  started_at TIMESTAMPTZ DEFAULT now(),
  ended_at TIMESTAMPTZ,
  message_count INT DEFAULT 0,
  jd_analyzed BOOLEAN DEFAULT false,
  referrer TEXT,
  user_agent TEXT,
  device_type TEXT,
  visitor_name TEXT,
  visitor_email TEXT,
  company TEXT,
  hiring_role TEXT
);

-- Migration for existing databases:
-- ALTER TABLE sessions ADD COLUMN IF NOT EXISTS visitor_name TEXT;
-- ALTER TABLE sessions ADD COLUMN IF NOT EXISTS visitor_email TEXT;
-- ALTER TABLE sessions ADD COLUMN IF NOT EXISTS company TEXT;
-- ALTER TABLE sessions ADD COLUMN IF NOT EXISTS hiring_role TEXT;

-- Chat messages
CREATE TABLE messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES sessions(id),
  role TEXT CHECK (role IN ('user', 'assistant')),
  content TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- JD analyses
CREATE TABLE jd_analyses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES sessions(id),
  job_description TEXT,
  fit_score INT,
  role_title TEXT,
  company TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS policies
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE jd_analyses ENABLE ROW LEVEL SECURITY;

-- Anon can't read anything directly
CREATE POLICY "No anon read" ON sessions FOR SELECT USING (false);
CREATE POLICY "No anon read" ON messages FOR SELECT USING (false);
CREATE POLICY "No anon read" ON jd_analyses FOR SELECT USING (false);

-- Service key (bypasses RLS) handles all writes
