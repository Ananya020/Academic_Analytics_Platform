import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { User, Mail, Building2 } from "lucide-react"

export default async function UsersPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  const { data: profile } = await supabase.from("users").select("*").eq("id", user.id).single()

  if (!profile || profile.role !== "admin") {
    redirect("/dashboard")
  }

  // Get all users
  const { data: users } = await supabase.from("users").select("*").order("created_at", { ascending: false })

  // Get student counts for each advisor
  const userStats = await Promise.all(
    (users || []).map(async (u) => {
      let count = 0
      if (u.role === "faculty_advisor") {
        const { count: facultyCount } = await supabase
          .from("students")
          .select("*", { count: "exact", head: true })
          .eq("faculty_advisor_id", u.id)
        count = facultyCount || 0
      } else if (u.role === "academic_advisor") {
        const { count: academicCount } = await supabase
          .from("students")
          .select("*", { count: "exact", head: true })
          .eq("academic_advisor_id", u.id)
        count = academicCount || 0
      } else if (u.role === "hod") {
        const { count: hodCount } = await supabase
          .from("students")
          .select("*", { count: "exact", head: true })
          .eq("department", u.department)
        count = hodCount || 0
      }
      return { ...u, student_count: count }
    }),
  )

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "admin":
        return <Badge className="bg-purple-500">Admin</Badge>
      case "hod":
        return <Badge className="bg-blue-500">HOD</Badge>
      case "faculty_advisor":
        return <Badge className="bg-green-500">Faculty Advisor</Badge>
      case "academic_advisor":
        return <Badge className="bg-orange-500">Academic Advisor</Badge>
      default:
        return <Badge variant="secondary">{role}</Badge>
    }
  }

  return (
    <DashboardLayout userRole={profile.role} userName={profile.full_name}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">User Management</h2>
            <p className="text-muted-foreground">Manage faculty, advisors, and administrators</p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{users?.length || 0}</div>
              <p className="text-xs text-muted-foreground">Total Users</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{users?.filter((u) => u.role === "faculty_advisor").length || 0}</div>
              <p className="text-xs text-muted-foreground">Faculty Advisors</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">
                {users?.filter((u) => u.role === "academic_advisor").length || 0}
              </div>
              <p className="text-xs text-muted-foreground">Academic Advisors</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{users?.filter((u) => u.role === "hod").length || 0}</div>
              <p className="text-xs text-muted-foreground">HODs</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Users</CardTitle>
            <CardDescription>System users and their roles</CardDescription>
          </CardHeader>
          <CardContent>
            {!users || users.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-muted-foreground">No users found</p>
              </div>
            ) : (
              <div className="space-y-4">
                {userStats.map((u) => (
                  <div key={u.id} className="flex items-center justify-between rounded-lg border p-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                        <User className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold">{u.full_name}</h4>
                          {getRoleBadge(u.role)}
                        </div>
                        <div className="mt-1 flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {u.email}
                          </span>
                          <span className="flex items-center gap-1">
                            <Building2 className="h-3 w-3" />
                            {u.department}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      {(u.role === "faculty_advisor" || u.role === "academic_advisor" || u.role === "hod") && (
                        <div>
                          <div className="text-2xl font-bold">{u.student_count}</div>
                          <p className="text-xs text-muted-foreground">Students</p>
                        </div>
                      )}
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
