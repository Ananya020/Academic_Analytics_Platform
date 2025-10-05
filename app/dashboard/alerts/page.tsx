import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { AlertCircle, TrendingDown, BookOpen, AlertTriangle } from "lucide-react"

export default async function AlertsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  const { data: profile } = await supabase.from("users").select("*").eq("id", user.id).single()

  if (!profile) {
    redirect("/auth/login")
  }

  let studentsQuery = supabase.from("students").select("*")

  if (profile.role === "faculty_advisor") {
    studentsQuery = studentsQuery.eq("faculty_advisor_id", user.id)
  } else if (profile.role === "academic_advisor") {
    studentsQuery = studentsQuery.eq("academic_advisor_id", user.id)
  } else if (profile.role === "hod") {
    studentsQuery = studentsQuery.eq("department", profile.department)
  }
  // Admin sees all students - no filter needed

  const { data: students } = await studentsQuery

  // Generate alerts based on student data
  const alerts = []

  if (students) {
    for (const student of students) {
      if (student.attendance_percentage < 75) {
        alerts.push({
          id: `att-${student.id}`,
          student_id: student.id,
          student_name: student.name,
          roll_number: student.roll_number,
          type: "low_attendance",
          severity: student.attendance_percentage < 60 ? "critical" : "high",
          message: `Attendance is ${student.attendance_percentage.toFixed(1)}% (below 75%)`,
          created_at: new Date().toISOString(),
        })
      }

      if (student.cgpa < 6.0) {
        alerts.push({
          id: `cgpa-${student.id}`,
          student_id: student.id,
          student_name: student.name,
          roll_number: student.roll_number,
          type: "low_cgpa",
          severity: student.cgpa < 4.0 ? "critical" : "high",
          message: `CGPA is ${student.cgpa.toFixed(2)} (below 6.0)`,
          created_at: new Date().toISOString(),
        })
      }

      if (student.backlogs > 0) {
        alerts.push({
          id: `back-${student.id}`,
          student_id: student.id,
          student_name: student.name,
          roll_number: student.roll_number,
          type: "backlogs",
          severity: student.backlogs > 3 ? "critical" : student.backlogs > 1 ? "high" : "medium",
          message: `Has ${student.backlogs} active backlog${student.backlogs > 1 ? "s" : ""}`,
          created_at: new Date().toISOString(),
        })
      }
    }
  }

  const getAlertIcon = (type: string) => {
    switch (type) {
      case "low_attendance":
        return <TrendingDown className="h-5 w-5" />
      case "low_cgpa":
        return <BookOpen className="h-5 w-5" />
      case "backlogs":
        return <AlertTriangle className="h-5 w-5" />
      default:
        return <AlertCircle className="h-5 w-5" />
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-red-100 text-red-700 border-red-200"
      case "high":
        return "bg-orange-100 text-orange-700 border-orange-200"
      case "medium":
        return "bg-yellow-100 text-yellow-700 border-yellow-200"
      default:
        return "bg-blue-100 text-blue-700 border-blue-200"
    }
  }

  return (
    <DashboardLayout userRole={profile.role} userName={profile.full_name}>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Academic Alerts</h2>
          <p className="text-muted-foreground">Monitor students requiring attention</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Active Alerts</CardTitle>
            <CardDescription>Students with academic concerns</CardDescription>
          </CardHeader>
          <CardContent>
            {alerts.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-muted-foreground">No active alerts. All students are performing well!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`flex items-start gap-4 rounded-lg border p-4 ${getSeverityColor(alert.severity)}`}
                  >
                    <div className="mt-0.5">{getAlertIcon(alert.type)}</div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold">{alert.student_name}</h4>
                        <Badge variant="outline" className="text-xs">
                          {alert.roll_number}
                        </Badge>
                        <Badge variant="secondary" className="text-xs capitalize">
                          {alert.severity}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm">{alert.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
