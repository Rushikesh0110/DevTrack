require("dotenv").config({
    path: __dirname + "/../../.env.test",
    quiet: true
});
const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../app");
const User = require("../models/User");
const jwt = require("jsonwebtoken");

describe("Auth API", () => {

    beforeAll(async () => {
        // Guard: only connect to the test database
        const uri = process.env.MONGO_URI;
        if (!uri || !uri.endsWith("/devtrack_test")) {
            throw new Error("Invalid test database URI");
        }

        await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 5000,
            runtimeAdapters: {
                os: require("os")
            }
        });
    });

    afterEach(async () => {
        // Safety guard: never delete from any database other than devtrack_test
        if (mongoose.connection.name !== "devtrack_test") {
            throw new Error("Refusing to clean database: " + mongoose.connection.name);
        }
        await User.deleteMany({});
    });

    afterAll(async () => {
        await mongoose.connection.close();
    });

    test("POST /api/auth/register - success", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "test@example.com",
                password: "password123"
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.user.email).toBe("test@example.com");
        expect(response.body.user.name).toBe("Test User");
        expect(response.body).not.toHaveProperty("password");
        expect(response.body).toHaveProperty("token");

        // Verify JWT decodes
        const decoded = jwt.verify(response.body.token, process.env.JWT_SECRET);
        expect(decoded.email).toBe("test@example.com");
    });

    test("POST /api/auth/register - duplicate email", async () => {
        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User 2",
                email: "test2@example.com",
                password: "password456"
            });

        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User 3",
                email: "test2@example.com",
                password: "password789"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe("Email already exists");
    });

    test("POST /api/auth/register - missing fields", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "test@example.com"
                // missing password
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe("All fields are required");
    });

    test("POST /api/auth/login - success", async () => {
        const user = new User({
            name: "Login User",
            email: "login@example.com",
            password: "correctpassword"
        });

        await user.save();

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "login@example.com",
                password: "correctpassword"
            });

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("token");
        expect(response.body.user.email).toBe("login@example.com");
        expect(response.body).not.toHaveProperty("password");
    });

    test("POST /api/auth/login - invalid credentials", async () => {
        const user = new User({
            name: "Invalid User",
            email: "invalid@example.com",
            password: "correctpassword"
        });

        await user.save();

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "invalid@example.com",
                password: "wrongpassword"
            });

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe("Invalid email or password");
    });

    test("POST /api/auth/login - non-existent email", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "nonexistent@example.com",
                password: "anypassword"
            });

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe("Invalid email or password");
        expect(response.body).not.toHaveProperty("token");
    });

    test("POST /api/auth/register - validation error", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "",
                email: "invalid-email",
                password: "short"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe("All fields are required");
    });
});