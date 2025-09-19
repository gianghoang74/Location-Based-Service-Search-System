import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();
async function main() {
    // Create users
    const user1 = await prisma.user.create({
        data: {
            email: "alice@example.com",
            username: "alice",
            password: await bcrypt.hash("password123", 10),
            name: "Alice",
        },
    });
    const user2 = await prisma.user.create({
        data: {
            email: "bob@example.com",
            username: "bob",
            password: await bcrypt.hash("password123", 10),
            name: "Bob",
        },
    });

    await prisma.userFavoriteLocation.create({
        data: {
            userId: user1.id,
            title: "Favorite Paris",
            currentLocation: "48.8566,2.3522",
            createdAt: new Date(),
        },
    });
    await prisma.userFavoriteLocation.create({
        data: {
            userId: user1.id,
            title: "Favorite Tokyo",
            currentLocation: "35.6895,139.6917",
            createdAt: new Date(),
        },
    });
    await prisma.userFavoriteLocation.create({
        data: {
            userId: user2.id,
            title: "Favorite Tokyo",
            currentLocation: "35.6895,139.6917",
            createdAt: new Date(),
        },
    });
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
