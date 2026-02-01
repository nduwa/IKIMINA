const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function getSeason() {
  try {
    // First, list all seasons
    const allSeasons = await prisma.season.findMany();
    console.log('All seasons in database:');
    console.log(JSON.stringify(allSeasons, null, 2));
    
    console.log('\n\n--- Searching for specific season ---');
    const season = await prisma.season.findUnique({
      where: { id: '9D52BD54-F35C-45B8-A428-D91AF9147AE4' }
    });
    
    if (season) {
      console.log('Season Label:', season.name + ' ' + season.year);
      console.log('\nFull Details:');
      console.log(JSON.stringify(season, null, 2));
    } else {
      console.log('Season with ID 9D52BD54-F35C-45B8-A428-D91AF9147AE4 not found');
    }
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

getSeason();
