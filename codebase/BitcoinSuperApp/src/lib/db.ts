import { PrismaClient } from '@prisma/client'

declare global {
  var prisma: PrismaClient | undefined
}

const prismaClientSingleton = () => {
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  })
}

const prisma = globalThis.prisma ?? prismaClientSingleton()

if (process.env.NODE_ENV !== 'production') globalThis.prisma = prisma

export default prisma

// Helper functions

export async function getUserById(userId: string) {
  return await prisma.user.findUnique({
    where: { id: userId },
    include: {
      wallets: true,
      merchantProfiles: true,
    },
  })
}

export async function getUserByEmail(email: string) {
  return await prisma.user.findUnique({
    where: { email },
  })
}

export async function createUser(data: {
  email: string
  name: string
  passwordHash: string
  phone?: string
}) {
  return await prisma.user.create({
    data,
  })
}

export async function getWalletsByUserId(userId: string) {
  return await prisma.wallet.findMany({
    where: { userId, isActive: true },
    include: {
      addresses: true,
      transactions: {
        take: 10,
        orderBy: { createdAt: 'desc' },
      },
    },
  })
}

export async function getTransactionHistory(
  userId: string,
  limit: number = 50,
  offset: number = 0
) {
  return await prisma.transaction.findMany({
    where: { userId },
    take: limit,
    skip: offset,
    orderBy: { createdAt: 'desc' },
    include: {
      wallet: true,
      address: true,
    },
  })
}

export async function getMerchantProfile(userId: string) {
  return await prisma.merchantProfile.findFirst({
    where: { userId, active: true },
    include: {
      invoices: {
        take: 10,
        orderBy: { createdAt: 'desc' },
      },
      orders: {
        take: 10,
        orderBy: { createdAt: 'desc' },
      },
      products: true,
    },
  })
}
