import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import { z } from 'zod'
import { startOfDay, endOfDay, subDays, format, eachDayOfInterval } from 'date-fns'

/**
 * Advanced Analytics API
 * Provides machine learning insights, transaction patterns, and network statistics
 */

// Schemas
const analyticsQuerySchema = z.object({
  timeframe: z.enum(['1d', '7d', '30d', '90d', '1y', 'all']).default('30d'),
  walletType: z.enum(['personal', 'business', 'savings', 'lightning']).optional(),
  includePredictions: z.boolean().default(true),
  granularity: z.enum(['hour', 'day', 'week', 'month']).default('day')
})

const insightsQuerySchema = z.object({
  type: z.enum(['spending', 'saving', 'earning', 'network']).default('spending'),
  limit: z.number().min(1).max(100).default(10)
})

// Type definitions
type AnalyticsQuery = z.infer<typeof analyticsQuerySchema>
type InsightsQuery = z.infer<typeof insightsQuerySchema>

interface TransactionPattern {
  frequency: 'daily' | 'weekly' | 'monthly' | 'irregular'
  averageAmount: number
  peakHours: number[]
  peakDays: string[]
  mostCommonRecipients: Array<{ address: string; count: number; total: number }>
  seasonalityScore: number // 0-1, higher means more seasonal
}

interface SpendingInsight {
  category: string
  amount: number
  percentage: number
  trend: 'increasing' | 'decreasing' | 'stable'
  prediction: number // Predicted next period amount
  confidence: number // 0-1 confidence level
}

interface NetworkInsight {
  averageFee: number
  averageConfirmationTime: number
  networkUtilization: number
  mempoolSize: number
  difficulty: number
  hashRate: string
  nextDifficultyAdjustment: number
}

/**
 * Calculate transaction patterns and frequency analysis
 */
