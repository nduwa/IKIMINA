import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function resetPassword() {
  const email = 'nduwapaci12@gmail.com'
  const newPassword = 'Admin123!' // Change this to your desired password
  
  try {
    // Hash the new password
    const passwordHash = await hash(newPassword, 10)
    
    // Update the user's password
    const updatedUser = await prisma.user.update({
      where: { email },
      data: { passwordHash }
    })
    
    console.log('✅ Password reset successful!')
    console.log('📧 Email:', email)
    console.log('🔑 New password:', newPassword)
    console.log('👤 User:', updatedUser.fullName)
    
  } catch (error) {
    console.error('❌ Error resetting password:', error)
  } finally {
    await prisma.$disconnect()
  }
}

resetPassword()
