import express from "express";
import request from "supertest";
import routes from "../src/routes";

const app = express();
app.use(express.json());
app.use("/api", routes);

describe("API Routes", () => {
    it("POST /api/auth/register missing fields should fail", async () => {
        const res = await request(app)
            .post("/api/auth/register")
            .send({ username: "", email: "", password: "" });
        expect(res.statusCode).toBe(400);
    });

    it("POST /api/auth/login missing fields should fail", async () => {
        const res = await request(app)
            .post("/api/auth/login")
            .send({ username: "" });
        expect(res.statusCode).toBe(400);
    });

    it("POST /api/auth/request-reset-password missing fields should fail", async () => {
        const res = await request(app)
            .post("/api/auth/request-reset-password")
            .send({});
        expect(res.statusCode).toBe(400);
    });

    it("POST /api/auth/reset-password missing fields should fail", async () => {
        const res = await request(app)
            .post("/api/auth/reset-password")
            .send({});
        expect(res.statusCode).toBe(400);
    });
});
