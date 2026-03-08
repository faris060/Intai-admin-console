"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/components/ui/toast"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { useTheme } from "@/lib/theme-client"
import { useAuth, ProtectedComponent } from "@/lib/auth-client"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Settings as SettingsIcon,
  Save,
  Download,
  HardDrive,
  User,
  Edit,
  Shield,
  Key,
  Mail,
  UserCheck,
  Clock,
  Fingerprint,
  RotateCcw,
  Server
} from "lucide-react"

export default function SettingsPage() {
  const { toast } = useToast()
  const { theme } = useTheme()
  const { hasPermission } = useAuth()
  const [activeSection, setActiveSection] = useState("account")

  // Account settings state
  const [isEditingAccount, setIsEditingAccount] = useState(false)
  const [accountSettings, setAccountSettings] = useState({
    name: "",
    email: "",
    username: "",
    role: "",
    password: "",
  })
  const [editedAccountSettings, setEditedAccountSettings] = useState(accountSettings)

  // System Settings State (Dynamic)
  const [settings, setSettings] = useState<Record<string, any>>({})
  const [loadingSettings, setLoadingSettings] = useState(false)

  // Backup State
  const [backups, setBackups] = useState<any[]>([])
  const [loadingBackups, setLoadingBackups] = useState(false)

  // --- Data Fetching ---

  useEffect(() => {
    fetchUser();
    fetchSystemSettings();
  }, []);

  const fetchUser = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        setAccountSettings({
          name: data.user.name || data.user.username,
          email: data.user.email,
          username: data.user.username,
          role: data.user.role,
          password: "••••••••",
        });
        setEditedAccountSettings({
          name: data.user.name || data.user.username,
          email: data.user.email,
          username: data.user.username, // logic only
          role: data.user.role, // logic only
          password: "",
        })
      }
    } catch (error) {
      console.error(error);
    }
  }

  const fetchSystemSettings = async () => {
    setLoadingSettings(true);
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        // Convert array to object for easier access
        const settingsMap: Record<string, any> = {};
        data.settings.forEach((s: any) => {
          settingsMap[s.key] = {
            value: s.value,
            type: s.value_type,
            description: s.description,
            updated_at: s.updated_at
          };
        });
        setSettings(settingsMap);
      }
    } catch (error) {
      console.error("Failed to fetch settings", error);
    } finally {
      setLoadingSettings(false);
    }
  }

  const fetchBackups = async () => {
    try {
      const res = await fetch('/api/backup');
      if (res.ok) {
        const data = await res.json();
        setBackups(data.backups || []);
      }
    } catch (error) {
      console.error("Failed to fetch backups", error);
    }
  }

  useEffect(() => {
    if (activeSection === 'backup') fetchBackups();
  }, [activeSection]);


  // --- Handlers ---

  const handleSaveAccount = async () => {
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editedAccountSettings.name,
          email: editedAccountSettings.email,
          password: editedAccountSettings.password || undefined,
          currentPassword: (editedAccountSettings as any).currentPassword || undefined
        })
      });

      if (res.ok) {
        const data = await res.json();
        setAccountSettings(prev => ({ ...prev, name: data.user.name, email: data.user.email }));
        setIsEditingAccount(false);
        setEditedAccountSettings(prev => ({ ...prev, password: "", currentPassword: "" }));
        toast({ title: "Profile Updated", description: "Your account information has been saved.", type: "success" });
      } else {
        const data = await res.json();
        toast({ title: "Error", description: data.error || "Failed to update account.", type: "error" });
      }
    } catch (error) {
      toast({ title: "Error", description: "An unexpected error occurred.", type: "error" });
    }
  }

  const handleSaveSettings = async (keysToSave: string[]) => {
    setLoadingSettings(true);
    try {
      // Prepare payload
      const updates = keysToSave.map(key => ({
        key,
        value: settings[key]?.value
      })).filter(u => u.value !== undefined);

      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: updates })
      });

      if (res.ok) {
        toast({ title: "Settings Saved", description: "Configuration updated successfully", type: "success" });
        fetchSystemSettings(); // Refresh to get updated timestamps

        // If session or password settings were updated, reload the page to apply changes across the app
        if (keysToSave.some(k => k.includes('session') || k.includes('timeout') || k.includes('inactivity') || k.includes('password'))) {
          setTimeout(() => {
            window.location.reload();
          }, 1500);
        }
      } else {
        throw new Error("Failed to save");
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to update settings", type: "error" });
    } finally {
      setLoadingSettings(false);
    }
  }

  const updateSetting = (key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [key]: { ...prev[key], value: String(value) }
    }));
  }

  // --- render helpers ---
  const getSettingValue = (key: string, def: any) => {
    if (!settings[key]) return def;
    const s = settings[key];
    if (s.type === 'boolean') return s.value === 'true';
    if (s.type === 'number') return Number(s.value);
    return s.value;
  }

  const getLastUpdated = (keys: string[]) => {
    // Find the most recent timestamp among the keys
    let last: Date | null = null;
    keys.forEach(key => {
      if (settings[key]?.updated_at) {
        const d = new Date(settings[key].updated_at);
        if (!last || d > last) last = d;
      }
    });
    return last ? new Date(last).toLocaleString() : 'Never';
  }


  // --- Render Sections ---

  const renderAccountSettings = () => (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile Card Summary */}
        <Card className={`lg:col-span-1 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : ''}`}>
          <CardHeader className="text-center">
            <div className="relative mx-auto">
              <Avatar className="h-24 w-24 mx-auto mb-4">
                <AvatarImage src="/admin-user-avatar.png" alt={accountSettings.name} />
                <AvatarFallback className="bg-emerald-500 text-white text-2xl">
                  {accountSettings.name ? accountSettings.name.substring(0, 2).toUpperCase() : 'AD'}
                </AvatarFallback>
              </Avatar>
            </div>
            <div className="space-y-2">
              <CardTitle className={`text-xl ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                {accountSettings.name}
              </CardTitle>
              <div className="flex justify-center">
                <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 capitalize">
                  <Shield className="h-3 w-3 mr-1" />
                  {accountSettings.role}
                </Badge>
              </div>
              <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                {accountSettings.email}
              </p>
            </div>
          </CardHeader>
        </Card>

        {/* Detailed Settings */}
        <div className="lg:col-span-2 space-y-6">
          <Card className={`${theme === 'dark' ? 'bg-gray-800 border-gray-700' : ''}`}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div className="space-y-1">
                <CardTitle className={`text-lg font-medium flex items-center ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  <User className="h-5 w-5 mr-2 text-emerald-500" />
                  Profile Details
                </CardTitle>
                <CardDescription>Manage your public profile information</CardDescription>
              </div>
              {!isEditingAccount && (
                <Button variant="outline" size="sm" onClick={() => setIsEditingAccount(true)}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Profile
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {/* NAME */}
              <div className="space-y-2">
                <Label htmlFor="name">Display Name</Label>
                {isEditingAccount ? (
                  <Input
                    id="name"
                    value={editedAccountSettings.name}
                    onChange={(e) => setEditedAccountSettings({ ...editedAccountSettings, name: e.target.value })}
                    className={`focus:ring-2 focus:ring-emerald-500 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                  />
                ) : (
                  <div className={`p-3 border rounded-md ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'}`}>{accountSettings.name}</div>
                )}
              </div>
              {/* EMAIL */}
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                {isEditingAccount ? (
                  <Input
                    id="email"
                    type="email"
                    value={editedAccountSettings.email}
                    onChange={(e) => setEditedAccountSettings({ ...editedAccountSettings, email: e.target.value })}
                    className={`focus:ring-2 focus:ring-emerald-500 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                  />
                ) : (
                  <div className={`p-3 border rounded-md flex items-center ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'}`}>
                    <Mail className="h-4 w-4 mr-2 text-muted-foreground" />
                    {accountSettings.email}
                  </div>
                )}
              </div>
              {/* USERNAME */}
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <div className={`p-3 border rounded-md flex items-center opacity-75 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-100 border-gray-300 text-gray-900'}`}>
                  <UserCheck className="h-4 w-4 mr-2 text-muted-foreground" />
                  {accountSettings.username}
                  <span className="ml-2 text-xs text-muted-foreground">(Cannot be changed)</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className={`${theme === 'dark' ? 'bg-gray-800 border-gray-700' : ''}`}>
            <CardHeader className="space-y-1 pb-4">
              <CardTitle className={`text-lg font-medium flex items-center ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                <Key className="h-5 w-5 mr-2 text-emerald-500" />
                Account Security
              </CardTitle>
              <CardDescription>Manage your password</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">New Password</Label>
                {isEditingAccount ? (
                  <Input
                    id="new-password"
                    type="password"
                    placeholder="Enter new password to change"
                    value={editedAccountSettings.password}
                    onChange={(e) => setEditedAccountSettings({ ...editedAccountSettings, password: e.target.value })}
                    className={`focus:ring-2 focus:ring-emerald-500 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                  />
                ) : (
                  <div className={`p-3 border rounded-md ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'}`}>••••••••</div>
                )}
              </div>

              {isEditingAccount && (
                <div className="space-y-2 pt-2 border-t border-dashed">
                  <Label htmlFor="current-password" className="text-emerald-500 font-medium">Current Password (Required to save)</Label>
                  <Input
                    id="current-password"
                    type="password"
                    placeholder="Confirm with current password"
                    value={(editedAccountSettings as any).currentPassword || ''}
                    onChange={(e) => setEditedAccountSettings({ ...editedAccountSettings, currentPassword: e.target.value } as any)}
                    className={`focus:ring-2 focus:ring-emerald-500 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                  />
                </div>
              )}

              {isEditingAccount && (
                <div className="flex justify-end space-x-2 pt-4">
                  <Button variant="outline" onClick={() => { setIsEditingAccount(false); setEditedAccountSettings(accountSettings); }}>Cancel</Button>
                  <Button onClick={handleSaveAccount} className="bg-emerald-500 hover:bg-emerald-600"><Save className="mr-2 h-4 w-4" />Save Changes</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )

  const renderSessionSettings = () => {
    const keys = ['auth.session.timeout_minutes', 'auth.session.inactivity_minutes', 'auth.timeout.enabled', 'auth.inactivity.enabled'];
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center justify-between">
              <div className="flex items-center"><Clock className="mr-2 h-5 w-5 text-emerald-500" />Session Management</div>
              <span className="text-xs font-normal text-muted-foreground">Last updated: {getLastUpdated(keys)}</span>
            </CardTitle>
            <CardDescription>Configure user session timeouts and inactivity behavior</CardDescription>
          </CardHeader>
          <CardContent className="space-y-8">
            {/* Session Timeout */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-base">Max Session Duration</Label>
                  <p className="text-sm text-muted-foreground">Force logout after this duration</p>
                </div>
                <Switch
                  checked={getSettingValue('auth.timeout.enabled', false)}
                  onCheckedChange={(c: boolean) => updateSetting('auth.timeout.enabled', c)}
                />
              </div>
              <div className={!getSettingValue('auth.timeout.enabled', false) ? 'opacity-50 pointer-events-none' : ''}>
                <Slider
                  min={5} max={1440} step={5}
                  value={getSettingValue('auth.session.timeout_minutes', 30)}
                  onValueChange={(v: number) => updateSetting('auth.session.timeout_minutes', v)}
                  label="Timeout Duration"
                  unit="minutes"
                />
              </div>
            </div>

            <div className="border-t pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-base">Inactivity Monitoring</Label>
                  <p className="text-sm text-muted-foreground">Log out unresponsive users</p>
                </div>
                <Switch
                  checked={getSettingValue('auth.inactivity.enabled', false)}
                  onCheckedChange={(c: boolean) => updateSetting('auth.inactivity.enabled', c)}
                />
              </div>
              <div className={!getSettingValue('auth.inactivity.enabled', false) ? 'opacity-50 pointer-events-none' : ''}>
                <Slider
                  min={1} max={60} step={1}
                  value={getSettingValue('auth.session.inactivity_minutes', 15)}
                  onValueChange={(v: number) => updateSetting('auth.session.inactivity_minutes', v)}
                  label="Inactivity Threshold"
                  unit="minutes"
                />
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <Button onClick={() => handleSaveSettings(keys)} disabled={loadingSettings} className="bg-emerald-500 hover:bg-emerald-600">
                <Save className="mr-2 h-4 w-4" /> Save Changes
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderPasswordSettings = () => {
    const keys = [
      'auth.password.min_length',
      'auth.password.require_uppercase',
      'auth.password.require_lowercase',
      'auth.password.require_number',
      'auth.password.require_special_char',
      'auth.password.expiry_months',
      'auth.password.prevent_reuse'
    ];
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center justify-between">
              <div className="flex items-center"><Shield className="mr-2 h-5 w-5 text-emerald-500" />Password Policy</div>
              <span className="text-xs font-normal text-muted-foreground">Last updated: {getLastUpdated(keys)}</span>
            </CardTitle>
            <CardDescription className="text-sm border-b pb-4 mb-4">
              A password policy is a set of rules designed to increase the security of your account by encouraging users to create and use strong passwords.<br />
              The existing password policy can be modified below. This password policy applies to all who are registered in this account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">

            <div className="flex flex-col md:flex-row md:items-start space-y-4 md:space-y-0 md:space-x-8">
              <Label className="md:w-1/3 pt-3 font-semibold text-right whitespace-nowrap">Minimum Password Length (Character) :</Label>
              <div className="md:w-2/3 space-y-4">
                <Input
                  type="number" min={1} max={32}
                  className="max-w-[100px]"
                  value={getSettingValue('auth.password.min_length', 8)}
                  onChange={(e) => updateSetting('auth.password.min_length', e.target.value)}
                />

                <div className="space-y-3 pt-2">
                  <div className="flex items-center space-x-2 border rounded-md p-2 bg-accent/20">
                    <Checkbox
                      id="uppercase"
                      checked={getSettingValue('auth.password.require_uppercase', true)}
                      onCheckedChange={(c: boolean) => updateSetting('auth.password.require_uppercase', c)}
                    />
                    <label htmlFor="uppercase" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer">Require at least one uppercase letter</label>
                  </div>
                  <div className="flex items-center space-x-2 border rounded-md p-2 bg-accent/20">
                    <Checkbox
                      id="lowercase"
                      checked={getSettingValue('auth.password.require_lowercase', true)}
                      onCheckedChange={(c: boolean) => updateSetting('auth.password.require_lowercase', c)}
                    />
                    <label htmlFor="lowercase" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer">Require at least one lowercase letter</label>
                  </div>
                  <div className="flex items-center space-x-2 border rounded-md p-2 bg-accent/20">
                    <Checkbox
                      id="number"
                      checked={getSettingValue('auth.password.require_number', true)}
                      onCheckedChange={(c: boolean) => updateSetting('auth.password.require_number', c)}
                    />
                    <label htmlFor="number" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer">Require at least one number</label>
                  </div>
                  <div className="flex items-center space-x-2 border rounded-md p-2 bg-accent/20">
                    <Checkbox
                      id="symbol"
                      checked={getSettingValue('auth.password.require_special_char', true)}
                      onCheckedChange={(c: boolean) => updateSetting('auth.password.require_special_char', c)}
                    />
                    <label htmlFor="symbol" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer">Require at least one symbol character</label>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-center space-y-4 md:space-y-0 md:space-x-8 pt-4">
              <Label className="md:w-1/3 font-semibold text-right whitespace-nowrap">Password expiry (Month) :</Label>
              <div className="md:w-2/3">
                <Input
                  type="number" min={0}
                  className="max-w-[100px]"
                  value={getSettingValue('auth.password.expiry_months', 2)}
                  onChange={(e) => updateSetting('auth.password.expiry_months', e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-center space-y-4 md:space-y-0 md:space-x-8 pt-2">
              <Label className="md:w-1/3 font-semibold text-right whitespace-nowrap">Enforce Password history (Cycle) :</Label>
              <div className="md:w-2/3">
                <Input
                  type="number" min={0}
                  className="max-w-[100px]"
                  value={getSettingValue('auth.password.prevent_reuse', 1)}
                  onChange={(e) => updateSetting('auth.password.prevent_reuse', e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-center pt-8 space-x-4">
              <Button variant="outline" onClick={() => fetchSystemSettings()}>
                Cancel
              </Button>
              <Button onClick={() => handleSaveSettings(keys)} disabled={loadingSettings} className="bg-amber-500 hover:bg-amber-600 text-white">
                Update
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderBiometricSettings = () => {
    const keys = [
      'system.biometric.recognition_threshold',
      'system.biometric.spoof_threshold',
      'system.biometric.person_threshold'
    ];

    const handleResetDefaults = () => {
      // Force local state update to defaults
      updateSetting('system.biometric.recognition_threshold', 0.55);
      updateSetting('system.biometric.spoof_threshold', 0.70);
      updateSetting('system.biometric.person_threshold', 0.60);
      toast({ title: "Reset Applied", description: "Values reset to defaults. Click Save Calibration to confirm.", type: "info" });
    };

    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center justify-between">
              <div className="flex items-center"><Fingerprint className="mr-2 h-5 w-5 text-emerald-500" />Biometric Sensitivity</div>
              <span className="text-xs font-normal text-muted-foreground">Last updated: {getLastUpdated(keys)}</span>
            </CardTitle>
            <CardDescription>Adjust AI recognition thresholds. Higher values increase security but may reject valid attempts.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-8">
            <div className="space-y-4">
              <Slider
                min={0} max={1} step={0.01}
                value={getSettingValue('system.biometric.recognition_threshold', 0.55)}
                onValueChange={(v: number) => updateSetting('system.biometric.recognition_threshold', v)}
                label="Recognition Threshold"
                unit="similarity"
              />
              <p className="text-sm text-muted-foreground">Standard recommendation: 0.50 - 0.65</p>
            </div>
            {/* Hidden to prevent breaking spoof detection flow
            <div className="space-y-4 border-t pt-4">
              <Slider
                min={0} max={1} step={0.01}
                value={getSettingValue('system.biometric.spoof_threshold', 0.70)}
                onValueChange={(v: number) => updateSetting('system.biometric.spoof_threshold', v)}
                label="Spoof Detection Minimum Confidence (Liveness)"
                unit="score"
              />
              <p className="text-sm text-muted-foreground">Standard recommendation: 0.60 - 0.75</p>
            </div>
            */}
            <div className="space-y-4 border-t pt-4">
              <Slider
                min={0} max={1} step={0.01}
                value={getSettingValue('system.biometric.person_threshold', 0.60)}
                onValueChange={(v: number) => updateSetting('system.biometric.person_threshold', v)}
                label="Person Detection Minimum Confidence"
                unit="score"
              />
              <p className="text-sm text-muted-foreground">Standard recommendation: 0.50 - 0.70</p>
            </div>

            <div className="flex justify-between pt-4 pb-2">
              <Button variant="outline" onClick={handleResetDefaults} disabled={loadingSettings}>
                <RotateCcw className="mr-2 h-4 w-4" /> Reset to Defaults
              </Button>
              <Button onClick={() => handleSaveSettings(keys)} disabled={loadingSettings} className="bg-emerald-500 hover:bg-emerald-600 text-white">
                <Save className="mr-2 h-4 w-4" /> Save Calibration
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderBackupSettings = () => {
    // Handler for creating backup
    const handleCreateBackup = async () => {
      setLoadingBackups(true);
      toast({ title: "Backup Started", description: "Database backup is being created...", type: "info" });
      try {
        const res = await fetch('/api/backup', { method: 'POST' });
        const data = await res.json();
        if (res.ok) {
          toast({ title: "Backup Complete", description: `Backup created: ${data.backup.filename}`, type: "success" });
          fetchBackups();
        } else {
          throw new Error(data.error);
        }
      } catch (error: any) {
        toast({ title: "Backup Failed", description: error.message || "Failed to create backup", type: "error" });
      } finally {
        setLoadingBackups(false);
      }
    }

    const handleDeleteBackup = async (filename: string) => {
      try {
        const res = await fetch(`/api/backup?filename=${filename}`, { method: 'DELETE' });
        if (res.ok) {
          toast({ title: "Backup Deleted", description: "File removed successfully", type: "success" });
          fetchBackups();
        }
      } catch (error) {
        console.error(error);
      }
    }

    return (
      <div className="space-y-6">
        <Card className="rounded-xl mb-6">
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              <div className="flex items-center">
                <HardDrive className="mr-2 h-4 w-4 text-emerald-500" />
                Backup History
              </div>
              <ProtectedComponent section="settings.backup" action="create">
                <Button onClick={handleCreateBackup} disabled={loadingBackups} size="sm" variant="outline">
                  <Download className="mr-2 h-4 w-4" />
                  {loadingBackups ? 'Creating...' : 'New Backup'}
                </Button>
              </ProtectedComponent>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {backups.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">No backups found. Create one to get started.</div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                {backups.map((backup) => (
                  <div key={backup.id} className="flex items-center justify-between p-3 border rounded-lg bg-card hover:bg-accent/50 transition-colors">
                    <div>
                      <div className="font-medium text-sm">{backup.filename}</div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(backup.date).toLocaleString()} • {backup.size}
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button variant="ghost" size="sm" onClick={() => window.open(`/api/backup/${backup.filename}`, '_blank')}>
                        <Download className="h-4 w-4" />
                      </Button>
                      <ProtectedComponent section="settings.backup" action="delete">
                        <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-700 hover:bg-red-100" onClick={() => handleDeleteBackup(backup.filename)}>
                          <div className="h-4 w-4">X</div>
                        </Button>
                      </ProtectedComponent>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderContent = () => {
    switch (activeSection) {
      case "account": return renderAccountSettings()
      case "session": return renderSessionSettings()
      case "password": return renderPasswordSettings()
      case "biometric": return renderBiometricSettings()
      case "backup": return renderBackupSettings()
      default: return renderAccountSettings()
    }
  }

  // Menu items - now much more comprehensive
  const allMenuItems = [
    { id: "account", label: "My Profile", icon: User, permission: { section: "settings.ownAccount", action: "read" } },
    { id: "session", label: "Session Management", icon: Clock, permission: { section: "settings.system", action: "write" } },
    { id: "password", label: "Password Policy", icon: Key, permission: { section: "settings.system", action: "write" } },
    { id: "biometric", label: "Biometric AI", icon: Fingerprint, permission: { section: "settings.system", action: "write" } },
    { id: "backup", label: "System & Backup", icon: Server, permission: { section: "settings.backup", action: "create" } },
  ]

  const menuItems = allMenuItems.filter(item => hasPermission(item.permission.section, item.permission.action))

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground flex items-center">
          <SettingsIcon className="mr-3 h-6 w-6 text-emerald-500" /> Settings
        </h1>
        <p className="text-muted-foreground">Manage your account and system configuration</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Settings Menu */}
        <div className="lg:col-span-1">
          <Card className="rounded-xl border-2 border-emerald-500/10 h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Settings Menu</CardTitle>
            </CardHeader>
            <CardContent className="p-3">
              <nav className="space-y-1">
                {menuItems.map((item) => {
                  const isActive = activeSection === item.id
                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveSection(item.id)}
                      className={`w-full flex items-center space-x-3 px-3 py-2 text-left rounded-lg transition-all duration-200 ${isActive
                        ? `${theme === 'dark' ? 'bg-emerald-900/30 text-emerald-300 border border-emerald-700' : 'bg-emerald-100 text-emerald-700 border border-emerald-200'}`
                        : `${theme === 'dark' ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-100'}`
                        }`}
                    >
                      <item.icon className={`h-4 w-4 ${isActive ? 'text-emerald-500' : ''}`} />
                      <span className="text-sm font-medium">{item.label}</span>
                    </button>
                  )
                })}
              </nav>
            </CardContent>
          </Card>
        </div>

        {/* Content Area */}
        <div className="lg:col-span-3">
          {renderContent()}
        </div>
      </div>
    </DashboardLayout>
  )
}