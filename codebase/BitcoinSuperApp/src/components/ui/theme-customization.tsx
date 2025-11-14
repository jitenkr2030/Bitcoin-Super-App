'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { useTheme } from 'next-themes'

// Theme customization options
export interface ThemeCustomization {
  primaryColor: string
  secondaryColor: string
  accentColor: string
  backgroundColor: string
  surfaceColor: string
  textColor: string
  borderRadius: 'none' | 'sm' | 'md' | 'lg' | 'xl'
  fontSize: 'sm' | 'md' | 'lg'
  density: 'compact' | 'comfortable' | 'spacious'
  animations: boolean
  shadows: boolean
}

// Default theme customization
const defaultCustomization: ThemeCustomization = {
  primaryColor: '#f97316', // Orange-500
  secondaryColor: '#eab308', // Yellow-500
  accentColor: '#3b82f6', // Blue-500
  backgroundColor: '#ffffff',
  surfaceColor: '#f8fafc',
  textColor: '#1f2937',
  borderRadius: 'md',
  fontSize: 'md',
  density: 'comfortable',
  animations: true,
  shadows: true
}

// Predefined color schemes
export const colorSchemes = {
  bitcoin: {
    name: 'Bitcoin Orange',
    primaryColor: '#f7931a',
    secondaryColor: '#ffb347',
    accentColor: '#ff8c00',
    backgroundColor: '#ffffff',
    surfaceColor: '#fff7ed',
    textColor: '#1f2937'
  },
  lightning: {
    name: 'Lightning Yellow',
    primaryColor: '#fbbf24',
    secondaryColor: '#f59e0b',
    accentColor: '#d97706',
    backgroundColor: '#ffffff',
    surfaceColor: '#fffbeb',
    textColor: '#1f2937'
  },
  ocean: {
    name: 'Ocean Blue',
    primaryColor: '#0ea5e9',
    secondaryColor: '#0284c7',
    accentColor: '#0369a1',
    backgroundColor: '#ffffff',
    surfaceColor: '#f0f9ff',
    textColor: '#1f2937'
  },
  forest: {
    name: 'Forest Green',
    primaryColor: '#22c55e',
    secondaryColor: '#16a34a',
    accentColor: '#15803d',
    backgroundColor: '#ffffff',
    surfaceColor: '#f0fdf4',
    textColor: '#1f2937'
  },
  purple: {
    name: 'Purple Galaxy',
    primaryColor: '#a855f7',
    secondaryColor: '#9333ea',
    accentColor: '#7c3aed',
    backgroundColor: '#ffffff',
    surfaceColor: '#faf5ff',
    textColor: '#1f2937'
  },
  dark: {
    name: 'Dark Mode',
    primaryColor: '#f97316',
    secondaryColor: '#fbbf24',
    accentColor: '#3b82f6',
    backgroundColor: '#0f172a',
    surfaceColor: '#1e293b',
    textColor: '#f1f5f9'
  }
}

interface ThemeCustomizationContextType {
  customization: ThemeCustomization
  updateCustomization: (customization: Partial<ThemeCustomization>) => void
  resetCustomization: () => void
  applyColorScheme: (schemeName: keyof typeof colorSchemes) => void
  isDark: boolean
}

const ThemeCustomizationContext = createContext<ThemeCustomizationContextType | undefined>(undefined)

