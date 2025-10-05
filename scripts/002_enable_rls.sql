-- Enable Row Level Security on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_alerts ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can view their own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id);

-- RLS Policies for students table
-- Faculty advisors can view their assigned students
CREATE POLICY "Faculty advisors can view their students" ON public.students
  FOR SELECT USING (
    faculty_advisor_id = auth.uid() OR
    academic_advisor_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() AND users.role IN ('hod', 'admin')
    )
  );

-- HOD and Admin can view all students in their department
CREATE POLICY "HOD can view department students" ON public.students
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() 
      AND users.role = 'hod' 
      AND users.department = students.department
    )
  );

-- Admin can view all students
CREATE POLICY "Admin can view all students" ON public.students
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  );

-- Faculty advisors and academic advisors can update their students
CREATE POLICY "Advisors can update their students" ON public.students
  FOR UPDATE USING (
    faculty_advisor_id = auth.uid() OR
    academic_advisor_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() AND users.role IN ('hod', 'admin')
    )
  );

-- RLS Policies for courses table
CREATE POLICY "All authenticated users can view courses" ON public.courses
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "HOD and Admin can manage courses" ON public.courses
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() AND users.role IN ('hod', 'admin')
    )
  );

-- RLS Policies for student_courses table
CREATE POLICY "Users can view student course records" ON public.student_courses
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.students
      WHERE students.id = student_courses.student_id
      AND (
        students.faculty_advisor_id = auth.uid() OR
        students.academic_advisor_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM public.users
          WHERE users.id = auth.uid() AND users.role IN ('hod', 'admin')
        )
      )
    )
  );

-- RLS Policies for attendance_records table
CREATE POLICY "Users can view attendance records" ON public.attendance_records
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.students
      WHERE students.id = attendance_records.student_id
      AND (
        students.faculty_advisor_id = auth.uid() OR
        students.academic_advisor_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM public.users
          WHERE users.id = auth.uid() AND users.role IN ('hod', 'admin')
        )
      )
    )
  );

-- RLS Policies for academic_alerts table
CREATE POLICY "Users can view relevant alerts" ON public.academic_alerts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.students
      WHERE students.id = academic_alerts.student_id
      AND (
        students.faculty_advisor_id = auth.uid() OR
        students.academic_advisor_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM public.users
          WHERE users.id = auth.uid() AND users.role IN ('hod', 'admin')
        )
      )
    )
  );

CREATE POLICY "Users can create alerts" ON public.academic_alerts
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update alerts they created" ON public.academic_alerts
  FOR UPDATE USING (auth.uid() = created_by);
