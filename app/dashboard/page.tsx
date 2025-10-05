import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { DashboardLayout } from "@/components/dashboard-layout"
import { MetricCard } from "@/components/metric-card"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, TrendingDown, AlertTriangle, BookOpen } from "lucide-react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Pie,
  PieChart,
  Cell,
  Legend,
} from "recharts"
import { ChartContainer } from "@/components/ui/chart"

export default async function DashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Get user profile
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

  // Calculate metrics
  const totalStudents = students?.length || 0
  const lowAttendance = students?.filter((s) => s.attendance_percentage < 75).length || 0
  const withBacklogs = students?.filter((s) => s.backlogs > 0).length || 0
  const lowCGPA = students?.filter((s) => s.cgpa < 6.0).length || 0

  // Prepare chart data
  const attendanceData = [
    { range: "90-100%", count: students?.filter((s) => s.attendance_percentage >= 90).length || 0 },
    {
      range: "75-90%",
      count: students?.filter((s) => s.attendance_percentage >= 75 && s.attendance_percentage < 90).length || 0,
    },
    {
      range: "60-75%",
      count: students?.filter((s) => s.attendance_percentage >= 60 && s.attendance_percentage < 75).length || 0,
    },
    { range: "<60%", count: students?.filter((s) => s.attendance_percentage < 60).length || 0 },
  ]

  const cgpaData = [
    { range: "8.0-10.0", count: students?.filter((s) => s.cgpa >= 8.0).length || 0 },
    { range: "6.0-8.0", count: students?.filter((s) => s.cgpa >= 6.0 && s.cgpa < 8.0).length || 0 },
    { range: "4.0-6.0", count: students?.filter((s) => s.cgpa >= 4.0 && s.cgpa < 6.0).length || 0 },
    { range: "<4.0", count: students?.filter((s) => s.cgpa < 4.0).length || 0 },
  ]

  const yearData = [
    { name: "Year 1", value: students?.filter((s) => s.year === 1).length || 0 },
    { name: "Year 2", value: students?.filter((s) => s.year === 2).length || 0 },
    { name: "Year 3", value: students?.filter((s) => s.year === 3).length || 0 },
    { name: "Year 4", value: students?.filter((s) => s.year === 4).length || 0 },
  ]

  const COLORS = ["#3b82f6", "#8b5cf6", "#ec4899", "#f59e0b"]

  return (
    <DashboardLayout userRole={profile.role} userName={profile.full_name}>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">Overview of student performance and metrics</p>
        </div>

        {/* Metrics */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <MetricCard title="Total Students" value={totalStudents} icon={Users} description="Under your supervision" />
          <MetricCard
            title="Low Attendance"
            value={lowAttendance}
            icon={TrendingDown}
            description="Below 75% attendance"
          />
          <MetricCard
            title="Students with Backlogs"
            value={withBacklogs}
            icon={AlertTriangle}
            description="Active backlogs"
          />
          <MetricCard title="Low CGPA" value={lowCGPA} icon={BookOpen} description="Below 6.0 CGPA" />
        </div>

        {/* Charts */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Attendance Distribution</CardTitle>
              <CardDescription>Student attendance by percentage range</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer
                config={{
                  count: {
                    label: "Students",
                    color: "hsl(var(--chart-1))",
                  },
                }}
                className="h-[300px]"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={attendanceData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="range" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="hsl(var(--chart-1))" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>CGPA Distribution</CardTitle>
              <CardDescription>Student performance by CGPA range</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer
                config={{
                  count: {
                    label: "Students",
                    color: "hsl(var(--chart-2))",
                  },
                }}
                className="h-[300px]"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cgpaData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="range" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="hsl(var(--chart-2))" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Students by Year</CardTitle>
              <CardDescription>Distribution across academic years</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer
                config={{
                  value: {
                    label: "Students",
                  },
                }}
                className="h-[300px]"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={yearData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      label
                    >
                      {yearData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Alerts</CardTitle>
              <CardDescription>Latest academic concerns</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {totalStudents === 0 ? (
                  <p className="text-sm text-muted-foreground">No students assigned yet</p>
                ) : (
                  <>
                    {lowAttendance > 0 && (
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100">
                          <AlertTriangle className="h-4 w-4 text-red-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">Low Attendance Alert</p>
                          <p className="text-xs text-muted-foreground">{lowAttendance} students below 75%</p>
                        </div>
                      </div>
                    )}
                    {withBacklogs > 0 && (
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-100">
                          <BookOpen className="h-4 w-4 text-orange-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">Backlogs Detected</p>
                          <p className="text-xs text-muted-foreground">{withBacklogs} students with active backlogs</p>
                        </div>
                      </div>
                    )}
                    {lowCGPA > 0 && (
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-yellow-100">
                          <TrendingDown className="h-4 w-4 text-yellow-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">Low CGPA Warning</p>
                          <p className="text-xs text-muted-foreground">{lowCGPA} students below 6.0 CGPA</p>
                        </div>
                      </div>
                    )}
                    {lowAttendance === 0 && withBacklogs === 0 && lowCGPA === 0 && (
                      <p className="text-sm text-muted-foreground">No critical alerts at this time</p>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}