export function ThemeCustomizationProvider({ children }: { children: React.ReactNode }) {
  const { theme, setTheme, resolvedTheme } = useTheme()
  const [customization, setCustomization] = useState<ThemeCustomization>(defaultCustomization)

  // Load saved customization from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('bitcoin-app-theme-customization')
    if (saved) {
      try {
        const parsedCustomization = JSON.parse(saved)
        setCustomization({ ...defaultCustomization, ...parsedCustomization })
      } catch (error) {
        console.error('Failed to parse saved theme customization:', error)
      }
    }
  }, [])

  // Apply customization to CSS variables
  useEffect(() => {
    const root = document.documentElement
    
    // Set CSS custom properties
    root.style.setProperty('--primary-color', customization.primaryColor)
    root.style.setProperty('--secondary-color', customization.secondaryColor)
    root.style.setProperty('--accent-color', customization.accentColor)
    root.style.setProperty('--background-color', customization.backgroundColor)
    root.style.setProperty('--surface-color', customization.surfaceColor)
    root.style.setProperty('--text-color', customization.textColor)
    
    // Border radius
    const radiusMap = {
      none: '0px',
      sm: '4px',
      md: '8px',
      lg: '12px',
      xl: '16px'
    }
    root.style.setProperty('--border-radius', radiusMap[customization.borderRadius])
    
    // Font size
    const fontSizeMap = {
      sm: '14px',
      md: '16px',
      lg: '18px'
    }
    root.style.setProperty('--font-size', fontSizeMap[customization.fontSize])
    
    // Density
    const densityMap = {
      compact: '8px',
      comfortable: '12px',
      spacious: '16px'
    }
    root.style.setProperty('--spacing', densityMap[customization.density])
    
    // Animations
    root.style.setProperty('--animation-duration', customization.animations ? '0.2s' : '0s')
    
    // Shadows
    root.style.setProperty('--shadow-intensity', customization.shadows ? '1' : '0')
  }, [customization])

  const updateCustomization = (updates: Partial<ThemeCustomization>) => {
    const newCustomization = { ...customization, ...updates }
    setCustomization(newCustomization)
    localStorage.setItem('bitcoin-app-theme-customization', JSON.stringify(newCustomization))
  }

  const resetCustomization = () => {
    setCustomization(defaultCustomization)
    localStorage.removeItem('bitcoin-app-theme-customization')
  }

  const applyColorScheme = (schemeName: keyof typeof colorSchemes) => {
    const scheme = colorSchemes[schemeName]
    updateCustomization({
      primaryColor: scheme.primaryColor,
      secondaryColor: scheme.secondaryColor,
      accentColor: scheme.accentColor,
      backgroundColor: scheme.backgroundColor,
      surfaceColor: scheme.surfaceColor,
      textColor: scheme.textColor
    })
    
    // Update theme mode if it's a dark scheme
    if (schemeName === 'dark') {
      setTheme('dark')
    } else if (resolvedTheme === 'dark') {
      setTheme('light')
    }
  }

  const isDark = resolvedTheme === 'dark'

  const value: ThemeCustomizationContextType = {
    customization,
    updateCustomization,
    resetCustomization,
    applyColorScheme,
    isDark
  }

  return (
    <ThemeCustomizationContext.Provider value={value}>
      {children}
    </ThemeCustomizationContext.Provider>
  )
}

export function useThemeCustomization() {
  const context = useContext(ThemeCustomizationContext)
  if (context === undefined) {
    throw new Error('useThemeCustomization must be used within a ThemeCustomizationProvider')
  }
  return context
}

