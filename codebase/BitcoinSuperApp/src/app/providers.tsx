'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from 'next-themes'
import { Toaster } from 'sonner'
import { useState } from 'react'
import { NotificationProvider } from '@/components/ui/notification'
import { ThemeCustomizationProvider } from '@/components/ui/theme-customization'

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 minute
            retry: 1,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <ThemeCustomizationProvider>
          <NotificationProvider>
            {children}
            <Toaster position="top-right" richColors closeButton />
          </NotificationProvider>
        </ThemeCustomizationProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
