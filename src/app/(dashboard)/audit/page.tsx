"use client"

import { useState, useEffect } from "react"
import { useTheme } from "@/lib/theme-client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { DateRangeFilter } from "@/components/dashboard/date-range-filter"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { useAuth } from "@/lib/auth-client"
import {
  FileText,
  Search,
  Filter,
  Calendar,
  Clock,
  Download,
  Eye,

  User,

  AlertTriangle,
  CheckCircle,
  XCircle,

  Trash2,
  RefreshCw,

  Circle,

  MapPin,
} from "lucide-react"

// Sample audit log data
// Sample audit log data removed


export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")

  const [filterSeverity, setFilterSeverity] = useState("all")
  const [filterOutcome, setFilterOutcome] = useState("all")
  const [selectedLogs, setSelectedLogs] = useState<number[]>([]) // Assuming ID is string from API but currently mocked as number, need to check if API returns string or number. DB is UUID so likely string.
  const [selectedDateRange, setSelectedDateRange] = useState("today")
  const [filterStartDate, setFilterStartDate] = useState<string | null>(null)
  const [filterEndDate, setFilterEndDate] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState("admin_console")
  const { theme } = useTheme()
  const { hasPermission } = useAuth()

  // Fetch logs from API
  useEffect(() => {
    const fetchLogs = async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        if (searchTerm) params.append('search', searchTerm);

        if (filterSeverity !== 'all') params.append('severity', filterSeverity);
        if (filterOutcome !== 'all') params.append('outcome', filterOutcome);
        params.append('date', selectedDateRange);
        if (filterStartDate && filterEndDate) {
          params.append('startDate', filterStartDate);
          params.append('endDate', filterEndDate);
        }
        params.append('source', activeTab);

        const response = await fetch(`/api/audit-logs?${params.toString()}`);
        if (response.ok) {
          const data = await response.json();
          setLogs(data);
        } else {
          console.error("Failed to fetch audit logs");
        }
      } catch (error) {
        console.error("Error fetching audit logs:", error);
      } finally {
        setIsLoading(false);
      }
    };

    // Debounce search
    const timer = setTimeout(() => {
      fetchLogs();
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm, filterSeverity, filterOutcome, selectedDateRange, filterStartDate, filterEndDate, activeTab]);

  // Check permission - redirect if unauthorized
  if (!hasPermission('auditLogs', 'read')) {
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

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.event.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.resource.toLowerCase().includes(searchTerm.toLowerCase())


    const matchesSeverity = filterSeverity === "all" || log.severity === filterSeverity
    const matchesOutcome = filterOutcome === "all" || log.outcome === filterOutcome

    return matchesSearch && matchesSeverity && matchesOutcome
  })

  const handleSelectLog = (logId: number) => {
    setSelectedLogs((prev) =>
      prev.includes(logId) ? prev.filter((id) => id !== logId) : [...prev, logId]
    )
  }

  const handleSelectAll = () => {
    if (selectedLogs.length === filteredLogs.length) {
      setSelectedLogs([])
    } else {
      setSelectedLogs(filteredLogs.map((log) => log.id))
    }
  }

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "error":
        return <Badge className="bg-red-100 text-red-800 border-red-200">Error</Badge>
      case "warning":
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Warning</Badge>
      case "info":
        return <Badge className="bg-blue-100 text-blue-800 border-blue-200">Info</Badge>
      default:
        return <Badge variant="secondary">{severity}</Badge>
    }
  }

  const getOutcomeBadge = (outcome: string) => {
    switch (outcome) {
      case "success":
        return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">Success</Badge>
      case "failure":
        return <Badge className="bg-red-100 text-red-800 border-red-200">Failure</Badge>
      case "blocked":
        return <Badge className="bg-orange-100 text-orange-800 border-orange-200">Blocked</Badge>
      default:
        return <Badge variant="secondary">{outcome}</Badge>
    }
  }



  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case "info":
        return <CheckCircle className="h-4 w-4 text-blue-500" />
      default:
        return <Circle className="h-4 w-4 text-gray-500" />
    }
  }

  const handleExport = () => {
    const logsToExport = selectedLogs.length > 0
      ? logs.filter(l => selectedLogs.includes(l.id))
      : filteredLogs

    if (logsToExport.length === 0) {
      // Note: toast might need variant="destructive" or type="error" depending on implementation, sticking to type="error" based on previous files
      console.log("No logs to export")
      return
    }

    // Define CSV headers
    const headers = [
      "Event",
      "Description",
      "User",
      "Resource",
      "IP Address",
      "Info Type",
      "Outcome",
      "Timestamp"
    ]

    // Map data to CSV rows
    const rows = logsToExport.map(l => [
      l.event,
      l.description,
      l.user,
      l.resource,
      l.ipAddress,
      l.severity,
      l.outcome,
      l.timestamp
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
    link.setAttribute("download", `audit_logs_${new Date().toISOString().split('T')[0]}.csv`)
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
              <FileText className="mr-3 h-6 w-6 text-emerald-500" />
              Audit Logs
            </h1>
            <p className="text-muted-foreground">System activity tracking and security monitoring</p>
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" className="text-emerald-600 border-emerald-300" onClick={handleExport}>
              <Download className="mr-2 h-4 w-4" />
              Export Logs
            </Button>
            <Button variant="outline" className="text-blue-600 border-blue-300">
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      <div className="flex space-x-1 border-b mb-6">
        <button
          className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 ${activeTab === 'admin_console'
            ? 'border-emerald-500 text-emerald-600'
            : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          onClick={() => setActiveTab('admin_console')}
        >
          Admin Console Logs
        </button>
        <button
          className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 ${activeTab === 'electron_app'
            ? 'border-emerald-500 text-emerald-600'
            : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          onClick={() => setActiveTab('electron_app')}
        >
          INTAi Desktop App Logs
        </button>
      </div>

      {/* Filters and Search */}
      <Card className="rounded-xl border-2 border-emerald-500/10 mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center">
              <Filter className="mr-2 h-5 w-5 text-emerald-500" />
              Activity Filters
            </CardTitle>
            <Button variant="outline" size="sm">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 xl:grid-cols-6">
            <div className="sm:col-span-2 lg:col-span-2 xl:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search events, users, resources, IPs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
            </div>



            <Select value={filterSeverity} onValueChange={setFilterSeverity}>
              <SelectTrigger className="focus:ring-2 focus:ring-emerald-500">
                <SelectValue placeholder="Info Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Info</SelectItem>
                <SelectItem value="error">Error</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="info">Info</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterOutcome} onValueChange={setFilterOutcome}>
              <SelectTrigger className="focus:ring-2 focus:ring-emerald-500">
                <SelectValue placeholder="Outcome" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Outcomes</SelectItem>
                <SelectItem value="success">Success</SelectItem>
                <SelectItem value="failure">Failure</SelectItem>
                <SelectItem value="blocked">Blocked</SelectItem>
              </SelectContent>
            </Select>

            <DateRangeFilter
              onFilterChange={(start, end) => {
                setFilterStartDate(start)
                setFilterEndDate(end)
                if (start && end && start === end) {
                  setSelectedDateRange("today")
                } else if (!start && !end) {
                  setSelectedDateRange("all")
                } else {
                  setSelectedDateRange("custom")
                }
              }}
              selectedRange={selectedDateRange}
            />
          </div>
        </CardContent>
      </Card>



      {/* Audit Logs Table */}
      <Card className="rounded-xl border-2 border-emerald-500/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>System Activity Log</CardTitle>
              <CardDescription>
                Showing {filteredLogs.length} of {logs.length} audit events
              </CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={selectedLogs.length === filteredLogs.length && filteredLogs.length > 0}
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
                  <th className="text-left p-4 font-medium text-foreground rounded-l-lg w-[80px]">No.</th>
                  <th className="text-left p-4 font-medium text-foreground">StaffId</th>
                  <th className="text-left p-4 font-medium text-foreground">Role</th>
                  <th className="text-left p-4 font-medium text-foreground">Ip Address</th>
                  <th className="text-left p-4 font-medium text-foreground">Action Type</th>
                  <th className="text-left p-4 font-medium text-foreground">Item</th>
                  <th className="text-left p-4 font-medium text-foreground rounded-r-lg">Last Action Time</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log, index) => (
                  <tr key={log.id} className={`border-b transition-colors ${theme === 'dark' ? 'border-gray-700 hover:bg-gray-700' : 'border-gray-100 hover:bg-slate-50'}`}>
                    <td className="p-4">
                      <div className="flex items-center space-x-3">
                        <Checkbox
                          checked={selectedLogs.includes(log.id)}
                          onCheckedChange={() => handleSelectLog(log.id)}
                          className="data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500"
                        />
                        <span className="text-sm text-muted-foreground font-mono">{index + 1}.</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col">
                        <span className="font-medium text-foreground">{log.user}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-sm text-muted-foreground">{log.role || 'Admin'}</span>
                    </td>
                    <td className="p-4">
                      <span className="text-sm font-mono text-muted-foreground">{log.ipAddress}</span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        {getSeverityIcon(log.severity)}
                        <span className="text-sm font-medium">{log.event}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col space-y-1">
                        <div className="text-sm text-foreground font-medium">{log.description}</div>
                        <div className="text-xs text-muted-foreground flex flex-col space-y-0.5">
                          {log.resource !== 'N/A' && <span>Resource: {log.resource}</span>}

                          {/* Parse and display details nicely */}
                          {log.details && Object.keys(log.details).length > 0 && (
                            <div className="mt-1 p-2 bg-muted/50 rounded-md text-xs font-mono whitespace-pre-wrap break-all">
                              {(() => {
                                try {
                                  let details = typeof log.details === 'string' ? JSON.parse(log.details) : log.details;
                                  if (details && typeof details === 'object') {
                                    // Helper function to format camelCase keys to Title Case
                                    const formatKey = (key: string) => key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());

                                    // Special handling for Status Changes
                                    if (details.oldStatus && details.newStatus) {
                                      const { oldStatus, newStatus, personName, ...rest } = details;
                                      return (
                                        <>
                                          <div className="text-foreground font-semibold mb-1">
                                            Status change: <span className="text-red-500">{oldStatus}</span> &rarr; <span className="text-emerald-500">{newStatus}</span>
                                          </div>
                                          {personName && <div className="mb-1 text-muted-foreground">Person: {personName}</div>}
                                          {Object.keys(rest).length > 0 && (
                                            <div className="mt-1 pt-1 border-t border-gray-200 dark:border-gray-700">
                                              {Object.entries(rest).map(([key, value]) => (
                                                key !== 'timestamp' && key !== 'sourceTable' && (
                                                  <div key={key}>
                                                    <span className="font-semibold text-muted-foreground">{formatKey(key)}:</span> {String(value)}
                                                  </div>
                                                )
                                              ))}
                                            </div>
                                          )}
                                        </>
                                      );
                                    }

                                    // Special handling for Search/Filter logs
                                    if (details.search !== undefined || details.camera !== undefined) {
                                      const { resultCount, ...filters } = details;
                                      return (
                                        <>
                                          <div className="mb-1">
                                            <span className="font-semibold text-foreground">Filters: </span>
                                            {Object.entries(filters).map(([key, value]) => {
                                              if (!value || value === 'all') return null;
                                              return <span key={key} className="inline-block bg-background border rounded px-1.5 py-0.5 mr-1 mb-1">{formatKey(key)}: {String(value)}</span>
                                            })}
                                            {Object.values(filters).every(v => !v || v === 'all') && <span className="italic text-muted-foreground">None</span>}
                                          </div>
                                          {resultCount !== undefined && <div className="font-semibold">Results Found: {resultCount}</div>}
                                        </>
                                      )
                                    }

                                    // Fallback / Generic Object Display
                                    const { reason, ...rest } = details;
                                    return (
                                      <>
                                        {reason && <div className="text-foreground font-semibold mb-1">Reason: {reason}</div>}
                                        {Object.entries(rest).map(([key, value]) => (
                                          <div key={key} className="mt-1">
                                            <span className="font-semibold text-muted-foreground">{formatKey(key)}:</span>
                                            {typeof value === 'object' && value !== null ? (
                                              <div className="pl-2 mt-1 border-l-2 border-muted">
                                                {Object.entries(value).map(([subKey, subValue]) => (
                                                  <div key={subKey}>
                                                    <span className="text-muted-foreground">{formatKey(subKey)}:</span> {String(subValue)}
                                                  </div>
                                                ))}
                                              </div>
                                            ) : (
                                              <span className="ml-1">{String(value)}</span>
                                            )}
                                          </div>
                                        ))}
                                      </>
                                    );
                                  }
                                  return String(details);
                                } catch (e) {
                                  return String(log.details);
                                }
                              })()}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col text-sm">
                        <span className="font-medium">
                          {new Date(log.timestamp).toLocaleDateString(undefined, {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric'
                          })}
                        </span>
                        <span className="text-muted-foreground">
                          {new Date(log.timestamp).toLocaleTimeString(undefined, {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true
                          })}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </DashboardLayout>
  )
}