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
import { DateRangeFilter } from "@/components/dashboard/date-range-filter"
import { useToast } from "@/components/ui/toast"
import { useAuth } from "@/lib/auth-client" // Import useAuth
import { useTheme } from "@/lib/theme-client" // Ensure theme client is imported if used
import DashboardLayout from "@/components/layout/dashboard-layout"
import { RestrictedComponent, ProtectedComponent } from "@/lib/auth-client"

import {
  UserX,
  Search,
  Filter,
  Calendar,
  Clock,
  Download,
  Eye,
  Camera,
  MapPin,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Shield,
  Ban,
  Flag,
  XCircle,
  Edit,
  Loader2,
} from "lucide-react"

// Sample flagged visitor data
const flaggedVisitors = [
  {
    id: 1,
    // No name for flagged visitors per requirements
    visitorCode: "FLG-001",
    detectedFace: "/face-detection-flagged-1.jpg",
    detectionDate: "2024-01-15",
    detectionTime: "14:35:22",
    camera: "Camera 1",
    cameraLocation: "Main Entrance",
    confidence: 15.3,
    accessGranted: false,
    flagReason: "Unrecognized face",
    severity: "high",
    actionTaken: "Access Denied",
    alertId: "ALT-001",
    reviewStatus: "pending",
    securityNotes: "Unknown individual attempted entry",
    flaggedBy: "AI Detection System",
    previousAttempts: 1,
    lastSeen: "First time",
    riskLevel: "medium",
  },
  {
    id: 2,
    visitorCode: "FLG-002",
    detectedFace: "/face-detection-flagged-2.jpg",
    detectionDate: "2024-01-15",
    detectionTime: "14:25:08",
    camera: "Camera 2",
    cameraLocation: "Side Entrance",
    confidence: 8.7,
    accessGranted: false,
    flagReason: "Low confidence match",
    severity: "medium",
    actionTaken: "Manual review required",
    alertId: "ALT-002",
    reviewStatus: "under_review",
    securityNotes: "Potential visitor with poor image quality",
    flaggedBy: "AI Detection System",
    previousAttempts: 3,
    lastSeen: "2024-01-12",
    riskLevel: "low",
  },
  {
    id: 3,
    visitorCode: "FLG-003",
    detectedFace: "/face-detection-flagged-3.jpg",
    detectionDate: "2024-01-15",
    detectionTime: "14:20:45",
    camera: "Camera 1",
    cameraLocation: "Main Entrance",
    confidence: 45.2,
    accessGranted: false,
    flagReason: "Blacklisted individual",
    severity: "critical",
    actionTaken: "Security notified",
    alertId: "ALT-003",
    reviewStatus: "escalated",
    securityNotes: "Individual on security watchlist detected",
    flaggedBy: "Security Database",
    previousAttempts: 2,
    lastSeen: "2024-01-10",
    riskLevel: "high",
  },
  {
    id: 4,
    visitorCode: "FLG-004",
    detectedFace: "/face-detection-flagged-4.jpg",
    detectionDate: "2024-01-15",
    detectionTime: "14:15:30",
    camera: "Camera 2",
    cameraLocation: "Side Entrance",
    confidence: 22.1,
    accessGranted: false,
    flagReason: "Suspicious behavior detected",
    severity: "high",
    actionTaken: "Area monitoring increased",
    alertId: "ALT-004",
    reviewStatus: "reviewed",
    securityNotes: "Multiple failed access attempts",
    flaggedBy: "Behavior Analysis",
    previousAttempts: 5,
    lastSeen: "2024-01-14",
    riskLevel: "high",
  },
  {
    id: 5,
    visitorCode: "FLG-005",
    detectedFace: "/face-detection-flagged-5.jpg",
    detectionDate: "2024-01-15",
    detectionTime: "14:10:12",
    camera: "Camera 1",
    cameraLocation: "Main Entrance",
    confidence: 35.8,
    accessGranted: false,
    flagReason: "Attempted tailgating",
    severity: "medium",
    actionTaken: "Warning issued",
    alertId: "ALT-005",
    reviewStatus: "closed",
    securityNotes: "Individual followed authorized person",
    flaggedBy: "Motion Detection",
    previousAttempts: 1,
    lastSeen: "First time",
    riskLevel: "medium",
  },
]

