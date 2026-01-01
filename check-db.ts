import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkUser() {
  try {
    console.log('🔍 Checking database for users...')
    
    const allUsers = await prisma.user.findMany()
    console.log('📊 Total users in database:', allUsers.length)
    
    if (allUsers.length > 0) {
      console.log('\n👥 Users found:')
      allUsers.forEach(user => {
        console.log(`  - Email: ${user.email}`)
        console.log(`    ID: ${user.id}`)
        console.log(`    Role: ${user.role}`)
        console.log(`    Scope: ${user.scope}`)
        console.log(`    Active: ${user.isActive}`)
        console.log(`    Has password: ${!!user.passwordHash}`)
        console.log(`    Password hash length: ${user.passwordHash?.length || 0}`)
        console.log('')
      })
    } else {
      console.log('❌ No users found in database!')
    }
    
    console.log('\n🔍 Checking for specific user: pacerwanda@gmail.com')
    const specificUser = await prisma.user.findFirst({
      where: {
        email: 'pacerwanda@gmail.com',
        isActive: true
      }
    })
    
    if (specificUser) {
      console.log('✅ Found user!')
      console.log('Email:', specificUser.email)
      console.log('Role:', specificUser.role)
      console.log('Has password hash:', !!specificUser.passwordHash)
    } else {
      console.log('❌ User not found!')
    }
    
  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkUser()
