'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  User, 
  Building2, 
  PiggyBank,
  Wallet as WalletIcon
} from 'lucide-react'
import { useWalletStore } from '@/lib/store'

export function WalletSwitcher() {
  const { currentWallet, setCurrentWallet } = useWalletStore()

  const wallets = [
    {
      id: 'personal' as const,
      name: 'Personal',
      description: 'For everyday Bitcoin transactions',
      icon: User,
      color: 'bg-blue-500'
    },
    {
      id: 'business' as const,
      name: 'Business',
      description: 'For business payments and invoices',
      icon: Building2,
      color: 'bg-green-500'
    },
    {
      id: 'savings' as const,
      name: 'Savings',
      description: 'For long-term Bitcoin storage',
      icon: PiggyBank,
      color: 'bg-purple-500'
    }
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <WalletIcon className="h-5 w-5" />
          Wallet Type
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {wallets.map((wallet) => {
            const Icon = wallet.icon
            const isActive = currentWallet === wallet.id
            
            return (
              <Button
                key={wallet.id}
                variant={isActive ? "default" : "outline"}
                className={`
                  h-auto p-4 flex flex-col items-center gap-3 text-center
                  ${isActive ? 'ring-2 ring-blue-500' : ''}
                `}
                onClick={() => setCurrentWallet(wallet.id)}
              >
                <div className={`p-2 rounded-full ${wallet.color} ${isActive ? 'bg-opacity-90' : 'bg-opacity-20'}`}>
                  <Icon className={`h-6 w-6 ${isActive ? 'text-white' : 'text-current'}`} />
                </div>
                <div>
                  <p className="font-semibold">{wallet.name}</p>
                  <p className="text-xs opacity-70 mt-1">{wallet.description}</p>
                </div>
              </Button>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}