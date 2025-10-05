-- Add INSERT policies for students table to allow advisors to upload students

-- Faculty advisors can insert students assigned to them
CREATE POLICY "Faculty advisors can insert their students" ON public.students
  FOR INSERT WITH CHECK (
    faculty_advisor_id = auth.uid()
  );

-- Academic advisors can insert students assigned to them
CREATE POLICY "Academic advisors can insert their students" ON public.students
  FOR INSERT WITH CHECK (
    academic_advisor_id = auth.uid()
  );

-- HOD can insert students in their department
CREATE POLICY "HOD can insert department students" ON public.students
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() 
      AND users.role = 'hod' 
      AND users.department = students.department
    )
  );

-- Admin can insert any students
CREATE POLICY "Admin can insert all students" ON public.students
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  );
