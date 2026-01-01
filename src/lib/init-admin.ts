import { prisma } from '@/lib/prisma'
import { hash } from 'bcryptjs'

export async function ensureSuperAdmin() {
  try {
    // Check if any PACE admin exists
    const existingAdmin = await prisma.user.findFirst({
      where: {
        role: {
          in: ['SUPER_ADMIN', 'PACE_ADMIN']
        },
        scope: 'PACE',
        isActive: true
      }
    })

    if (!existingAdmin) {
      console.log('🔧 No PACE admin found. Creating default super admin...')
      
      const defaultPassword = await hash('Pa$$word', 10)
      
      const superAdmin = await prisma.user.create({
        data: {
          email: 'pacerwanda@gmail.com',
          phone: '+250788000000',
          passwordHash: defaultPassword,
          fullName: 'Pace Super',
          nid: '1199900000000001',
          pid: 'PACE-SUPER-001',
          role: 'SUPER_ADMIN',
          scope: 'PACE',
          isActive: true,
        }
      })

      console.log('✅ Default super admin created successfully')
      console.log('📧 Email: pacerwanda@gmail.com')
      console.log('🔑 Password: Pa$$word')
      
      return superAdmin
    }

    return existingAdmin
  } catch (error) {
    console.error('❌ Error ensuring super admin exists:', error)
    // Don't throw error to prevent app from crashing
    return null
  }
}
