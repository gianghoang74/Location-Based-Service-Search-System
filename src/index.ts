import express from "express";
import { createServer } from "http";
import jwt from "jsonwebtoken";
import { WebSocket, WebSocketServer } from "ws";
import routes from "./routes.js";
import { userLocations } from "./userLocationStore.js";

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.get("/", (req, res) => {
    res.send("Rwazi is comming!");
});
app.use("/api", routes);

const server = createServer(app);
const wss = new WebSocketServer({ server });

const userTrackingSocket = new Map<number, WebSocket>();

wss.on("connection", (ws, req) => {
    let isTrackingConnection = false;

    let token: string | null = null;
    if (req.headers["sec-websocket-protocol"]) {
        token = req.headers["sec-websocket-protocol"] as string;
    } else if (req.headers["authorization"]) {
        const authHeader = req.headers["authorization"] as string;
        if (authHeader.startsWith("Bearer ")) {
            token = authHeader.slice(7);
        }
    }

    let userId: number | null = null;
    if (token) {
        const JWT_SECRET = process.env.JWT_SECRET || "supersecret";
        try {
            const payload = jwt.verify(token, JWT_SECRET) as { userId: number };
            userId = payload.userId;
            ws.send(JSON.stringify({ type: "auth_success", userId }));
            isTrackingConnection = true;
            if (userTrackingSocket.has(userId)) {
                const oldWs = userTrackingSocket.get(userId);
                if (oldWs) {
                    oldWs.close(4000, "New tracking connection established");
                }
            }
            userTrackingSocket.set(userId, ws);
        } catch (err) {
            ws.send(JSON.stringify({ error: "Invalid or expired token" }));
            ws.close();
            return;
        }
    } else {
        ws.send(
            JSON.stringify({
                error: "Authentication required. Provide token in headers.",
            })
        );
        ws.close();
        return;
    }

    ws.on("message", async (message: string) => {
        try {
            const data = JSON.parse(message);
            if (
                isTrackingConnection &&
                data.type === "track_location" &&
                data.location
            ) {
                userLocations.set(userId, data.location);
                ws.send(
                    JSON.stringify({
                        type: "location_update",
                        location: data.location,
                    })
                );
            } else {
                ws.send(
                    JSON.stringify({ error: "Unauthorized or invalid message" })
                );
            }
        } catch (e) {
            ws.send(JSON.stringify({ error: "Invalid message format" }));
        }
    });

    ws.on("close", () => {
        if (userId && userTrackingSocket.get(userId) === ws) {
            userTrackingSocket.delete(userId);
            userLocations.delete(userId);
        }
    });
});

server.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
    console.log(`WebSocket server running on ws://localhost:${port}`);
});
