-- Insert sample courses
INSERT INTO public.courses (course_code, course_name, department, credits, semester) VALUES
  ('CS101', 'Introduction to Programming', 'Computer Science', 4, 1),
  ('CS102', 'Data Structures', 'Computer Science', 4, 2),
  ('CS201', 'Database Management Systems', 'Computer Science', 4, 3),
  ('CS202', 'Operating Systems', 'Computer Science', 4, 4),
  ('CS301', 'Computer Networks', 'Computer Science', 4, 5),
  ('CS302', 'Software Engineering', 'Computer Science', 4, 6),
  ('EC101', 'Basic Electronics', 'Electronics', 4, 1),
  ('EC102', 'Digital Electronics', 'Electronics', 4, 2),
  ('ME101', 'Engineering Mechanics', 'Mechanical', 4, 1),
  ('ME102', 'Thermodynamics', 'Mechanical', 4, 2)
ON CONFLICT (course_code) DO NOTHING;

-- Note: Sample students and user data will be added after authentication is set up
-- This ensures proper user_id references from auth.users
