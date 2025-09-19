import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
    type NextFunction,
    type Request,
    type Response,
    Router,
} from "express";
import jwt from "jsonwebtoken";
import { config } from "./config.js";
import { userLocations } from "./userLocationStore.js";

const prisma = new PrismaClient();
const router = Router();

interface AuthenticatedRequest extends Request {
    user?: { userId: number; username: string };
}

function authenticateJWT(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) {
    const authHeader = req.headers["authorization"];
    if (!authHeader) return res.status(401).json({ error: "Missing token" });

    const token = authHeader.split(" ")[1] as string;
    jwt.verify(token, config.jwtSecret, (err: any, user: any) => {
        if (err) return res.status(403).json({ error: "Invalid token" });
        req.user = user;
        next();
    });
}

router.post("/auth/register", async (req, res) => {
    const { username, email, password, name } = req.body;
    if (!username || !email || !password) {
        return res
            .status(400)
            .json({ error: "username, email, and password required" });
    }

    const existing = await prisma.user.findFirst({
        where: { OR: [{ username }, { email }] },
    });
    if (existing) {
        return res
            .status(409)
            .json({ error: "Username or email already exists" });
    }

    const hash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
        data: { username, email, password: hash, name },
    });

    res.status(201).json({
        id: user.id,
        username: user.username,
        email: user.email,
        name: user.name,
    });
});

router.post("/auth/login", async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res
            .status(400)
            .json({ error: "username and password required" });
    }

    const user = await prisma.user.findUnique({ where: { username } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
        { userId: user.id, username: user.username },
        config.jwtSecret,
        { expiresIn: config.jwtExpiresIn }
    );

    res.json({
        token,
        user: {
            username: user.username,
            email: user.email,
            name: user.name,
        },
    });
});

router.post("/auth/request-reset-password", async (req, res) => {
    const { username, email } = req.body;
    if (!username && !email) {
        return res.status(400).json({ error: "username or email required" });
    }
    const user = username
        ? await prisma.user.findUnique({ where: { username } })
        : await prisma.user.findUnique({ where: { email } });

    if (!user) return res.status(404).json({ error: "User not found" });

    const token = jwt.sign(
        { userId: user.id, username: user.username },
        config.jwtSecret,
        {
            expiresIn: config.jwtResetExpiresIn,
        }
    );

    res.json({ message: "Password reset email sent", token });
});

router.post("/auth/reset-password", async (req, res) => {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
        return res
            .status(400)
            .json({ error: "Token and new password required" });
    }
    try {
        const payload = jwt.verify(token, config.jwtSecret) as {
            userId: number;
            username: string;
        };

        const user = await prisma.user.findUnique({
            where: { id: payload.userId },
        });

        if (!user) return res.status(404).json({ error: "User not found" });

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await prisma.user.update({
            where: { id: user.id },
            data: { password: hashedPassword },
        });

        res.json({ message: "Password reset successful" });
    } catch (err) {
        res.status(400).json({ error: "Invalid or expired token" });
    }
});

router.get(
    "/favorites",
    authenticateJWT,
    async (req: AuthenticatedRequest, res: Response) => {
        if (!req.user) return res.status(401).json({ error: "Unauthorized" });
        const favorites = await prisma.userFavoriteLocation.findMany({
            where: { userId: req.user.userId },
        });
        res.json(favorites);
    }
);

router.post(
    "/favorites",
    authenticateJWT,
    async (req: AuthenticatedRequest, res: Response) => {
        if (!req.user) return res.status(401).json({ error: "Unauthorized" });
        const userId = req.user.userId;
        const { title } = req.body;
        if (!title) {
            return res.status(400).json({ error: "Title required" });
        }
        const currentLocation = userLocations.get(userId);
        if (!currentLocation) {
            return res.status(400).json({
                error: "Current location not available. Please send location via WebSocket first.",
            });
        }
        const favorite = await prisma.userFavoriteLocation.create({
            data: { userId, title, currentLocation },
        });
        res.status(201).json(favorite);
    }
);

router.delete(
    "/favorites/:id",
    authenticateJWT,
    async (req: AuthenticatedRequest, res: Response) => {
        if (!req.user) return res.status(401).json({ error: "Unauthorized" });
        const favorite = await prisma.userFavoriteLocation.findUnique({
            where: { id: Number(req.params.id) },
        });
        if (!favorite || favorite.userId !== req.user.userId) {
            return res.status(403).json({ error: "Not allowed" });
        }
        await prisma.userFavoriteLocation.delete({
            where: { id: Number(req.params.id) },
        });
        res.status(204).end();
    }
);

router.get(
    "/stores/search",
    authenticateJWT,
    async (req: AuthenticatedRequest, res: Response) => {
        if (!req.user) return res.status(401).json({ error: "Unauthorized" });
        const userId = req.user.userId;
        const currentLocation = userLocations.get(userId);
        if (!currentLocation) {
            return res.status(400).json({
                error: "Current location not available. Please send location via WebSocket first.",
            });
        }
        const [userLat, userLong] = currentLocation.split(",").map(Number);
        const { name, serviceType } = req.query;

        let whereClause = "";
        let params: any[] = [userLat, userLong, config.searchRadiusMeters];
        if (name) {
            whereClause += " AND name LIKE ?";
            params.push(`%${name}%`);
        }
        if (serviceType) {
            whereClause += " AND serviceType = ?";
            params.push(serviceType);
        }

        const query = `SELECT * FROM Store WHERE ST_Distance_Sphere(point(longitude, latitude), point(?, ?)) <= ?${whereClause}`;
        const stores = await prisma.$queryRawUnsafe(query, ...params);
        res.json(stores);
    }
);

export default router;
