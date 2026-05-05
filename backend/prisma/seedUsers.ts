import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Seeding Admin and User accounts...');

    // Hash password
    const password = await bcrypt.hash('password123', 10);

    // Create Admin
    const admin = await prisma.user.upsert({
        where: { email: 'admin@example.com' },
        update: { password },
        create: {
            name: 'System Admin',
            email: 'admin@example.com',
            password,
            role: 'ADMIN',
        },
    });
    console.log('✅ Admin account created/updated: admin@example.com');

    // Create User
    const user = await prisma.user.upsert({
        where: { email: 'student@example.com' },
        update: { password },
        create: {
            name: 'Test Student',
            email: 'student@example.com',
            password,
            role: 'USER',
            college: 'Test University',
            phone: '1234567890'
        },
    });
    console.log('✅ Student account created/updated: student@example.com');
}

main()
    .catch(e => { console.error(e); process.exit(1); })
    .finally(() => prisma.$disconnect());