async function analyzeTransactionPatterns(
  userId: string,
  timeframe: string
): Promise<TransactionPattern> {
  const startDate = getStartDate(timeframe)
  
  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      type: 'SEND',
      createdAt: { gte: startDate }
    },
    orderBy: { createdAt: 'asc' }
  })
  
  if (transactions.length === 0) {
    return {
      frequency: 'irregular',
      averageAmount: 0,
      peakHours: [],
      peakDays: [],
      mostCommonRecipients: [],
      seasonalityScore: 0
    }
  }
  
  // Analyze transaction frequency
  const intervals = transactions.map((tx, index) => {
    if (index === 0) return 0
    return transactions[index].createdAt.getTime() - transactions[index - 1].createdAt.getTime()
  })
  
  const avgInterval = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length
  const avgDays = avgInterval / (1000 * 60 * 60 * 24)
  
  let frequency: TransactionPattern['frequency']
  if (avgDays <= 1.5) frequency = 'daily'
  else if (avgDays <= 10) frequency = 'weekly'
  else if (avgDays <= 40) frequency = 'monthly'
  else frequency = 'irregular'
  
  // Calculate peak hours
  const hourCounts = new Array(24).fill(0)
  transactions.forEach(tx => {
    const hour = tx.createdAt.getHours()
    hourCounts[hour]++
  })
  
  const peakHours = hourCounts
    .map((count, hour) => ({ hour, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
    .map(item => item.hour)
  
  // Calculate peak days
  const dayCounts = new Array(7).fill(0)
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  
  transactions.forEach(tx => {
    const day = tx.createdAt.getDay()
    dayCounts[day]++
  })
  
  const peakDays = dayCounts
    .map((count, day) => ({ day: dayNames[day], count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
    .map(item => item.day)
  
  // Analyze common recipients
  const recipientMap = new Map<string, { count: number; total: number }>()
  
  transactions.forEach(tx => {
    if (tx.address) {
      const existing = recipientMap.get(tx.address) || { count: 0, total: 0 }
      recipientMap.set(tx.address, {
        count: existing.count + 1,
        total: existing.total + Number(tx.amount)
      })
    }
  })
  
  const mostCommonRecipients = Array.from(recipientMap.entries())
    .map(([address, stats]) => ({ address, ...stats }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
  
  // Calculate seasonality score (simplified)
  const monthlyCounts = new Array(12).fill(0)
  transactions.forEach(tx => {
    monthlyCounts[tx.createdAt.getMonth()]++
  })
  
  const monthlyAvg = monthlyCounts.reduce((sum, count) => sum + count, 0) / 12
  const variance = monthlyCounts.reduce((sum, count) => sum + Math.pow(count - monthlyAvg, 2), 0) / 12
  const seasonalityScore = Math.min(variance / monthlyAvg, 1)
  
  const totalAmount = transactions.reduce((sum, tx) => sum + Number(tx.amount), 0)
  const averageAmount = totalAmount / transactions.length
  
  return {
    frequency,
    averageAmount: averageAmount / 100000000, // Convert to BTC
    peakHours,
    peakDays,
    mostCommonRecipients,
    seasonalityScore
  }
}

/**
 * Generate spending insights with predictions
 */
async function generateSpendingInsights(
  userId: string,
  timeframe: string
): Promise<SpendingInsight[]> {
  const startDate = getStartDate(timeframe)
  
  // Get transactions grouped by categories
  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      type: 'SEND',
      createdAt: { gte: startDate }
    },
    orderBy: { createdAt: 'asc' }
  })
  
  // Categorize transactions based on recipients and descriptions
  const categories = new Map<string, { amount: number; count: number; transactions: any[] }>()
  
  transactions.forEach(tx => {
    let category = tx.category || 'uncategorized'
    
    // Simple categorization logic
    if (!tx.category) {
      if (tx.description?.toLowerCase().includes('merchant') || tx.description?.toLowerCase().includes('store')) {
        category = 'shopping'
      } else if (tx.description?.toLowerCase().includes('salary') || tx.description?.toLowerCase().includes('income')) {
        category = 'income'
      } else if (tx.description?.toLowerCase().includes('food') || tx.description?.toLowerCase().includes('restaurant')) {
        category = 'food'
      } else if (tx.description?.toLowerCase().includes('gas') || tx.description?.toLowerCase().includes('fuel')) {
        category = 'transportation'
      } else {
        category = 'other'
      }
    }
    
    const existing = categories.get(category) || { amount: 0, count: 0, transactions: [] }
    categories.set(category, {
      amount: existing.amount + Number(tx.amount),
      count: existing.count + 1,
      transactions: [...existing.transactions, tx]
    })
  })
  
  const totalSpending = Array.from(categories.values())
    .reduce((sum, cat) => sum + cat.amount, 0)
  
  // Calculate insights for each category
  const insights: SpendingInsight[] = []
  
  for (const [category, data] of categories.entries()) {
    const percentage = (data.amount / totalSpending) * 100
    const avgAmount = data.amount / data.count
    
    // Simple trend calculation
    const recentHalf = data.transactions.slice(-Math.ceil(data.transactions.length / 2))
    const olderHalf = data.transactions.slice(0, Math.floor(data.transactions.length / 2))
    
    const recentAvg = recentHalf.reduce((sum, tx) => sum + Number(tx.amount), 0) / recentHalf.length
    const olderAvg = olderHalf.reduce((sum, tx) => sum + Number(tx.amount), 0) / olderHalf.length
    
    let trend: SpendingInsight['trend']
    if (recentAvg > olderAvg * 1.1) trend = 'increasing'
    else if (recentAvg < olderAvg * 0.9) trend = 'decreasing'
    else trend = 'stable'
    
    // Simple prediction (linear trend)
    const trendMultiplier = recentAvg / olderAvg
    const predictedAmount = recentAvg * trendMultiplier
    
    // Confidence based on data consistency
    const consistency = Math.min(data.transactions.length / 10, 1)
    const confidence = Math.min(consistency * (trend === 'stable' ? 0.8 : 0.6), 0.9)
    
    insights.push({
      category,
      amount: data.amount / 100000000, // Convert to BTC
      percentage,
      trend,
      prediction: predictedAmount / 100000000,
      confidence
    })
  }
  
  // Sort by spending amount
  return insights.sort((a, b) => b.amount - a.amount).slice(0, 10)
}

/**
 * Get network statistics and insights
 */
async function getNetworkInsights(): Promise<NetworkInsight> {
  // This would integrate with actual Bitcoin network APIs
  // For now, returning mock data with realistic values
  
  const avgFee = Math.random() * 50 + 10 // 10-60 sat/vB
  const avgConfirmationTime = Math.random() * 60 + 10 // 10-70 minutes
  
  return {
    averageFee: Math.round(avgFee),
    averageConfirmationTime: Math.round(avgConfirmationTime),
    networkUtilization: Math.random() * 100,
    mempoolSize: Math.floor(Math.random() * 50000000 + 5000000), // 5M - 55M bytes
    difficulty: Math.floor(Math.random() * 100000000000 + 50000000000), // ~50-150T
    hashRate: `${(Math.random() * 200 + 300).toFixed(1)} EH/s`,
    nextDifficultyAdjustment: (Math.random() - 0.5) * 10 // -5% to +5%
  }
}

/**
 * Get date range based on timeframe
 */
function getStartDate(timeframe: string): Date {
  const now = new Date()
  switch (timeframe) {
    case '1d': return subDays(now, 1)
    case '7d': return subDays(now, 7)
    case '30d': return subDays(now, 30)
    case '90d': return subDays(now, 90)
    case '1y': return subDays(now, 365)
    default: return subDays(now, 365)
  }
}

/**
 * Calculate time series data for charts
 */
async function getTimeSeriesData(
  userId: string,
  timeframe: string,
  granularity: string
): Promise<Array<{ date: string; value: number; type: 'sent' | 'received' }>> {
  const startDate = getStartDate(timeframe)
  const endDate = new Date()
  
  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      createdAt: { gte: startDate }
    },
    orderBy: { createdAt: 'asc' }
  })
  
  // Group transactions by time period
  const groupedData = new Map<string, { sent: number; received: number }>()
  
  transactions.forEach(tx => {
    let key: string
    const date = tx.createdAt
    
    switch (granularity) {
      case 'hour':
        key = format(date, 'yyyy-MM-dd HH:00')
        break
      case 'day':
        key = format(date, 'yyyy-MM-dd')
        break
      case 'week':
        key = format(date, 'yyyy-ww')
        break
      case 'month':
        key = format(date, 'yyyy-MM')
        break
      default:
        key = format(date, 'yyyy-MM-dd')
    }
    
    const existing = groupedData.get(key) || { sent: 0, received: 0 }
    
    if (tx.type === 'SEND') {
      existing.sent += Number(tx.amount)
    } else if (tx.type === 'RECEIVE') {
      existing.received += Number(tx.amount)
    }
    
    groupedData.set(key, existing)
  })
  
  // Convert to array format
  const result: Array<{ date: string; value: number; type: 'sent' | 'received' }> = []
  
  for (const [date, data] of groupedData.entries()) {
    if (data.sent > 0) {
      result.push({
        date,
        value: data.sent / 100000000, // Convert to BTC
        type: 'sent'
      })
    }
    if (data.received > 0) {
      result.push({
        date,
        value: data.received / 100000000,
        type: 'received'
      })
    }
  }
  
  return result.sort((a, b) => a.date.localeCompare(b.date))
}

/**
 * GET: Retrieve analytics data
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action') || 'overview'
    const userId = session.user.id
    
    switch (action) {
      case 'overview': {
        const query = analyticsQuerySchema.parse({
          timeframe: searchParams.get('timeframe') || '30d',
          walletType: searchParams.get('walletType') || undefined,
          includePredictions: searchParams.get('includePredictions') === 'true',
          granularity: searchParams.get('granularity') || 'day'
        })
        
        // Get basic statistics
        const startDate = getStartDate(query.timeframe)
        const whereClause: any = {
          userId,
          createdAt: { gte: startDate }
        }
        
        if (query.walletType) {
          whereClause.wallet = {
            type: query.walletType.toUpperCase()
          }
        }
        
        const transactions = await prisma.transaction.findMany({
          where: whereClause,
          select: {
            type: true,
            amount: true,
            fee: true,
            status: true,
            createdAt: true
          }
        })
        
        const totalSent = transactions
          .filter(tx => tx.type === 'SEND')
          .reduce((sum, tx) => sum + Number(tx.amount), 0)
        
        const totalReceived = transactions
          .filter(tx => tx.type === 'RECEIVE')
          .reduce((sum, tx) => sum + Number(tx.amount), 0)
        
        const totalFees = transactions
          .reduce((sum, tx) => sum + Number(tx.fee), 0)
        
        const transactionCount = transactions.length
        
        // Get patterns and insights
        const [patterns, insights, networkStats, timeSeries] = await Promise.all([
          analyzeTransactionPatterns(userId, query.timeframe),
          query.includePredictions ? generateSpendingInsights(userId, query.timeframe) : [],
          getNetworkInsights(),
          query.includePredictions ? getTimeSeriesData(userId, query.timeframe, query.granularity) : []
        ])
        
        return NextResponse.json({
          summary: {
            totalSent: totalSent / 100000000,
            totalReceived: totalReceived / 100000000,
            totalFees: totalFees / 100000000,
            transactionCount,
            netFlow: (totalReceived - totalSent) / 100000000
          },
          patterns,
          insights,
          network: networkStats,
          timeSeries: query.includePredictions ? timeSeries : undefined,
          timeframe: query.timeframe,
          generatedAt: new Date().toISOString()
        })
      }
      
      case 'patterns': {
        const timeframe = searchParams.get('timeframe') || '30d'
        const patterns = await analyzeTransactionPatterns(userId, timeframe)
        
        return NextResponse.json({
          patterns,
          timeframe
        })
      }
      
      case 'insights': {
        const query = insightsQuerySchema.parse({
          type: searchParams.get('type') || 'spending',
          limit: parseInt(searchParams.get('limit') || '10')
        })
        
        let insights: any[] = []
        
        switch (query.type) {
          case 'spending':
            insights = await generateSpendingInsights(userId, '30d')
            break
          case 'network':
            insights = [await getNetworkInsights()]
            break
          default:
            insights = []
        }
        
        return NextResponse.json({
          insights: insights.slice(0, query.limit),
          type: query.type
        })
      }
      
      case 'network': {
        const networkStats = await getNetworkInsights()
        return NextResponse.json(networkStats)
      }
      
      case 'timeseries': {
        const query = analyticsQuerySchema.parse({
          timeframe: searchParams.get('timeframe') || '30d',
          granularity: searchParams.get('granularity') || 'day'
        })
        
        const timeSeries = await getTimeSeriesData(userId, query.timeframe, query.granularity)
        
        return NextResponse.json({
          timeSeries,
          timeframe: query.timeframe,
          granularity: query.granularity
        })
      }
      
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
    
  } catch (error) {
    console.error('Analytics GET error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid query parameters', details: error.errors },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to retrieve analytics data' },
      { status: 500 }
    )
  }
}

/**
 * POST: Generate custom analytics report
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const { action } = body
    
    switch (action) {
      case 'export': {
        const query = analyticsQuerySchema.parse(body)
        const userId = session.user.id
        
        // Generate comprehensive report
        const report = await generateComprehensiveReport(userId, query)
        
        return NextResponse.json({
          success: true,
          report,
          exportId: crypto.randomUUID(),
          generatedAt: new Date().toISOString()
        })
      }
      
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
    
  } catch (error) {
    console.error('Analytics POST error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to process analytics request' },
      { status: 500 }
    )
  }
}

/**
 * Generate comprehensive analytics report
 */
async function generateComprehensiveReport(
  userId: string,
  query: AnalyticsQuery
): Promise<any> {
  const [patterns, insights, networkStats, timeSeries] = await Promise.all([
    analyzeTransactionPatterns(userId, query.timeframe),
    generateSpendingInsights(userId, query.timeframe),
    getNetworkInsights(),
    getTimeSeriesData(userId, query.timeframe, query.granularity)
  ])
  
  return {
    metadata: {
      timeframe: query.timeframe,
      granularity: query.granularity,
      generatedAt: new Date().toISOString(),
      userId
    },
    summary: {
      totalPatterns: Object.keys(patterns).length,
      totalInsights: insights.length,
      hasNetworkData: true
    },
    patterns,
    insights,
    network: networkStats,
    timeSeries,
    recommendations: generateRecommendations(patterns, insights)
  }
}

/**
 * Generate personalized recommendations
 */
function generateRecommendations(patterns: TransactionPattern, insights: SpendingInsight[]): string[] {
  const recommendations: string[] = []
  
  if (patterns.frequency === 'irregular') {
    recommendations.push('Consider setting up recurring payments for regular expenses to optimize transaction fees')
  }
  
  if (patterns.seasonalityScore > 0.7) {
    recommendations.push('Your spending shows strong seasonal patterns - consider budget planning for peak periods')
  }
  
  const highSpendingCategory = insights.find(insight => insight.percentage > 30)
  if (highSpendingCategory) {
    recommendations.push(`Consider monitoring ${highSpendingCategory.category} spending (${highSpendingCategory.percentage.toFixed(1)}% of total)`)
  }
  
  if (patterns.peakHours.length > 0) {
    recommendations.push(`Peak transaction hours: ${patterns.peakHours.join(', ')} - consider batch processing during off-peak hours`)
  }
  
  return recommendations
}