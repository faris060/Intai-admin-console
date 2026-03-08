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
import { ProtectedComponent } from "@/lib/auth-client"
import {
  UserCheck,
  Search,
  Filter,
  Calendar,
  Clock,
  Download,
  Eye,
  Camera,
  MapPin,
  Mail,
  Phone,
  Building,
  CheckCircle,
  RefreshCw,
  Users,
  Loader2,
} from "lucide-react"


export default function ValidVisitorsPage() {
  const { toast } = useToast()
  const { theme, t } = useTheme()
  const [visitors, setVisitors] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedVisitor, setSelectedVisitor] = useState<any>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterCamera, setFilterCamera] = useState("all")
  const [filterDate, setFilterDate] = useState("today")
  const [filterStartDate, setFilterStartDate] = useState<string | null>(null)
  const [filterEndDate, setFilterEndDate] = useState<string | null>(null)
  const [selectedVisitors, setSelectedVisitors] = useState<number[]>([])
  const [isViewDetailsOpen, setIsViewDetailsOpen] = useState(false)
  const [cameras, setCameras] = useState<any[]>([])
  const [visitorHistory, setVisitorHistory] = useState<any[]>([])
  const [isHistoryLoading, setIsHistoryLoading] = useState(false)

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

  const fetchVisitors = async () => {
    setIsLoading(true)
    try {
      let query = `/api/visitors/valid?search=${searchTerm}&camera=${filterCamera}&date=${filterDate}`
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

  // Debounced search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchVisitors()
    }, 500)
    return () => clearTimeout(timer)
  }, [searchTerm])

  // Filter change effect
  useEffect(() => {
    fetchVisitors()
  }, [filterCamera, filterDate, filterStartDate, filterEndDate])

  // Fetch history when selected visitor changes
  useEffect(() => {
    if (selectedVisitor?.personId) {
      const fetchHistory = async () => {
        setIsHistoryLoading(true)
        try {
          const response = await fetch(`/api/visitors/${selectedVisitor.personId}/history`)
          const data = await response.json()
          if (data.success) {
            setVisitorHistory(data.data)
          }
        } catch (error) {
          console.error('Error fetching history:', error)
          toast({
            title: "Error",
            description: "Failed to load visitor history",
            type: "error",
          })
        } finally {
          setIsHistoryLoading(false)
        }
      }
      fetchHistory()
    } else {
      setVisitorHistory([])
    }
  }, [selectedVisitor])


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

  const handleExport = () => {
    const visitorsToExport = selectedVisitors.length > 0
      ? visitors.filter(v => selectedVisitors.includes(v.id))
      : filteredVisitors

    if (visitorsToExport.length === 0) {
      toast({
        title: "No visitors to export",
        description: "Please select visitors or adjust filters to view visitors.",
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
          resourceType: 'valid_visitor',
          description: `Exported ${visitorsToExport.length} valid visitor records`,
          category: 'data_access',
          severity: 'info',
          details: {
            count: visitorsToExport.length,
            filters: { camera: filterCamera, date: filterDate }
          }
        })
      });
    } catch (error) {
      console.error('Failed to log export action:', error);
    }

    // Define CSV headers
    const headers = [
      "Name",
      "Email",
      "Department",
      "Phone",
      "Camera",
      "Location",
      "Date",
      "Time",
      "Confidence",
      "ID"
    ]

    // Map data to CSV rows
    const rows = visitorsToExport.map(v => [
      v.name,
      v.email || "",
      v.department || "",
      v.phone || "",
      v.camera,
      v.cameraLocation,
      v.detectionDate,
      v.detectionTime,
      `${v.confidence}%`,
      v.badge || v.personId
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
    link.setAttribute("download", `valid_visitors_${new Date().toISOString().split('T')[0]}.csv`)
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
              <UserCheck className="mr-3 h-6 w-6 text-primary" />
              Valid Visitors
            </h1>
            <p className="text-muted-foreground">
              Detected valid visitors with face recognition records
            </p>
          </div>
          <div className="flex space-x-2">
            <ProtectedComponent section="validVisitors" action="export" fallback={null}>
              <Button variant="outline" className="text-emerald-600 border-emerald-300" onClick={handleExport}>
                <Download className="mr-2 h-4 w-4" />
                Export List
              </Button>
            </ProtectedComponent>
            <Button variant="outline" className="text-blue-600 border-blue-300" onClick={fetchVisitors} disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 mb-6 md:grid-cols-3">
        <Card className="rounded-xl">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <UserCheck className="h-5 w-5 text-primary" />
              <div>
                <p className={`text-sm font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-600'}`}>Today&apos;s Visitors</p>
                <p className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{filteredVisitors.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-xl">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Camera className="h-5 w-5 text-blue-500" />
              <div>
                <p className={`text-sm font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-600'}`}>Camera 1</p>
                <p className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  {filteredVisitors.filter((v) => v.camera === "Camera 1" || v.camera === "cam1").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-xl">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Camera className="h-5 w-5 text-blue-500" />
              <div>
                <p className={`text-sm font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-600'}`}>Camera 2</p>
                <p className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  {filteredVisitors.filter((v) => v.camera === "Camera 2" || v.camera === "cam2").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className={`rounded-xl border-2 border-emerald-500/10 mb-6 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white'}`}>
        <CardHeader>
          <CardTitle className={`flex items-center ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            <Filter className="mr-2 h-5 w-5 text-primary" />
            Visitor Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <div className="relative">
                <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-400'}`} />
                <Input
                  placeholder="Search visitors, companies, id, email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={`pl-10 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 ${theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                    : 'bg-white border-gray-300 text-gray-900'
                    }`}
                />
              </div>
            </div>

            <Select value={filterCamera} onValueChange={setFilterCamera}>
              <SelectTrigger className={`focus:ring-2 focus:ring-emerald-500 ${theme === 'dark'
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
                // If custom range (both selected), we rely on start/end dates
                // If preset (today, week, etc), we might want to also set filterDate for backward compatibility or UI state
                // For now, let's just reset filterDate if we have custom dates, or set it if we detect a preset pattern
                // But simplistically:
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



      {/* Visitors Table */}
      <Card className="rounded-xl border-2 border-emerald-500/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Recognized Visitors</CardTitle>
              <CardDescription>
                Showing {filteredVisitors.length} valid visitor records
              </CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={selectedVisitors.length === filteredVisitors.length && filteredVisitors.length > 0}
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
                  <th className="text-left p-4 font-medium text-foreground rounded-l-lg">Visitor</th>
                  <th className="text-left p-4 font-medium text-foreground">Detection</th>
                  <th className="text-left p-4 font-medium text-foreground">Camera</th>
                  <th className="text-left p-4 font-medium text-foreground rounded-r-lg">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-muted-foreground">Loading visitors...</p>
                      </div>
                    </td>
                  </tr>
                ) : filteredVisitors.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-muted-foreground">
                      No valid visitors found for the selected criteria.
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
                            className="data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500"
                          />
                          <Avatar className="h-12 w-12">
                            <AvatarImage src={visitor.detectedFace || visitor.photo} alt={visitor.name} />
                            <AvatarFallback className="bg-emerald-100 text-emerald-700">
                              {visitor.name
                                .split(" ")
                                .map((n: string) => n[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium text-foreground">{visitor.name}</div>
                            <div className="text-sm text-muted-foreground">{visitor.email}</div>
                            <div className="text-xs text-gray-500">ID: {visitor.badge}</div>
                          </div>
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
                          <div className="flex items-center space-x-2">
                            <MapPin className="h-3 w-3 text-gray-400" />
                            <span className="text-xs text-muted-foreground">{visitor.cameraLocation}</span>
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
                                onClick={() => setSelectedVisitor(visitor)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className={`sm:max-w-2xl ${theme === 'dark' ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200'}`}>
                              <DialogHeader>
                                <DialogTitle>Visitor Details - {selectedVisitor.name}</DialogTitle>
                                <DialogDescription>
                                  Enrollment details and recent recognition information
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-6">
                                {/* Enrollment Information */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  <div>
                                    <h4 className="text-lg font-medium text-foreground mb-3">Enrollment Details</h4>
                                    <div className="flex items-start space-x-4">
                                      <Avatar className="h-20 w-20">
                                        <AvatarImage src={selectedVisitor.detectedFace || selectedVisitor.photo} alt={selectedVisitor.name} />
                                        <AvatarFallback className="bg-emerald-100 text-emerald-700 text-lg">
                                          {selectedVisitor.name
                                            .split(" ")
                                            .map((n: string) => n[0])
                                            .join("")}
                                        </AvatarFallback>
                                      </Avatar>
                                      <div className="flex-1 space-y-2">
                                        <h3 className="text-xl font-semibold text-foreground">{selectedVisitor.name}</h3>
                                        <div className="space-y-1 text-sm">
                                          <div className="flex items-center text-muted-foreground">
                                            <Mail className="h-4 w-4 mr-2" />
                                            {selectedVisitor.email}
                                          </div>
                                          <div className="flex items-center text-muted-foreground">
                                            <Phone className="h-4 w-4 mr-2" />
                                            {selectedVisitor.phone}
                                          </div>
                                          <div className="flex items-center text-muted-foreground">
                                            <Building className="h-4 w-4 mr-2" />
                                            {selectedVisitor.company}
                                          </div>
                                          <div className="flex items-center text-muted-foreground">
                                            <Users className="h-4 w-4 mr-2" />
                                            {selectedVisitor.department}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div>
                                    <h4 className="text-lg font-medium text-foreground mb-3">Most Recent Recognition</h4>
                                    <div className="space-y-4">
                                      <div className="flex justify-center">
                                        {selectedVisitor.detectedFace ? (
                                          <img
                                            src={selectedVisitor.detectedFace}
                                            alt="Recent detection"
                                            className="w-32 h-32 object-cover rounded-lg border-2 border-emerald-200"
                                          />
                                        ) : (
                                          <div className="w-32 h-32 flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-lg border-2 border-gray-300">
                                            <UserCheck className="h-16 w-16 text-gray-400" />
                                          </div>
                                        )}
                                      </div>
                                      <div className="space-y-2 text-sm">
                                        <div className="flex justify-between">
                                          <span className="text-muted-foreground">Date & Time:</span>
                                          <span className="font-medium">
                                            {selectedVisitor.detectionDate} {selectedVisitor.detectionTime}
                                          </span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-muted-foreground">Camera:</span>
                                          <span className="font-medium">{selectedVisitor.camera}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-muted-foreground">Location:</span>
                                          <span className="font-medium">{selectedVisitor.cameraLocation}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-muted-foreground">ID:</span>
                                          <span className="font-medium">{selectedVisitor.badge}</span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Last 5 Visits History */}
                                  <div className="md:col-span-2 mt-6">
                                    <h4 className="text-lg font-medium text-foreground mb-3">Recent Visit History</h4>
                                    <Card className={`${theme === 'dark' ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                                      <CardContent className="p-0">
                                        <div className="overflow-x-auto">
                                          <table className="w-full text-sm">
                                            <thead>
                                              <tr className={`border-b ${theme === 'dark' ? 'border-gray-600' : 'border-gray-200'}`}>
                                                <th className="text-left p-3 font-medium text-muted-foreground">Date</th>
                                                <th className="text-left p-3 font-medium text-muted-foreground">Time</th>
                                                <th className="text-left p-3 font-medium text-muted-foreground">Camera</th>
                                                <th className="text-left p-3 font-medium text-muted-foreground">Confidence</th>
                                              </tr>
                                            </thead>
                                            <tbody>
                                              {isHistoryLoading ? (
                                                <tr>
                                                  <td colSpan={4} className="p-4 text-center">
                                                    <Loader2 className="h-4 w-4 animate-spin mx-auto text-primary" />
                                                  </td>
                                                </tr>
                                              ) : visitorHistory.length === 0 ? (
                                                <tr>
                                                  <td colSpan={4} className="p-4 text-center text-muted-foreground">
                                                    No history found
                                                  </td>
                                                </tr>
                                              ) : (
                                                visitorHistory.map((visit: any, index: number) => (
                                                  <tr key={index} className={`border-b last:border-0 ${theme === 'dark' ? 'border-gray-600' : 'border-gray-200'}`}>
                                                    <td className="p-3 text-foreground">{visit.detection_date}</td>
                                                    <td className="p-3 text-foreground">{visit.detection_time}</td>
                                                    <td className="p-3 text-foreground">{visit.camera}</td>
                                                    <td className="p-3">
                                                      <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                                                        {visit.confidence}%
                                                      </Badge>
                                                    </td>
                                                  </tr>
                                                ))
                                              )}
                                            </tbody>
                                          </table>
                                        </div>
                                      </CardContent>
                                    </Card>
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
    </DashboardLayout>
  )
}