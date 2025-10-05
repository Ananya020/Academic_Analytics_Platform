"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle } from "lucide-react"
import { useRouter } from "next/navigation"
import * as XLSX from "xlsx"

interface StudentData {
  roll_number: string
  name: string
  email?: string
  phone?: string
  department: string
  year: number
  section?: string
  cgpa?: number
  attendance_percentage?: number
  backlogs?: number
}

export default function UploadPage() {
  const [profile, setProfile] = useState<any>(null)
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    async function loadProfile() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        const { data } = await supabase.from("users").select("*").eq("id", user.id).single()
        setProfile(data)
      }
    }
    loadProfile()
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0])
      setMessage(null)
    }
  }

  const parseExcelFile = async (file: File): Promise<StudentData[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const data = e.target?.result
          const workbook = XLSX.read(data, { type: "binary" })
          const sheetName = workbook.SheetNames[0]
          const worksheet = workbook.Sheets[sheetName]
          const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[]

          const students: StudentData[] = jsonData.map((row) => ({
            roll_number: String(row.roll_number || row["Roll Number"] || ""),
            name: String(row.name || row.Name || ""),
            email: row.email || row.Email || null,
            phone: row.phone || row.Phone || null,
            department: String(row.department || row.Department || ""),
            year: Number(row.year || row.Year || 1),
            section: row.section || row.Section || null,
            cgpa: row.cgpa || row.CGPA ? Number(row.cgpa || row.CGPA) : null,
            attendance_percentage:
              row.attendance_percentage || row["Attendance Percentage"]
                ? Number(row.attendance_percentage || row["Attendance Percentage"])
                : null,
            backlogs: row.backlogs || row.Backlogs ? Number(row.backlogs || row.Backlogs) : 0,
          }))

          resolve(students)
        } catch (error) {
          reject(error)
        }
      }
      reader.onerror = () => reject(new Error("Failed to read file"))
      reader.readAsBinaryString(file)
    })
  }

  const handleUpload = async () => {
    if (!file) {
      setMessage({ type: "error", text: "Please select a file" })
      return
    }

    setUploading(true)
    setMessage(null)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")

      // Parse Excel file
      const students = await parseExcelFile(file)

      if (students.length === 0) {
        throw new Error("No valid student data found in file")
      }

      // Add advisor IDs based on role
      const studentsWithAdvisor = students.map((student) => ({
        ...student,
        faculty_advisor_id: profile?.role === "faculty_advisor" ? user.id : null,
        academic_advisor_id: profile?.role === "academic_advisor" ? user.id : null,
      }))

      // Insert students into database
      const { error } = await supabase.from("students").insert(studentsWithAdvisor)

      if (error) throw error

      setMessage({ type: "success", text: `Successfully uploaded ${students.length} students` })
      setFile(null)

      // Redirect to students page after 2 seconds
      setTimeout(() => {
        router.push("/dashboard/students")
      }, 2000)
    } catch (error: any) {
      console.error("Upload error:", error)
      setMessage({ type: "error", text: error.message || "Failed to upload students" })
    } finally {
      setUploading(false)
    }
  }

  const downloadTemplate = () => {
    const template = [
      {
        roll_number: "CS2021001",
        name: "John Doe",
        email: "john@example.com",
        phone: "1234567890",
        department: "Computer Science",
        year: 2,
        section: "A",
        cgpa: 8.5,
        attendance_percentage: 85.5,
        backlogs: 0,
      },
      {
        roll_number: "CS2021002",
        name: "Jane Smith",
        email: "jane@example.com",
        phone: "0987654321",
        department: "Computer Science",
        year: 2,
        section: "A",
        cgpa: 7.8,
        attendance_percentage: 78.0,
        backlogs: 1,
      },
    ]

    const ws = XLSX.utils.json_to_sheet(template)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Students")
    XLSX.writeFile(wb, "student_template.xlsx")
  }

  if (!profile) {
    return <div>Loading...</div>
  }

  return (
    <DashboardLayout userRole={profile.role} userName={profile.full_name}>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Upload Student Data</h2>
          <p className="text-muted-foreground">Import student information from Excel files</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Upload Excel File</CardTitle>
              <CardDescription>Upload an Excel file containing student data</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="file">Select File</Label>
                <Input id="file" type="file" accept=".xlsx,.xls" onChange={handleFileChange} disabled={uploading} />
              </div>

              {file && (
                <div className="flex items-center gap-2 rounded-lg bg-muted p-3">
                  <FileSpreadsheet className="h-5 w-5 text-muted-foreground" />
                  <span className="text-sm">{file.name}</span>
                </div>
              )}

              {message && (
                <div
                  className={`flex items-center gap-2 rounded-lg p-3 ${
                    message.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                  }`}
                >
                  {message.type === "success" ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <AlertCircle className="h-5 w-5" />
                  )}
                  <span className="text-sm">{message.text}</span>
                </div>
              )}

              <Button onClick={handleUpload} disabled={!file || uploading} className="w-full">
                <Upload className="mr-2 h-4 w-4" />
                {uploading ? "Uploading..." : "Upload Students"}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Excel Template</CardTitle>
              <CardDescription>Download a template to format your data correctly</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <h4 className="text-sm font-medium">Required Columns:</h4>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>• roll_number (required)</li>
                  <li>• name (required)</li>
                  <li>• department (required)</li>
                  <li>• year (required, 1-4)</li>
                  <li>• email (optional)</li>
                  <li>• phone (optional)</li>
                  <li>• section (optional)</li>
                  <li>• cgpa (optional, 0-10)</li>
                  <li>• attendance_percentage (optional, 0-100)</li>
                  <li>• backlogs (optional, default 0)</li>
                </ul>
              </div>

              <Button onClick={downloadTemplate} variant="outline" className="w-full bg-transparent">
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                Download Template
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}
