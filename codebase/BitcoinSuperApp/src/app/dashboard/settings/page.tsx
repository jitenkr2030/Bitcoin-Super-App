'use client'

import React, { useState } from 'react'
import { 
  Settings, 
  Palette, 
  Bell, 
  Download, 
  Shield, 
  Wallet, 
  User, 
  Key,
  Smartphone,
  Moon,
  Sun,
  Monitor,
  Globe,
  Database,
  Zap
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useTheme } from 'next-themes'
import { useNotifications } from '@/components/ui/notification'
import { ThemeCustomizationPanel } from '@/components/ui/theme-customization'
import { ExportDialog } from '@/components/ui/export-tools'
import { useWalletStore } from '@/lib/store'
import { useNotificationManagement } from '@/components/ui/notification-panel'

export default function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const { showSuccess } = useNotificationManagement()
  const { transactions, bitcoinBalance, lightningBalance } = useWalletStore()
  const { unreadCount } = useNotifications()
  const [showThemePanel, setShowThemePanel] = useState(false)
  const [showExportDialog, setShowExportDialog] = useState(false)
  const [settings, setSettings] = useState({
    // Notification settings
    pushNotifications: true,
    emailNotifications: true,
    securityAlerts: true,
    transactionAlerts: true,
    marketingEmails: false,
    
    // Privacy settings
    analyticsEnabled: true,
    crashReporting: true,
    locationServices: false,
    
    // Wallet settings
    autoLockTimeout: '5',
    requireBiometrics: true,
    showBalances: true,
    defaultCurrency: 'USD',
    
    // Advanced settings
    debugMode: false,
    experimentalFeatures: false,
    networkMode: 'mainnet'
  })

  const updateSetting = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }))
    showSuccess('Setting Updated', `${key} has been updated`)
  }

  const exportData = () => {
    setShowExportDialog(true)
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 lg:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-600 mt-2">
            Manage your app preferences, security, and customization options
          </p>
        </div>

        <Tabs defaultValue="general" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="general" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              General
            </TabsTrigger>
            <TabsTrigger value="appearance" className="flex items-center gap-2">
              <Palette className="h-4 w-4" />
              Appearance
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Notifications
              {unreadCount > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {unreadCount}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Security
            </TabsTrigger>
            <TabsTrigger value="wallet" className="flex items-center gap-2">
              <Wallet className="h-4 w-4" />
              Wallet
            </TabsTrigger>
            <TabsTrigger value="advanced" className="flex items-center gap-2">
              <Database className="h-4 w-4" />
              Advanced
            </TabsTrigger>
          </TabsList>

          {/* General Settings */}
          <TabsContent value="general" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Theme & Language</CardTitle>
                <CardDescription>
                  Customize the look and feel of your app
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Theme Mode</label>
                    <p className="text-sm text-gray-600">Choose your preferred theme</p>
                  </div>
                  <Select value={theme} onValueChange={setTheme}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">
                        <div className="flex items-center gap-2">
                          <Sun className="h-4 w-4" />
                          Light
                        </div>
                      </SelectItem>
                      <SelectItem value="dark">
                        <div className="flex items-center gap-2">
                          <Moon className="h-4 w-4" />
                          Dark
                        </div>
                      </SelectItem>
                      <SelectItem value="system">
                        <div className="flex items-center gap-2">
                          <Monitor className="h-4 w-4" />
                          System
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Customize Theme</label>
                    <p className="text-sm text-gray-600">Personalize colors and styling</p>
                  </div>
                  <Button variant="outline" onClick={() => setShowThemePanel(true)}>
                    <Palette className="h-4 w-4 mr-2" />
                    Customize
                  </Button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Default Currency</label>
                    <p className="text-sm text-gray-600">Currency for displaying balances</p>
                  </div>
                  <Select 
                    value={settings.defaultCurrency} 
                    onValueChange={(value) => updateSetting('defaultCurrency', value)}
                  >
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="EUR">EUR</SelectItem>
                      <SelectItem value="GBP">GBP</SelectItem>
                      <SelectItem value="BTC">BTC</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Account Information</CardTitle>
                <CardDescription>
                  Manage your account details and preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Account Email</label>
                    <p className="text-sm text-gray-600">user@example.com</p>
                  </div>
                  <Button variant="outline" size="sm">
                    <User className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">API Keys</label>
                    <p className="text-sm text-gray-600">Manage API access keys</p>
                  </div>
                  <Button variant="outline" size="sm">
                    <Key className="h-4 w-4 mr-2" />
                    Manage
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Appearance Settings */}
          <TabsContent value="appearance" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Theme Customization</CardTitle>
                <CardDescription>
                  Personalize your app with custom colors and styling
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => setShowThemePanel(true)} className="w-full">
                  <Palette className="h-4 w-4 mr-2" />
                  Open Theme Customizer
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Preview</CardTitle>
                <CardDescription>
                  See how your current theme looks
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg border-2" style={{ backgroundColor: 'var(--surface-color)', borderColor: 'var(--primary-color)' }}>
                    <div className="text-sm font-medium" style={{ color: 'var(--text-color)' }}>
                      Primary Element
                    </div>
                    <div className="text-xs mt-1" style={{ color: 'var(--text-color)', opacity: 0.7 }}>
                      Sample text in current theme
                    </div>
                  </div>
                  <div className="p-4 rounded-lg border-2" style={{ backgroundColor: 'var(--primary-color)' }}>
                    <div className="text-sm font-medium text-white">
                      Accent Element
                    </div>
                    <div className="text-xs mt-1 text-white" style={{ opacity: 0.8 }}>
                      Sample accent text
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notification Settings */}
          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Push Notifications</CardTitle>
                <CardDescription>
                  Configure how you receive notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Push Notifications</label>
                    <p className="text-sm text-gray-600">Receive push notifications on this device</p>
                  </div>
                  <Switch 
                    checked={settings.pushNotifications}
                    onCheckedChange={(checked) => updateSetting('pushNotifications', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Email Notifications</label>
                    <p className="text-sm text-gray-600">Receive notifications via email</p>
                  </div>
                  <Switch 
                    checked={settings.emailNotifications}
                    onCheckedChange={(checked) => updateSetting('emailNotifications', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Security Alerts</label>
                    <p className="text-sm text-gray-600">Get notified about security events</p>
                  </div>
                  <Switch 
                    checked={settings.securityAlerts}
                    onCheckedChange={(checked) => updateSetting('securityAlerts', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Transaction Alerts</label>
                    <p className="text-sm text-gray-600">Notifications for Bitcoin transactions</p>
                  </div>
                  <Switch 
                    checked={settings.transactionAlerts}
                    onCheckedChange={(checked) => updateSetting('transactionAlerts', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Marketing Emails</label>
                    <p className="text-sm text-gray-600">Product updates and news</p>
                  </div>
                  <Switch 
                    checked={settings.marketingEmails}
                    onCheckedChange={(checked) => updateSetting('marketingEmails', checked)}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Notification History</CardTitle>
                <CardDescription>
                  View your recent notifications
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full">
                  <Bell className="h-4 w-4 mr-2" />
                  View Notification History
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Settings */}
          <TabsContent value="security" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Authentication</CardTitle>
                <CardDescription>
                  Secure your wallet with biometric authentication
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Require Biometric</label>
                    <p className="text-sm text-gray-600">Use fingerprint or face ID to unlock</p>
                  </div>
                  <Switch 
                    checked={settings.requireBiometrics}
                    onCheckedChange={(checked) => updateSetting('requireBiometrics', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Auto-lock Timeout</label>
                    <p className="text-sm text-gray-600">Automatically lock after inactivity</p>
                  </div>
                  <Select 
                    value={settings.autoLockTimeout} 
                    onValueChange={(value) => updateSetting('autoLockTimeout', value)}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 minute</SelectItem>
                      <SelectItem value="5">5 minutes</SelectItem>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="60">1 hour</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Privacy</CardTitle>
                <CardDescription>
                  Control how your data is used
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Analytics</label>
                    <p className="text-sm text-gray-600">Help improve the app with usage data</p>
                  </div>
                  <Switch 
                    checked={settings.analyticsEnabled}
                    onCheckedChange={(checked) => updateSetting('analyticsEnabled', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Crash Reporting</label>
                    <p className="text-sm text-gray-600">Automatically send crash reports</p>
                  </div>
                  <Switch 
                    checked={settings.crashReporting}
                    onCheckedChange={(checked) => updateSetting('crashReporting', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Location Services</label>
                    <p className="text-sm text-gray-600">Use location for transaction context</p>
                  </div>
                  <Switch 
                    checked={settings.locationServices}
                    onCheckedChange={(checked) => updateSetting('locationServices', checked)}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Wallet Settings */}
          <TabsContent value="wallet" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Wallet Preferences</CardTitle>
                <CardDescription>
                  Configure wallet behavior and display
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Show Balances</label>
                    <p className="text-sm text-gray-600">Display balance amounts</p>
                  </div>
                  <Switch 
                    checked={settings.showBalances}
                    onCheckedChange={(checked) => updateSetting('showBalances', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Network Mode</label>
                    <p className="text-sm text-gray-600">Bitcoin network to use</p>
                  </div>
                  <Select 
                    value={settings.networkMode} 
                    onValueChange={(value) => updateSetting('networkMode', value)}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mainnet">Mainnet</SelectItem>
                      <SelectItem value="testnet">Testnet</SelectItem>
                      <SelectItem value="regtest">Regtest</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Backup & Recovery</CardTitle>
                <CardDescription>
                  Secure your wallet with proper backup
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button className="w-full" variant="outline">
                  <Key className="h-4 w-4 mr-2" />
                  Backup Wallet Seed
                </Button>
                <Button className="w-full" variant="outline">
                  <Smartphone className="h-4 w-4 mr-2" />
                  Setup Recovery Phrase
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Export Data</CardTitle>
                <CardDescription>
                  Download your transaction history and reports
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={exportData} className="w-full">
                  <Download className="h-4 w-4 mr-2" />
                  Export Data & Reports
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Advanced Settings */}
          <TabsContent value="advanced" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Developer Options</CardTitle>
                <CardDescription>
                  Advanced settings for power users
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Debug Mode</label>
                    <p className="text-sm text-gray-600">Enable detailed logging</p>
                  </div>
                  <Switch 
                    checked={settings.debugMode}
                    onCheckedChange={(checked) => updateSetting('debugMode', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-sm font-medium">Experimental Features</label>
                    <p className="text-sm text-gray-600">Try new features before release</p>
                  </div>
                  <Switch 
                    checked={settings.experimentalFeatures}
                    onCheckedChange={(checked) => updateSetting('experimentalFeatures', checked)}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>System Information</CardTitle>
                <CardDescription>
                  App version and system details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">App Version</span>
                  <span className="text-sm font-medium">v1.0.0</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Build</span>
                  <span className="text-sm font-medium">2024.11.14</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Bitcoin Core</span>
                  <span className="text-sm font-medium">v25.0</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Lightning Version</span>
                  <span className="text-sm font-medium">v0.17.0</span>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Theme Customization Panel */}
        <ThemeCustomizationPanel 
          open={showThemePanel}
          onOpenChange={setShowThemePanel}
        />

        {/* Export Dialog */}
        <div className="sr-only">
          <ExportDialog 
            open={showExportDialog}
            onOpenChange={setShowExportDialog}
            transactions={transactions}
            balances={{ bitcoin: bitcoinBalance, lightning: lightningBalance }}
          />
        </div>
      </div>
    </div>
  )
}