import dotenv from "dotenv";
dotenv.config();

export const config = {
    jwtSecret: process.env.JWT_SECRET || "supersecret",
    jwtExpiresIn: Number(process.env.JWT_EXPIRES_IN) || 86_400_000,
    jwtResetExpiresIn: Number(process.env.JWT_RESET_EXPIRES_IN) || 900_000,
    searchRadiusMeters: Number(process.env.SEARCH_RADIUS_METERS) || 5000,
};
