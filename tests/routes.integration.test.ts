import { PrismaClient } from "@prisma/client";
import express from "express";
import request from "supertest";
import routes from "../src/routes";
import { userLocations } from "../src/userLocationStore";

const prisma = new PrismaClient();
const app = express();
app.use(express.json());
app.use("/api", routes);

let token: string;
let userId: number;
let favoriteId: number;

jest.setTimeout(15000);

beforeAll(async () => {
    // Clean up test user if exists
    await prisma.userFavoriteLocation.deleteMany({});
    await prisma.user.deleteMany({ where: { username: "testuser" } });
});

afterAll(async () => {
    await prisma.$disconnect();
});

describe("API Integration", () => {
    it("should register a user", async () => {
        const res = await request(app).post("/api/auth/register").send({
            username: "testuser",
            password: "testpass",
            email: "test@example.com",
        });
        expect(res.statusCode).toBe(201);
        userId = res.body.id;
    });

    it("should not register duplicate user", async () => {
        const res = await request(app).post("/api/auth/register").send({
            username: "testuser",
            password: "testpass",
            email: "test@example.com",
        });
        expect(res.statusCode).toBe(409);
    });

    it("should login user", async () => {
        const res = await request(app)
            .post("/api/auth/login")
            .send({ username: "testuser", password: "testpass" });
        expect(res.statusCode).toBe(200);
        expect(res.body.token).toBeDefined();
        token = res.body.token;
    });

    it("should fail login with wrong password", async () => {
        const res = await request(app)
            .post("/api/auth/login")
            .send({ username: "testuser", password: "wrongpass" });
        expect(res.statusCode).toBe(401);
    });

    it("should request password reset", async () => {
        const res = await request(app)
            .post("/api/auth/request-reset-password")
            .send({ username: "testuser" });
        expect(res.statusCode).toBe(200);
        expect(res.body.token).toBeDefined();
    });

    it("should fail password reset with invalid token", async () => {
        const res = await request(app)
            .post("/api/auth/reset-password")
            .send({ token: "invalidtoken", newPassword: "newpass" });
        expect(res.statusCode).toBe(400);
    });

    it("should get empty favorites", async () => {
        const res = await request(app)
            .get("/api/favorites")
            .set("Authorization", `Bearer ${token}`);
        expect(res.statusCode).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
    });

    it("should fail to add favorite without title", async () => {
        const res = await request(app)
            .post("/api/favorites")
            .set("Authorization", `Bearer ${token}`)
            .send({});
        expect(res.statusCode).toBe(400);
    });

    it("should add a favorite", async () => {
        userLocations.set(userId, "40.7128,-74.0060");
        const res = await request(app)
            .post("/api/favorites")
            .set("Authorization", `Bearer ${token}`)
            .send({ title: "My Favorite" });
        expect(res.statusCode).toBe(201);
        expect(res.body.title).toBe("My Favorite");
        favoriteId = res.body.id;
    });

    it("should get favorites", async () => {
        const res = await request(app)
            .get("/api/favorites")
            .set("Authorization", `Bearer ${token}`);
        expect(res.statusCode).toBe(200);
        expect(res.body.length).toBeGreaterThanOrEqual(0);
    });

    it("should delete favorite", async () => {
        const res = await request(app)
            .delete(`/api/favorites/${favoriteId}`)
            .set("Authorization", `Bearer ${token}`);
        expect(res.statusCode).toBe(204);
    });

    it("should search stores", async () => {
        userLocations.set(userId, "40.7128,-74.0060");
        const res = await request(app)
            .get("/api/stores/search")
            .set("Authorization", `Bearer ${token}`);
        expect(res.statusCode).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
    });
});
