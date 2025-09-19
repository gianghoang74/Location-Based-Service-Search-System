# Rwazi Express.js API

This project is an Express.js REST API built with TypeScript, MySQL, and Prisma ORM. It supports Docker Compose for easy setup and deployment.

## Quick Start (Docker Compose)

1. **Update your `.env` file**

    - Copy `.env.example` to `.env` (if available) or create `.env` manually:
        ```env
        DATABASE_URL="mysql://USER:PASSWORD@mysql:3306/DATABASE"
        JWT_SECRET="your_jwt_secret"
        ```

2. **Build and start all services (API + MySQL) with Docker Compose:**

    ```bash
    docker-compose up --build
    ```

3. **Run database migration and seed:**
    - In a separate terminal (with containers running):
        ```bash
        docker-compose exec api npm run db:migrate
        docker-compose exec api npm run db:seed
        ```

## Local Development

1. Install dependencies:
    ```bash
    npm install
    ```
2. Update `.env` with your local MySQL credentials:
    ```env
    DATABASE_URL="mysql://USER:PASSWORD@localhost:3306/DATABASE"
    JWT_SECRET="your_jwt_secret"
    ```
3. Run migrations and seed:
    ```bash
    npm run db:migrate
    npm run db:seed
    ```
4. Start the development server:
    ```bash
    npm run dev
    ```

## Production Build & Start

1. Build the TypeScript project:
    ```bash
    npm run build
    ```
2. Start the server:
    ```bash
    npm run start
    ```

## API Endpoints

-   `GET /` — Health check endpoint
-   All main API routes are under `/api`

## Notes

-   Update the Prisma schema in `prisma/schema.prisma` as needed.
-   Replace the placeholder MySQL connection string with your actual credentials.
-   The `.env` file and build output folders are ignored by git (see `.gitignore`).
