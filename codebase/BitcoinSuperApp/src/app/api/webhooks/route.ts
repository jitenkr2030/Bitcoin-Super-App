import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/db'
import { z } from 'zod'
import crypto from 'crypto'
import axios from 'axios'

/**
 * Webhooks API
 * Manages webhook registrations and deliveries for real-time external notifications
 */

// Schemas
const webhookRegistrationSchema = z.object({
  name: z.string().min(1).max(100),
  url: z.string().url(),
  event: z.enum([
    'TRANSACTION_CREATED',
    'TRANSACTION_CONFIRMED',
    'TRANSACTION_FAILED',
    'PAYMENT_RECEIVED',
    'PAYMENT_SENT',
    'INVOICE_CREATED',
    'INVOICE_PAID',
    'WALLET_BALANCE_CHANGED',
    'PRICE_ALERT_TRIGGERED'
  ]),
  description: z.string().max(500).optional(),
  active: z.boolean().default(true)
})

const webhookTestSchema = z.object({
  webhookId: z.string().uuid(),
  customPayload: z.record(z.any()).optional()
})

// Type definitions
type WebhookRegistration = z.infer<typeof webhookRegistrationSchema>
type WebhookTest = z.infer<typeof webhookTestSchema>

interface WebhookDeliveryResult {
  deliveryId: string
  status: 'pending' | 'delivered' | 'failed'
  responseCode?: number
  responseBody?: string
  duration: number
  error?: string
}

/**
 * Generate HMAC SHA256 signature for webhook payload
 */
function generateSignature(payload: string, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(payload, 'utf8')
    .digest('hex')
}

/**
 * Send webhook payload to external URL
 */
async function deliverWebhook(
  webhookId: string,
  event: string,
  payload: any,
  url: string,
  secret: string,
  retryCount: number = 0
): Promise<WebhookDeliveryResult> {
  const deliveryId = crypto.randomUUID()
  const startTime = Date.now()
  
  try {
    // Add signature header
    const payloadString = JSON.stringify(payload)
    const signature = generateSignature(payloadString, secret)
    
    // Prepare headers
    const headers = {
      'Content-Type': 'application/json',
      'User-Agent': 'BitcoinSuperApp-Webhook/1.0',
      'X-Webhook-Event': event,
      'X-Webhook-Delivery': deliveryId,
      'X-Webhook-Signature': signature,
      'X-Webhook-Timestamp': new Date().toISOString()
    }
    
    // Send webhook
    const response = await axios.post(url, payload, {
      headers,
      timeout: 30000, // 30 seconds
      validateStatus: (status) => status < 500 // Don't throw on 4xx errors
    })
    
    const duration = Date.now() - startTime
    
    // Save delivery record
    await prisma.webhookDelivery.create({
      data: {
        id: deliveryId,
        webhookId,
        event: event as any,
        payload,
        response: response.data ? JSON.stringify(response.data) : null,
        statusCode: response.status,
        success: response.status >= 200 && response.status < 300,
        duration,
        retryCount
      }
    })
    
    // Update webhook last triggered
    await prisma.webhook.update({
      where: { id: webhookId },
      data: { 
        lastTriggered: new Date(),
        retryCount: 0 // Reset retry count on successful delivery
      }
    })
    
    return {
      deliveryId,
      status: response.status >= 200 && response.status < 300 ? 'delivered' : 'failed',
      responseCode: response.status,
      responseBody: response.data ? JSON.stringify(response.data) : undefined,
      duration
    }
    
  } catch (error) {
    const duration = Date.now() - startTime
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    
    // Save failed delivery record
    await prisma.webhookDelivery.create({
      data: {
        id: deliveryId,
        webhookId,
        event: event as any,
        payload,
        response: null,
        statusCode: null,
        success: false,
        duration,
        retryCount
      }
    })
    
    return {
      deliveryId,
      status: 'failed',
      duration,
      error: errorMessage
    }
  }
}

/**
 * Trigger webhooks for a specific event
 */
