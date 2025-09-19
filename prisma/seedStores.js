import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
    await prisma.store.createMany({
        data: [
            {
                name: "SuperMart",
                address: "123 Main St",
                city: "New York",
                country: "USA",
                serviceType: "Grocery",
                latitude: 40.7128,
                longitude: -74.006,
            },
            {
                name: "QuickShop",
                address: "456 Elm St",
                city: "Los Angeles",
                country: "USA",
                serviceType: "Convenience",
                latitude: 34.0522,
                longitude: -118.2437,
            },
            {
                name: "MarketPlace",
                address: "789 Oak St",
                city: "London",
                country: "UK",
                serviceType: "Supermarket",
                latitude: 51.5074,
                longitude: -0.1278,
            },
            {
                name: "FreshMart",
                address: "101 Pine St",
                city: "Paris",
                country: "France",
                serviceType: "Grocery",
                latitude: 48.8566,
                longitude: 2.3522,
            },
            {
                name: "ShopEasy",
                address: "202 Maple St",
                city: "Berlin",
                country: "Germany",
                serviceType: "Discount",
                latitude: 52.52,
                longitude: 13.405,
            },
        ],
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
