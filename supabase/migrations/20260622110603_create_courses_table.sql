CREATE TABLE courses (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  title TEXT NOT NULL,
  description TEXT,
  instructor TEXT,
  video_url TEXT,
  image_url TEXT,
  category TEXT,
  duration TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE courses ENABLE ROW LEVEL SECURITY;

-- Allow anon key to read, insert, delete courses
CREATE POLICY "anon_select" ON courses FOR SELECT TO anon USING (true);
CREATE POLICY "anon_insert" ON courses FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "anon_delete" ON courses FOR DELETE TO anon USING (true);