export default function FlaggedVisitorsPage() {
  const { toast } = useToast()
  const { user } = useAuth() // Get user from auth context
  const { theme, t } = useTheme()
  const [visitors, setVisitors] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedVisitor, setSelectedVisitor] = useState<any>(null)
  const [filterCamera, setFilterCamera] = useState("all")
  const [filterDate, setFilterDate] = useState("today")
  const [filterStartDate, setFilterStartDate] = useState<string | null>(null)
  const [filterEndDate, setFilterEndDate] = useState<string | null>(null)
  const [selectedVisitors, setSelectedVisitors] = useState<number[]>([])

  // State for camera filter options
  const [cameras, setCameras] = useState<any[]>([])

  // Fetch cameras on mount
  useEffect(() => {
    const fetchCameras = async () => {
      try {
        const response = await fetch('/api/cameras')
        const data = await response.json()
        if (data.success) {
          setCameras(data.data)
        }
      } catch (error) {
        console.error('Error fetching cameras:', error)
      }
    }
    fetchCameras()
  }, [])

  const [isViewDetailsOpen, setIsViewDetailsOpen] = useState(false)
  const [isEditStatusOpen, setIsEditStatusOpen] = useState(false)
  const [editingVisitor, setEditingVisitor] = useState<any | null>(null)
  const [newStatus, setNewStatus] = useState('')
  const [statusChangeReason, setStatusChangeReason] = useState('')
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)

  const fetchVisitors = async () => {
    setIsLoading(true)
    try {
      let query = `/api/visitors/flagged?camera=${filterCamera}&date=${filterDate}`
      if (filterStartDate && filterEndDate) {
        query += `&startDate=${filterStartDate}&endDate=${filterEndDate}`
      }
      const response = await fetch(query)
      const data = await response.json()
      if (data.success) {
        setVisitors(data.data)
        if (data.data.length > 0 && !selectedVisitor) {
          setSelectedVisitor(data.data[0])
        }
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to fetch visitors",
          type: "error",
        })
      }
    } catch (error) {
      console.error("Error fetching visitors:", error)
      toast({
        title: "Error",
        description: "Failed to connect to the server",
        type: "error",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Filter change effect
  useEffect(() => {
    fetchVisitors()
  }, [filterCamera, filterDate, filterStartDate, filterEndDate])

  // Badge utility functions
  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "high":
        return <Badge className="bg-red-100 text-red-800 border-red-200">High</Badge>
      case "medium":
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Medium</Badge>
      case "low":
        return <Badge className="bg-blue-100 text-blue-800 border-blue-200">Low</Badge>
      default:
        return <Badge variant="secondary">{severity}</Badge>
    }
  }

  // REMOVED: getStatusBadge() - review status NOT IN SCOPE (RFP-01-2025)

  const getRiskBadge = (riskLevel: string) => {
    switch (riskLevel) {
      case "high":
        return <Badge className="bg-red-100 text-red-800 border-red-200">High Risk</Badge>
      case "medium":
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Medium Risk</Badge>
      case "low":
        return <Badge className="bg-green-100 text-green-800 border-green-200">Low Risk</Badge>
      default:
        return <Badge variant="secondary">{riskLevel}</Badge>
    }
  }

  const filteredVisitors = visitors

  const handleSelectVisitor = (visitorId: number) => {
    setSelectedVisitors((prev) =>
      prev.includes(visitorId) ? prev.filter((id) => id !== visitorId) : [...prev, visitorId]
    )
  }

  const handleSelectAll = () => {
    if (selectedVisitors.length === filteredVisitors.length) {
      setSelectedVisitors([])
    } else {
      setSelectedVisitors(filteredVisitors.map((visitor) => visitor.id))
    }
  }

  const handleOpenEditStatus = (visitor: typeof flaggedVisitors[0]) => {
    setEditingVisitor(visitor)
    setNewStatus('')
    setStatusChangeReason('')
    setIsEditStatusOpen(true)
  }

  const handleUpdateStatus = async () => {
    if (!editingVisitor || !newStatus) {
      toast({
        title: "Error",
        description: "Please select a new status",
        type: "error",
      })
      return
    }

    if (newStatus === 'flagged' && !statusChangeReason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a reason for flagging",
        type: "error",
      })
      return
    }

    setIsUpdatingStatus(true)

    try {
      // Call API to update status
      const response = await fetch('/api/visitors/update-status', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personId: editingVisitor.id,
          sourceTable: editingVisitor.sourceTable,
          newStatus,
          reason: statusChangeReason,
          // Use real user ID from auth context, with fallback for safety
          userId: user?.id || '00000000-0000-0000-0000-000000000000',
          username: user?.username || 'unknown-user',
        }),
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: "Success",
          description: `Visitor status updated to '${newStatus}' successfully`,
          type: "success",
        })
        setIsEditStatusOpen(false)
        setEditingVisitor(null)
        setNewStatus('')
        setStatusChangeReason('')
        setStatusChangeReason('')
        // Refresh visitor list to reflect changes
        fetchVisitors()
      } else {
        toast({
          title: "Error",
          description: data.error || 'Failed to update status',
          type: "error",
        })
      }
    } catch (error) {
      console.error('Error updating status:', error)
      toast({
        title: "Error",
        description: 'Failed to update visitor status',
        type: "error",
      })
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const handleExport = () => {
    const visitorsToExport = selectedVisitors.length > 0
      ? visitors.filter(v => selectedVisitors.includes(v.id))
      : filteredVisitors

    if (visitorsToExport.length === 0) {
      toast({
        title: "No alerts to export",
        description: "Please select alerts or adjust filters to view alerts.",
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
          resourceType: 'flagged_visitor',
          description: `Exported ${visitorsToExport.length} security alerts`,
          category: 'data_access',
          severity: 'info',
          details: {
            count: visitorsToExport.length,
            filters: { camera: filterCamera }
          }
        })
      });
    } catch (error) {
      console.error('Failed to log export action:', error);
    }

    // Define CSV headers
    const headers = [
      "Visitor Code",
      "Alert ID",
      "Flag Reason",
      "Severity",
      "Action Taken",
      "Flagged By",
      "Camera",
      "Location",
      "Date",
      "Time",
      "Risk Level"
    ]

    // Map data to CSV rows
    const rows = visitorsToExport.map(v => [
      v.visitorCode,
      v.alertId,
      v.flagReason,
      v.severity,
      v.actionTaken,
      v.flaggedBy,
      v.camera,
      v.cameraLocation,
      v.detectionDate,
      v.detectionTime,
      v.riskLevel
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
    link.setAttribute("download", `security_alerts_${new Date().toISOString().split('T')[0]}.csv`)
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
              <UserX className="mr-3 h-6 w-6 text-destructive" />
              {t('navigation.flaggedVisitors')}
            </h1>
            <p className="text-muted-foreground">
              {t('visitors.securityAlerts')}
            </p>
          </div>
          <div className="flex space-x-2">
            <ProtectedComponent section="flaggedVisitors" action="export" fallback={null}>
              <Button variant="outline" className="text-red-600 border-red-300" onClick={handleExport}>
                <Download className="mr-2 h-4 w-4" />
                {t('visitors.exportAlerts')}
              </Button>
            </ProtectedComponent>
            <Button variant="outline" className="text-blue-600 border-blue-300" onClick={fetchVisitors} disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
              {t('visitors.refresh')}
            </Button>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 mb-6 md:grid-cols-2">
        <Card className="rounded-xl border-2 border-red-500/20">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <UserX className="h-5 w-5 text-destructive" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Today&apos;s Flags</p>
                <p className="text-2xl font-bold text-foreground">{filteredVisitors.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-xl">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Ban className="h-5 w-5 text-destructive" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Access Denied</p>
                <p className="text-2xl font-bold text-foreground">
                  {filteredVisitors.filter((v) => !v.accessGranted).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className={`rounded-xl border-2 border-red-500/10 mb-6 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white'}`}>
        <CardHeader>
          <CardTitle className={`flex items-center ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            <Filter className="mr-2 h-5 w-5 text-destructive" />
            {t('visitors.securityFilters') || 'Security Filters'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Select value={filterCamera} onValueChange={setFilterCamera}>
              <SelectTrigger className={`focus:ring-2 focus:ring-red-500 ${theme === 'dark'
                ? 'bg-gray-700 border-gray-600 text-white'
                : 'bg-white border-gray-300 text-gray-900'
                }`}>
                <SelectValue placeholder="Camera" />
              </SelectTrigger>
              <SelectContent className={theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}>
                <SelectItem value="all" className={theme === 'dark' ? 'text-white hover:bg-gray-700' : 'text-gray-900 hover:bg-gray-100'}>All Cameras</SelectItem>
                {cameras.map((camera) => (
                  <SelectItem
                    key={camera.id}
                    value={camera.id}
                    className={theme === 'dark' ? 'text-white hover:bg-gray-700' : 'text-gray-900 hover:bg-gray-100'}
                  >
                    {camera.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
        </CardContent>
      </Card>

      {/* Flagged Visitors Table */}
      <Card className={`rounded-xl border-2 border-red-500/10 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : ''}`}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className={theme === 'dark' ? 'text-white' : ''}>Security Alerts</CardTitle>
              <CardDescription>
                Showing {filteredVisitors.length} flagged incidents
              </CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={selectedVisitors.length === filteredVisitors.length && filteredVisitors.length > 0}
                onCheckedChange={handleSelectAll}
                className="data-[state=checked]:bg-red-500 data-[state=checked]:border-red-500"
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
                  <th className="text-left p-4 font-medium text-foreground rounded-l-lg">Alert</th>
                  <th className="text-left p-4 font-medium text-foreground">Flag Reason</th>
                  <th className="text-left p-4 font-medium text-foreground">Detection</th>
                  <th className="text-left p-4 font-medium text-foreground">Camera</th>
                  <th className="text-left p-4 font-medium text-foreground rounded-r-lg">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-muted-foreground">Loading flagged visitors...</p>
                      </div>
                    </td>
                  </tr>
                ) : filteredVisitors.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-muted-foreground">
                      No flagged visitors found.
                    </td>
                  </tr>
                ) : (
                  filteredVisitors.map((visitor) => (
                    <tr key={visitor.id} className={`border-b transition-colors ${theme === 'dark' ? 'border-gray-700 hover:bg-gray-700' : 'border-gray-100 hover:bg-slate-50'}`}>
                      <td className="p-4">
                        <div className="flex items-center space-x-3">
                          <Checkbox
                            checked={selectedVisitors.includes(visitor.id)}
                            onCheckedChange={() => handleSelectVisitor(visitor.id)}
                            className="data-[state=checked]:bg-red-500 data-[state=checked]:border-red-500"
                          />
                          <Avatar className="h-12 w-12">
                            <AvatarImage src={visitor.detectedFace || "/placeholder.svg"} alt="Flagged Individual" />
                            <AvatarFallback className="bg-emerald-100 text-emerald-700">
                              {visitor.visitorCode
                                .split(" ")
                                .map((n: string) => n[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium text-foreground">{visitor.visitorCode}</div>
                            <div className="text-sm text-muted-foreground">Alert ID: {visitor.alertId}</div>
                            <div className="text-xs text-gray-500">
                              ID: {visitor.visitorCode}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="space-y-1">
                          <div className="font-medium text-foreground">{visitor.flagReason}</div>
                          <div className="text-sm text-muted-foreground">{visitor.actionTaken}</div>
                          <div className="text-xs text-gray-500">By: {visitor.flaggedBy}</div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-1 text-sm text-foreground">
                            <Calendar className="h-3 w-3" />
                            <span>{visitor.detectionDate}</span>
                          </div>
                          <div className="flex items-center space-x-1 text-sm text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            <span>{visitor.detectionTime}</span>
                          </div>

                        </div>
                      </td>
                      <td className="p-4">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <Camera className="h-4 w-4 text-blue-500" />
                            <span className="text-sm font-medium text-foreground">{visitor.camera}</span>
                          </div>

                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center space-x-2">
                          <ProtectedComponent section="flaggedVisitors" action="write" fallback={null}>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 px-3 text-blue-600 hover:bg-blue-50 border-blue-200"
                              onClick={() => handleOpenEditStatus(visitor)}
                            >
                              <Edit className="h-4 w-4 mr-1" />
                              Edit Status
                            </Button>
                          </ProtectedComponent>
                          <Dialog open={isViewDetailsOpen} onOpenChange={setIsViewDetailsOpen}>
                            <DialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 w-8 p-0 text-destructive hover:bg-red-50 border-red-200"
                                onClick={() => setSelectedVisitor(visitor)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className={`sm:max-w-2xl ${theme === 'dark' ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200'}`}>
                              <DialogHeader>
                                <DialogTitle>Security Alert Details - {selectedVisitor.visitorCode}</DialogTitle>
                                <DialogDescription>
                                  Detailed information about the flagged security incident
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-6">
                                {/* Detection Information */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  <div>
                                    <h4 className="text-lg font-medium text-foreground mb-3">Detected Face</h4>
                                    <div className="flex justify-center">
                                      <img
                                        src={selectedVisitor.detectedFace || "/placeholder.svg"}
                                        alt="Detected face"
                                        className="w-40 h-40 object-cover rounded-lg border-2 border-red-200"
                                      />
                                    </div>
                                  </div>

                                  <div>
                                    <h4 className="text-lg font-medium text-foreground mb-3">Detection Details</h4>
                                    <div className="space-y-3">
                                      <div className="flex justify-between">
                                        <span className="text-sm text-muted-foreground">Date & Time:</span>
                                        <span className="text-sm font-medium">
                                          {selectedVisitor.detectionDate} {selectedVisitor.detectionTime}
                                        </span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-sm text-muted-foreground">Location:</span>
                                        <span className="text-sm font-medium">{selectedVisitor.cameraLocation}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-sm text-muted-foreground">Camera:</span>
                                        <span className="text-sm font-medium">{selectedVisitor.camera}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-sm text-muted-foreground">ID:</span>
                                        <span className="text-sm font-medium">{selectedVisitor.visitorCode}</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Security Notes */}
                                <div>
                                  <h4 className="text-lg font-medium text-foreground mb-3">Security Notes</h4>
                                  <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                                    <p className="text-sm text-gray-700 dark:text-gray-200">{selectedVisitor.securityNotes}</p>
                                  </div>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Edit Status Dialog */}
      <Dialog open={isEditStatusOpen} onOpenChange={setIsEditStatusOpen}>
        <DialogContent className={`sm:max-w-lg ${theme === 'dark' ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200'}`}>
          <DialogHeader>
            <DialogTitle className={theme === 'dark' ? 'text-white' : 'text-gray-900'}>
              Edit Visitor Status
            </DialogTitle>
            <DialogDescription className={theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>
              Change the status for visitor: {editingVisitor?.visitorCode}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                New Status <span className="text-red-500">*</span>
              </label>
              <Select value={newStatus} onValueChange={setNewStatus}>
                <SelectTrigger className={`${theme === 'dark'
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-900'
                  }`}>
                  <SelectValue placeholder="Select new status" />
                </SelectTrigger>
                <SelectContent className={theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}>
                  <SelectItem value="unknown" className={theme === 'dark' ? 'text-white hover:bg-gray-700' : 'text-gray-900 hover:bg-gray-100'}>
                    Unknown - Not recognized
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                Reason {newStatus === 'flagged' && <span className="text-red-500">*</span>}
              </label>
              <textarea
                value={statusChangeReason}
                onChange={(e) => setStatusChangeReason(e.target.value)}
                placeholder="Provide a reason for this status change..."
                rows={3}
                className={`w-full px-3 py-2 rounded-md border text-sm focus:ring-2 focus:ring-blue-500 ${theme === 'dark'
                  ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                  : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                  }`}
              />
              <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                This will be recorded in the audit log
              </p>
            </div>

            <div className={`p-3 rounded-md ${theme === 'dark' ? 'bg-blue-900/30 border border-blue-700' : 'bg-blue-50 border border-blue-200'}`}>
              <p className={`text-sm ${theme === 'dark' ? 'text-blue-300' : 'text-blue-800'}`}>
                <strong>Note:</strong> Changing status will update the visitor record.
              </p>
            </div>
          </div>

          <div className="flex justify-end space-x-2">
            <Button
              variant="outline"
              onClick={() => setIsEditStatusOpen(false)}
              disabled={isUpdatingStatus}
              className={theme === 'dark' ? 'bg-gray-700 text-white hover:bg-gray-600' : ''}
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpdateStatus}
              disabled={isUpdatingStatus || !newStatus}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isUpdatingStatus ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Update Status
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  )
}