// Theme customization panel component
export function ThemeCustomizationPanel({ open, onOpenChange }: { 
  open: boolean
  onOpenChange: (open: boolean) => void 
}) {
  const { customization, updateCustomization, resetCustomization, applyColorScheme, isDark } = useThemeCustomization()
  const { theme, setTheme } = useTheme()

  const ColorPicker = ({ 
    label, 
    value, 
    onChange 
  }: { 
    label: string
    value: string
    onChange: (color: string) => void 
  }) => (
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <div className="flex items-center gap-3">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-10 h-10 rounded-lg border border-gray-300 cursor-pointer"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm"
          placeholder="#f97316"
        />
      </div>
    </div>
  )

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b">
          <h2 className="text-xl font-semibold">Theme Customization</h2>
          <p className="text-sm text-gray-600">Personalize your Bitcoin Super App experience</p>
        </div>

        <div className="p-6 space-y-8">
          {/* Color Schemes */}
          <div>
            <h3 className="text-lg font-medium mb-4">Color Schemes</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {Object.entries(colorSchemes).map(([key, scheme]) => (
                <button
                  key={key}
                  onClick={() => applyColorScheme(key as keyof typeof colorSchemes)}
                  className="p-3 rounded-lg border-2 transition-all hover:shadow-md text-left"
                  style={{
                    borderColor: scheme.primaryColor,
                    backgroundColor: scheme.surfaceColor
                  }}
                >
                  <div className="font-medium text-sm">{scheme.name}</div>
                  <div className="flex gap-1 mt-2">
                    <div 
                      className="w-4 h-4 rounded-full" 
                      style={{ backgroundColor: scheme.primaryColor }}
                    />
                    <div 
                      className="w-4 h-4 rounded-full" 
                      style={{ backgroundColor: scheme.secondaryColor }}
                    />
                    <div 
                      className="w-4 h-4 rounded-full" 
                      style={{ backgroundColor: scheme.accentColor }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Colors */}
          <div>
            <h3 className="text-lg font-medium mb-4">Custom Colors</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ColorPicker
                label="Primary Color"
                value={customization.primaryColor}
                onChange={(color) => updateCustomization({ primaryColor: color })}
              />
              <ColorPicker
                label="Secondary Color"
                value={customization.secondaryColor}
                onChange={(color) => updateCustomization({ secondaryColor: color })}
              />
              <ColorPicker
                label="Accent Color"
                value={customization.accentColor}
                onChange={(color) => updateCustomization({ accentColor: color })}
              />
              <ColorPicker
                label="Background Color"
                value={customization.backgroundColor}
                onChange={(color) => updateCustomization({ backgroundColor: color })}
              />
              <ColorPicker
                label="Surface Color"
                value={customization.surfaceColor}
                onChange={(color) => updateCustomization({ surfaceColor: color })}
              />
              <ColorPicker
                label="Text Color"
                value={customization.textColor}
                onChange={(color) => updateCustomization({ textColor: color })}
              />
            </div>
          </div>

          {/* Appearance Settings */}
          <div>
            <h3 className="text-lg font-medium mb-4">Appearance</h3>
            <div className="space-y-4">
              {/* Theme Mode */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Theme Mode
                </label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="system">System</option>
                </select>
              </div>

              {/* Border Radius */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Border Radius
                </label>
                <select
                  value={customization.borderRadius}
                  onChange={(e) => updateCustomization({ borderRadius: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="none">None</option>
                  <option value="sm">Small</option>
                  <option value="md">Medium</option>
                  <option value="lg">Large</option>
                  <option value="xl">Extra Large</option>
                </select>
              </div>

              {/* Font Size */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Font Size
                </label>
                <select
                  value={customization.fontSize}
                  onChange={(e) => updateCustomization({ fontSize: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="sm">Small</option>
                  <option value="md">Medium</option>
                  <option value="lg">Large</option>
                </select>
              </div>

              {/* Density */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Interface Density
                </label>
                <select
                  value={customization.density}
                  onChange={(e) => updateCustomization({ density: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="compact">Compact</option>
                  <option value="comfortable">Comfortable</option>
                  <option value="spacious">Spacious</option>
                </select>
              </div>
            </div>
          </div>

          {/* Animation Settings */}
          <div>
            <h3 className="text-lg font-medium mb-4">Animations & Effects</h3>
            <div className="space-y-3">
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={customization.animations}
                  onChange={(e) => updateCustomization({ animations: e.target.checked })}
                  className="rounded"
                />
                <span className="text-sm font-medium">Enable Animations</span>
              </label>
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={customization.shadows}
                  onChange={(e) => updateCustomization({ shadows: e.target.checked })}
                  className="rounded"
                />
                <span className="text-sm font-medium">Enable Shadows</span>
              </label>
            </div>
          </div>
        </div>

        <div className="flex justify-between p-6 border-t bg-gray-50">
          <button
            onClick={resetCustomization}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 transition-colors"
          >
            Reset to Default
          </button>
          <button
            onClick={() => onOpenChange(false)}
            className="px-6 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors"
          >
            Apply Changes
          </button>
        </div>
      </div>
    </div>
  )
}