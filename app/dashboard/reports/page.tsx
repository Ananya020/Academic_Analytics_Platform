"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Download, FileText, BarChart3, AlertCircle } from "lucide-react"
import * as XLSX from "xlsx"

export default function ReportsPage() {
  const [profile, setProfile] = useState<any>(null)
  const [students, setStudents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    async function loadData() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) return

      const { data: profileData } = await supabase.from("users").select("*").eq("id", user.id).single()

      setProfile(profileData)

      if (profileData) {
        let studentsQuery = supabase.from("students").select("*")

        if (profileData.role === "faculty_advisor") {
          studentsQuery = studentsQuery.eq("faculty_advisor_id", user.id)
        } else if (profileData.role === "academic_advisor") {
          studentsQuery = studentsQuery.eq("academic_advisor_id", user.id)
        } else if (profileData.role === "hod") {
          studentsQuery = studentsQuery.eq("department", profileData.department)
        }

        const { data: studentsData } = await studentsQuery
        setStudents(studentsData || [])
      }

      setLoading(false)
    }

    loadData()
  }, [])

  const exportFullReport = () => {
    const exportData = students.map((student) => ({
      "Roll Number": student.roll_number,
      Name: student.name,
      Email: student.email || "",
      Phone: student.phone || "",
      Department: student.department,
      Year: student.year,
      Section: student.section || "",
      CGPA: student.cgpa || "",
      "Attendance %": student.attendance_percentage || "",
      Backlogs: student.backlogs,
      Status: student.status,
    }))

    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Full Report")
    XLSX.writeFile(wb, `full_report_${new Date().toISOString().split("T")[0]}.xlsx`)
  }

  const exportLowAttendance = () => {
    const lowAttendanceStudents = students
      .filter((s) => s.attendance_percentage < 75)
      .map((student) => ({
        "Roll Number": student.roll_number,
        Name: student.name,
        Department: student.department,
        Year: student.year,
        "Attendance %": student.attendance_percentage,
        Status: student.attendance_percentage < 60 ? "Critical" : "Warning",
      }))

    const ws = XLSX.utils.json_to_sheet(lowAttendanceStudents)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Low Attendance")
    XLSX.writeFile(wb, `low_attendance_report_${new Date().toISOString().split("T")[0]}.xlsx`)
  }

  const exportBacklogs = () => {
    const backlogStudents = students
      .filter((s) => s.backlogs > 0)
      .map((student) => ({
        "Roll Number": student.roll_number,
        Name: student.name,
        Department: student.department,
        Year: student.year,
        Backlogs: student.backlogs,
        CGPA: student.cgpa,
      }))

    const ws = XLSX.utils.json_to_sheet(backlogStudents)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Backlogs")
    XLSX.writeFile(wb, `backlogs_report_${new Date().toISOString().split("T")[0]}.xlsx`)
  }

  const exportLowCGPA = () => {
    const lowCGPAStudents = students
      .filter((s) => s.cgpa < 6.0)
      .map((student) => ({
        "Roll Number": student.roll_number,
        Name: student.name,
        Department: student.department,
        Year: student.year,
        CGPA: student.cgpa,
        "Attendance %": student.attendance_percentage,
        Backlogs: student.backlogs,
      }))

    const ws = XLSX.utils.json_to_sheet(lowCGPAStudents)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Low CGPA")
    XLSX.writeFile(wb, `low_cgpa_report_${new Date().toISOString().split("T")[0]}.xlsx`)
  }

  if (loading || !profile) {
    return <div>Loading...</div>
  }

  const lowAttendanceCount = students.filter((s) => s.attendance_percentage < 75).length
  const backlogsCount = students.filter((s) => s.backlogs > 0).length
  const lowCGPACount = students.filter((s) => s.cgpa < 6.0).length

  return (
    <DashboardLayout userRole={profile.role} userName={profile.full_name}>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Reports & Export</h2>
          <p className="text-muted-foreground">Generate and download comprehensive reports</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
                  <FileText className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <CardTitle>Full Student Report</CardTitle>
                  <CardDescription>Complete data for all students</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="mb-4 text-sm text-muted-foreground">
                Export all student information including personal details, academic performance, attendance, and
                backlogs.
              </p>
              <Button onClick={exportFullReport} className="w-full" disabled={students.length === 0}>
                <Download className="mr-2 h-4 w-4" />
                Export Full Report ({students.length} students)
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <CardTitle>Low Attendance Report</CardTitle>
                  <CardDescription>Students below 75% attendance</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="mb-4 text-sm text-muted-foreground">
                Export list of students with attendance below the required threshold for immediate action.
              </p>
              <Button
                onClick={exportLowAttendance}
                variant="destructive"
                className="w-full"
                disabled={lowAttendanceCount === 0}
              >
                <Download className="mr-2 h-4 w-4" />
                Export Low Attendance ({lowAttendanceCount} students)
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100">
                  <BarChart3 className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <CardTitle>Backlogs Report</CardTitle>
                  <CardDescription>Students with pending backlogs</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="mb-4 text-sm text-muted-foreground">
                Export list of students with active backlogs for academic counseling and support.
              </p>
              <Button
                onClick={exportBacklogs}
                variant="outline"
                className="w-full bg-transparent"
                disabled={backlogsCount === 0}
              >
                <Download className="mr-2 h-4 w-4" />
                Export Backlogs Report ({backlogsCount} students)
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-100">
                  <AlertCircle className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <CardTitle>Low CGPA Report</CardTitle>
                  <CardDescription>Students below 6.0 CGPA</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="mb-4 text-sm text-muted-foreground">
                Export list of students with CGPA below 6.0 requiring academic intervention.
              </p>
              <Button
                onClick={exportLowCGPA}
                variant="outline"
                className="w-full bg-transparent"
                disabled={lowCGPACount === 0}
              >
                <Download className="mr-2 h-4 w-4" />
                Export Low CGPA Report ({lowCGPACount} students)
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}
