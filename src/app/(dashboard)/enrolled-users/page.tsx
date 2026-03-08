"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useToast } from "@/components/ui/toast"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { DateRangeFilter } from "@/components/dashboard/date-range-filter"
import { useTheme } from "@/lib/theme-client"
import { useAuth, ProtectedComponent } from "@/lib/auth-client"
import {
  Users,
  Search,
  Filter,
  Calendar,
  Clock,
  Download,
  Eye,
  Edit,
  Mail,
  Phone,
  Building,
  RefreshCw,
} from "lucide-react"


export default function EnrolledUsersPage() {
  const { toast } = useToast()
  const { theme } = useTheme()
  const { hasPermission } = useAuth()

  const [users, setUsers] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedUser, setSelectedUser] = useState<any>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterDate, setFilterDate] = useState("all")
  const [filterStartDate, setFilterStartDate] = useState<string | null>(null)
  const [filterEndDate, setFilterEndDate] = useState<string | null>(null)
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]) // Note: IDs might be UUID strings now, need to check
  const [isViewDetailsOpen, setIsViewDetailsOpen] = useState(false)
  const [isEditUserOpen, setIsEditUserOpen] = useState(false)

  // Form state for editing
  const [editFormData, setEditFormData] = useState({
    name: "",
    organization: "",
    designation: "",
    department: "",
    phone: "",
    email: ""
  })
  const [isSaving, setIsSaving] = useState(false)

  // Update form data when selected user changes
  useEffect(() => {
    if (selectedUser) {
      setEditFormData({
        name: selectedUser.name || "",
        organization: selectedUser.organization || "",
        designation: selectedUser.designation || "",
        department: selectedUser.department || "",
        phone: selectedUser.phone || "",
        email: selectedUser.email || ""
      })
    }
  }, [selectedUser])

  const validateEmail = (email: string) => {
    return String(email)
      .toLowerCase()
      .match(
        /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
      );
  };

  const handleSaveUser = async () => {
    if (!selectedUser) return;

    // Validate email
    if (editFormData.email && !validateEmail(editFormData.email)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address.",
        type: "error"
      })
      return
    }

    setIsSaving(true)
    try {
      const response = await fetch(`/api/users/${selectedUser.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(editFormData),
      })

      if (response.ok) {
        toast({
          title: "User Updated",
          description: "User information has been successfully updated.",
          type: "success"
        })
        setIsEditUserOpen(false)
        // Refresh the user list
        const fetchUsers = async () => {
          const response = await fetch('/api/users')
          if (response.ok) {
            setUsers(await response.json())
          }
        }
        fetchUsers()
      } else {
        throw new Error('Failed to update user')
      }
    } catch (error) {
      console.error("Error updating user:", error)
      toast({
        title: "Error",
        description: "Failed to update user information",
        type: "error"
      })
    } finally {
      setIsSaving(false)
    }
  }

  // Fetch users from API
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        let query = '/api/users'
        const params = new URLSearchParams()
        if (filterStartDate && filterEndDate) {
          params.append('startDate', filterStartDate)
          params.append('endDate', filterEndDate)
        }
        if (params.toString()) {
          query += `?${params.toString()}`
        }
        const response = await fetch(query)
        if (response.ok) {
          const data = await response.json()
          setUsers(data)
          if (data.length > 0) {
            setSelectedUser(data[0])
          }
        } else {
          toast({
            title: "Error",
            description: "Failed to load enrolled users",
            type: "error"
          })
        }
      } catch (error) {
        console.error("Error fetching users:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchUsers()
    fetchUsers()
  }, [toast, filterDate, filterStartDate, filterEndDate])

  // Check permission - redirect if unauthorized
  if (!hasPermission('enrolledUsers', 'read')) {
    return (
      <DashboardLayout>
        <div className="p-6 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m0 0v2m0-2h2m-2 0H10m12-5a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Access Denied</h3>
          <p className="text-gray-600 dark:text-gray-300">You don't have permission to access this section.</p>
        </div>
      </DashboardLayout>
    )
  }

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      (user.name?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (user.email?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (user.department?.toLowerCase() || "").includes(searchTerm.toLowerCase())
    return matchesSearch
  })

  const handleSelectUser = (userId: number) => {
    setSelectedUsers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    if (selectedUsers.length === filteredUsers.length) {
      setSelectedUsers([])
    } else {
      setSelectedUsers(filteredUsers.map((user) => user.id))
    }
  }

  const handleExport = () => {
    const usersToExport = selectedUsers.length > 0
      ? users.filter(u => selectedUsers.includes(u.id))
      : filteredUsers

    if (usersToExport.length === 0) {
      toast({
        title: "No users to export",
        description: "Please select users or adjust filters to view users.",
        type: "error",
      })
      return
    }

    // Log the export action
    try {
      fetch('/api/audit-logs/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'export_list',
          resourceType: 'user_enrollment',
          description: `Exported ${usersToExport.length} enrolled users`,
          category: 'data_access',
          severity: 'info',
          details: { count: usersToExport.length }
        })
      });
    } catch (error) {
      console.error('Failed to log export action:', error);
    }

    // Define CSV headers
    const headers = [
      "Name",
      "Email",
      "Phone",
      "Organization",
      "Designation",
      "Department",
      "Enrolled Date",
      "Last Active"
    ]

    // Map data to CSV rows
    const rows = usersToExport.map(u => [
      u.name,
      u.email || "",
      u.phone || "",
      u.organization || "",
      u.designation || "",
      u.department || "",
      u.enrolledDate,
      u.lastActive
    ])

    // Combine headers and rows
    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(","))
    ].join("\n")

    // Create and download file
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.setAttribute("href", url)
    link.setAttribute("download", `enrolled_users_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <DashboardLayout>
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center">
              <Users className="mr-3 h-6 w-6 text-primary" />
              Enrolled Visitors
            </h1>
            <p className="text-muted-foreground">
              Manage user enrollment and access permissions
            </p>
          </div>
          <div className="flex space-x-2">
            <ProtectedComponent section="enrolledUsers" action="export" fallback={null}>
              <Button variant="outline" className="text-emerald-600 border-emerald-300" onClick={handleExport}>
                <Download className="mr-2 h-4 w-4" />
                Export List
              </Button>
            </ProtectedComponent>
            <Button variant="outline" className="text-blue-600 border-blue-300">
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 mb-6 md:grid-cols-1">
        <Card className="rounded-xl border-2 border-emerald-500/20">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Enrolled Visitors</p>
                <p className="text-2xl font-bold text-foreground">{filteredUsers.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        {/* REMOVED: Active Users and Pending cards - status NOT IN SCOPE for enrolled visitors (RFP-01-2025) */}
      </div>

      {/* Filters and Search */}
      <Card className={`rounded-xl border-2 border-emerald-500/10 mb-6 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white'}`}>
        <CardHeader>
          <CardTitle className={`flex items-center ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            <Filter className="mr-2 h-5 w-5 text-primary" />
            User Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-1">
            <div>
              <div className="relative">
                <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-400'}`} />
                <Input
                  placeholder="Search users, departments, emails..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={`pl-10 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 ${theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                    : 'bg-white border-gray-300 text-gray-900'
                    }`}
                />
              </div>
            </div>
            {/* REMOVED: Role and Status filter dropdowns - NOT IN SCOPE for enrolled visitors (RFP-01-2025) */}
            <div className="justify-self-end">
              <DateRangeFilter
                onFilterChange={(start, end) => {
                  setFilterStartDate(start)
                  setFilterEndDate(end)
                  if (start && end && start === end) {
                    setFilterDate("today")
                  } else if (!start && !end) {
                    setFilterDate("all")
                  } else {
                    setFilterDate("custom")
                  }
                }}
                selectedRange={filterDate}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card className="rounded-xl border-2 border-emerald-500/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Enrolled Visitors Directory</CardTitle>
              <CardDescription>
                Showing {filteredUsers.length} of {users.length} enrolled visitors
              </CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                onCheckedChange={handleSelectAll}
                className="data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500"
              />
              <span className="text-sm text-muted-foreground">Select all</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={`rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-slate-100'}`}>
                  <th className="text-left p-4 font-medium text-foreground rounded-l-lg">User</th>
                  {/* REMOVED: Role & Status column - NOT IN SCOPE for enrolled visitors (RFP-01-2025) */}
                  <th className="text-left p-4 font-medium text-foreground">Enrollment</th>
                  <th className="text-left p-4 font-medium text-foreground rounded-r-lg">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id} className={`border-b transition-colors ${theme === 'dark' ? 'border-gray-700 hover:bg-gray-700' : 'border-gray-100 hover:bg-slate-50'}`}>
                    <td className="p-4">
                      <div className="flex items-center space-x-3">
                        <Checkbox
                          checked={selectedUsers.includes(user.id)}
                          onCheckedChange={() => handleSelectUser(user.id)}
                          className="data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500"
                        />
                        <Avatar className="h-12 w-12">
                          <AvatarImage src={user.photo || "/placeholder.svg"} alt={user.name} />
                          <AvatarFallback className="bg-emerald-100 text-emerald-700">
                            {user.name
                              .split(" ")
                              .map((n: string) => n[0])
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium text-foreground">{user.name}</div>
                          <div className="text-sm text-muted-foreground">{user.email}</div>
                          <div className="text-xs text-gray-500">{user.department}</div>
                        </div>
                      </div>
                    </td>
                    {/* REMOVED: Role & Status badges cell - NOT IN SCOPE for enrolled visitors (RFP-01-2025) */}
                    <td className="p-4">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-1 text-sm text-foreground">
                          <Calendar className="h-3 w-3" />
                          <span>{user.enrolledDate}</span>
                        </div>
                        <div className="flex items-center space-x-1 text-sm text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span>Last: {user.lastActive}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        <Dialog open={isViewDetailsOpen} onOpenChange={setIsViewDetailsOpen}>
                          <DialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 w-8 p-0 text-primary hover:bg-emerald-50 border-emerald-200"
                              onClick={() => setSelectedUser(user)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className={`sm:max-w-2xl ${theme === 'dark' ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200'}`}>
                            <DialogHeader>
                              <DialogTitle>User Details - {selectedUser.name}</DialogTitle>
                              <DialogDescription>
                                Enrollment information and user profile
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-6">
                              <div className="flex items-start space-x-4">
                                <Avatar className="h-20 w-20">
                                  <AvatarImage src={selectedUser.photo || "/placeholder.svg"} alt={selectedUser.name} />
                                  <AvatarFallback className="bg-emerald-100 text-emerald-700 text-lg">
                                    {selectedUser.name
                                      .split(" ")
                                      .map((n: string) => n[0])
                                      .join("")}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="flex-1 space-y-2">
                                  <h3 className="text-xl font-semibold text-foreground">{selectedUser.name}</h3>
                                  {/* REMOVED: Role & Status badges - NOT IN SCOPE for enrolled visitors (RFP-01-2025) */}
                                  <div className="space-y-1 text-sm">
                                    <div className="flex items-center text-muted-foreground">
                                      <Mail className="h-4 w-4 mr-2" />
                                      {selectedUser.email}
                                    </div>
                                    <div className="flex items-center text-muted-foreground">
                                      <Phone className="h-4 w-4 mr-2" />
                                      {selectedUser.phone}
                                    </div>
                                    <div className="flex items-center text-muted-foreground">
                                      <Building className="h-4 w-4 mr-2" />
                                      {selectedUser.organization}
                                    </div>
                                    <div className="flex items-center text-muted-foreground">
                                      <Building className="h-4 w-4 mr-2" />
                                      {selectedUser.designation} - {selectedUser.department}
                                    </div>
                                    <div className="flex items-center text-muted-foreground">
                                      <Calendar className="h-4 w-4 mr-2" />
                                      Enrolled: {selectedUser.enrolledDate}
                                    </div>
                                    <div className="flex items-center text-muted-foreground">
                                      <Clock className="h-4 w-4 mr-2" />
                                      Last Active: {selectedUser.lastActive}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 w-8 p-0 text-blue-500 hover:bg-blue-50 border-blue-200"
                          onClick={() => {
                            setSelectedUser(user)
                            setIsEditUserOpen(true)
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      <Dialog open={isEditUserOpen} onOpenChange={setIsEditUserOpen}>
        <DialogContent className={`sm:max-w-md ${theme === 'dark' ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200'}`}>
          <DialogHeader>
            <DialogTitle>Edit User - {selectedUser?.name}</DialogTitle>
            <DialogDescription>
              Update user information and permissions
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Full Name *</label>
                <Input
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  placeholder="Enter full name"
                  className={theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Organization *</label>
                <Input
                  value={editFormData.organization}
                  onChange={(e) => setEditFormData({ ...editFormData, organization: e.target.value })}
                  placeholder="Enter organization"
                  className={theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Designation</label>
                <Input
                  value={editFormData.designation}
                  onChange={(e) => setEditFormData({ ...editFormData, designation: e.target.value })}
                  placeholder="Enter designation"
                  className={theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Department</label>
                <Input
                  value={editFormData.department}
                  onChange={(e) => setEditFormData({ ...editFormData, department: e.target.value })}
                  placeholder="Enter department"
                  className={theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Contact Number *</label>
                <Input
                  value={editFormData.phone}
                  onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                  placeholder="Enter contact number"
                  className={theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Email Address *</label>
                <Input
                  value={editFormData.email}
                  onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                  placeholder="Enter email address"
                  className={theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}
                />
              </div>
            </div>
          </div>
          <div className="flex justify-end space-x-2 mt-6">
            <Button variant="outline" onClick={() => setIsEditUserOpen(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveUser}
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  )
}