async function triggerWebhooks(
  userId: string,
  event: string,
  payload: any
): Promise<WebhookDeliveryResult[]> {
  const webhooks = await prisma.webhook.findMany({
    where: {
      userId,
      event: event as any,
      active: true
    }
  })
  
  const deliveryPromises = webhooks.map(webhook => 
    deliverWebhook(webhook.id, event, payload, webhook.url, webhook.secret)
  )
  
  return await Promise.all(deliveryPromises)
}

/**
 * Schedule webhook retry for failed deliveries
 */
async function scheduleWebhookRetry(deliveryId: string): Promise<void> {
  // This would integrate with a job queue system like Bull or Redis
  // For now, we'll just log the retry scheduling
  console.log(`Scheduling retry for webhook delivery: ${deliveryId}`)
}

/**
 * GET: Retrieve webhooks and delivery history
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action') || 'webhooks'
    const webhookId = searchParams.get('webhookId')
    const event = searchParams.get('event')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')
    const userId = session.user.id
    
    switch (action) {
      case 'webhooks': {
        // Get user's webhooks
        const webhooks = await prisma.webhook.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          include: {
            _count: {
              select: { webhookDeliveries: true }
            }
          }
        })
        
        // Add delivery statistics
        const webhooksWithStats = await Promise.all(
          webhooks.map(async (webhook) => {
            const deliveries = await prisma.webhookDelivery.groupBy({
              by: ['success'],
              where: { webhookId: webhook.id },
              _count: { _all: true }
            })
            
            const stats = {
              total: deliveries.reduce((sum, d) => sum + d._count._all, 0),
              successful: deliveries.find(d => d.success)?. _count._all || 0,
              failed: deliveries.find(d => !d.success)?._count._all || 0
            }
            
            return {
              ...webhook,
              deliveryStats: stats
            }
          })
        )
        
        return NextResponse.json({
          webhooks: webhooksWithStats,
          count: webhooksWithStats.length
        })
      }
      
      case 'deliveries': {
        // Get webhook deliveries
        const whereClause: any = {}
        
        if (webhookId) {
          const webhook = await prisma.webhook.findFirst({
            where: { id: webhookId, userId }
          })
          if (!webhook) {
            return NextResponse.json({ error: 'Webhook not found' }, { status: 404 })
          }
          whereClause.webhookId = webhookId
        }
        
        if (event) {
          whereClause.event = event
        }
        
        const deliveries = await prisma.webhookDelivery.findMany({
          where: whereClause,
          include: {
            webhook: {
              select: { name: true, event: true }
            }
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
          skip: offset
        })
        
        return NextResponse.json({
          deliveries,
          count: deliveries.length,
          hasMore: deliveries.length === limit
        })
      }
      
      case 'events': {
        // Get available events
        const events = [
          { value: 'TRANSACTION_CREATED', description: 'New transaction created' },
          { value: 'TRANSACTION_CONFIRMED', description: 'Transaction confirmed' },
          { value: 'TRANSACTION_FAILED', description: 'Transaction failed' },
          { value: 'PAYMENT_RECEIVED', description: 'Payment received' },
          { value: 'PAYMENT_SENT', description: 'Payment sent' },
          { value: 'INVOICE_CREATED', description: 'New invoice created' },
          { value: 'INVOICE_PAID', description: 'Invoice paid' },
          { value: 'WALLET_BALANCE_CHANGED', description: 'Wallet balance changed' },
          { value: 'PRICE_ALERT_TRIGGERED', description: 'Price alert triggered' }
        ]
        
        return NextResponse.json({ events })
      }
      
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
    
  } catch (error) {
    console.error('Webhooks GET error:', error)
    return NextResponse.json(
      { error: 'Failed to retrieve webhooks' },
      { status: 500 }
    )
  }
}

/**
 * POST: Register new webhook or test existing webhook
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const action = body.action || 'register'
    const userId = session.user.id
    
    switch (action) {
      case 'register': {
        const validatedData = webhookRegistrationSchema.parse(body)
        
        // Check if URL is valid and accessible
        try {
          const testResponse = await axios.head(validatedData.url, { timeout: 10000 })
          if (testResponse.status >= 400) {
            return NextResponse.json(
              { error: 'Webhook URL not accessible' },
              { status: 400 }
            )
          }
        } catch (error) {
          return NextResponse.json(
            { error: 'Invalid webhook URL' },
            { status: 400 }
          )
        }
        
        // Generate secret
        const secret = crypto.randomBytes(32).toString('hex')
        
        // Create webhook
        const webhook = await prisma.webhook.create({
          data: {
            userId,
            name: validatedData.name,
            url: validatedData.url,
            event: validatedData.event,
            secret,
            active: validatedData.active,
            description: validatedData.description
          }
        })
        
        return NextResponse.json({
          success: true,
          webhook: {
            id: webhook.id,
            name: webhook.name,
            url: webhook.url,
            event: webhook.event,
            secret: webhook.secret, // Only shown once
            active: webhook.active,
            description: webhook.description,
            createdAt: webhook.createdAt
          }
        })
      }
      
      case 'test': {
        const validatedData = webhookTestSchema.parse(body)
        
        // Get webhook
        const webhook = await prisma.webhook.findFirst({
          where: { id: validatedData.webhookId, userId }
        })
        
        if (!webhook) {
          return NextResponse.json({ error: 'Webhook not found' }, { status: 404 })
        }
        
        // Create test payload
        const testPayload = validatedData.customPayload || {
          id: crypto.randomUUID(),
          event: webhook.event,
          timestamp: new Date().toISOString(),
          data: {
            message: 'This is a test webhook delivery',
            webhookId: webhook.id,
            userId: userId
          }
        }
        
        // Send test webhook
        const deliveryResult = await deliverWebhook(
          webhook.id,
          webhook.event,
          testPayload,
          webhook.url,
          webhook.secret
        )
        
        return NextResponse.json({
          success: true,
          testResult: deliveryResult
        })
      }
      
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
    
  } catch (error) {
    console.error('Webhooks POST error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to process webhook request' },
      { status: 500 }
    )
  }
}

/**
 * PUT: Update existing webhook
 */
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const { webhookId, ...updateData } = body
    const userId = session.user.id
    
    if (!webhookId) {
      return NextResponse.json({ error: 'Webhook ID required' }, { status: 400 })
    }
    
    // Validate update data
    const allowedFields = ['name', 'url', 'event', 'description', 'active']
    const sanitizedData: any = {}
    
    for (const field of allowedFields) {
      if (updateData[field] !== undefined) {
        sanitizedData[field] = updateData[field]
      }
    }
    
    // Validate with Zod if URL or event is being updated
    if (sanitizedData.url || sanitizedData.event) {
      const validationSchema = webhookRegistrationSchema.partial()
      validationSchema.parse(sanitizedData)
    }
    
    // Get webhook and verify ownership
    const existingWebhook = await prisma.webhook.findFirst({
      where: { id: webhookId, userId }
    })
    
    if (!existingWebhook) {
      return NextResponse.json({ error: 'Webhook not found' }, { status: 404 })
    }
    
    // Update webhook
    const webhook = await prisma.webhook.update({
      where: { id: webhookId },
      data: {
        ...sanitizedData,
        updatedAt: new Date()
      }
    })
    
    return NextResponse.json({
      success: true,
      webhook
    })
    
  } catch (error) {
    console.error('Webhooks PUT error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to update webhook' },
      { status: 500 }
    )
  }
}

/**
 * DELETE: Delete webhook
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { searchParams } = new URL(request.url)
    const webhookId = searchParams.get('webhookId')
    const userId = session.user.id
    
    if (!webhookId) {
      return NextResponse.json({ error: 'Webhook ID required' }, { status: 400 })
    }
    
    // Verify webhook ownership
    const webhook = await prisma.webhook.findFirst({
      where: { id: webhookId, userId }
    })
    
    if (!webhook) {
      return NextResponse.json({ error: 'Webhook not found' }, { status: 404 })
    }
    
    // Delete webhook (cascade will handle related deliveries)
    await prisma.webhook.delete({
      where: { id: webhookId }
    })
    
    return NextResponse.json({
      success: true,
      message: 'Webhook deleted successfully'
    })
    
  } catch (error) {
    console.error('Webhooks DELETE error:', error)
    return NextResponse.json(
      { error: 'Failed to delete webhook' },
      { status: 500 }
    )
  }
}