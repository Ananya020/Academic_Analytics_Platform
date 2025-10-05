"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Download } from "lucide-react"
import * as XLSX from "xlsx"

export default function StudentsPage() {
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
        let studentsQuery = supabase.from("students").select("*").order("name")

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

  const exportToExcel = () => {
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
    XLSX.utils.book_append_sheet(wb, ws, "Students")
    XLSX.writeFile(wb, `students_export_${new Date().toISOString().split("T")[0]}.xlsx`)
  }

  const getAttendanceBadge = (percentage: number) => {
    if (percentage >= 90) return <Badge className="bg-green-500">Excellent</Badge>
    if (percentage >= 75) return <Badge className="bg-blue-500">Good</Badge>
    if (percentage >= 60) return <Badge className="bg-yellow-500">Warning</Badge>
    return <Badge variant="destructive">Critical</Badge>
  }

  const getCGPABadge = (cgpa: number) => {
    if (cgpa >= 8.0) return <Badge className="bg-green-500">Excellent</Badge>
    if (cgpa >= 6.0) return <Badge className="bg-blue-500">Good</Badge>
    if (cgpa >= 4.0) return <Badge className="bg-yellow-500">Average</Badge>
    return <Badge variant="destructive">Poor</Badge>
  }

  if (loading || !profile) {
    return <div>Loading...</div>
  }

  return (
    <DashboardLayout userRole={profile.role} userName={profile.full_name}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Students</h2>
            <p className="text-muted-foreground">Manage and monitor student performance</p>
          </div>
          <div className="flex gap-2">
            {students.length > 0 && (
              <Button onClick={exportToExcel} variant="outline">
                <Download className="mr-2 h-4 w-4" />
                Export to Excel
              </Button>
            )}
            <Button asChild>
              <Link href="/dashboard/upload">Upload Students</Link>
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Student List</CardTitle>
            <CardDescription>All students under your supervision</CardDescription>
          </CardHeader>
          <CardContent>
            {students.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-muted-foreground">No students found. Upload student data to get started.</p>
                <Button asChild className="mt-4">
                  <Link href="/dashboard/upload">Upload Data</Link>
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="px-4 py-3 text-left text-sm font-medium">Roll Number</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Name</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Year</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">CGPA</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Attendance</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Backlogs</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student) => (
                      <tr key={student.id} className="border-b hover:bg-muted/50">
                        <td className="px-4 py-3 text-sm font-medium">{student.roll_number}</td>
                        <td className="px-4 py-3 text-sm">{student.name}</td>
                        <td className="px-4 py-3 text-sm">Year {student.year}</td>
                        <td className="px-4 py-3 text-sm">
                          <div className="flex items-center gap-2">
                            {student.cgpa?.toFixed(2) || "N/A"}
                            {student.cgpa && getCGPABadge(student.cgpa)}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <div className="flex items-center gap-2">
                            {student.attendance_percentage?.toFixed(1) || "N/A"}%
                            {student.attendance_percentage && getAttendanceBadge(student.attendance_percentage)}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {student.backlogs > 0 ? (
                            <Badge variant="destructive">{student.backlogs}</Badge>
                          ) : (
                            <Badge className="bg-green-500">0</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <Badge variant={student.status === "active" ? "default" : "secondary"} className="capitalize">
                            {student.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
