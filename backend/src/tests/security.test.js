require("dotenv").config({
    path: __dirname + "/../../.env.test",
    quiet: true
});

const mongoose = require("mongoose");
const request = require("supertest");
const jwt = require("jsonwebtoken");

const app = require("../app");
const User = require("../models/User");
const Task = require("../models/Task");

let userA;
let userB;
let tokenA;
let tokenB;
let taskB;

beforeAll(async () => {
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

    const suffix = new mongoose.Types.ObjectId().toString();

    userA = await User.create({
        name: "Security User A",
        email: `security-a-${suffix}@example.com`,
        password: "TestPassword123"
    });

    userB = await User.create({
        name: "Security User B",
        email: `security-b-${suffix}@example.com`,
        password: "TestPassword123"
    });

    tokenA = jwt.sign(
        { id: userA._id },
        process.env.JWT_SECRET
    );

    tokenB = jwt.sign(
        { id: userB._id },
        process.env.JWT_SECRET
    );
});

beforeEach(async () => {
    taskB = await Task.create({
        user: userB._id,
        title: "Private Task",
        status: "To Do",
        priority: "High"
    });
});

afterEach(async () => {
    if (mongoose.connection.name === "devtrack_test") {
        await Task.deleteMany({
            user: { $in: [userA._id, userB._id] }
        });
    }
});

afterAll(async () => {
    if (mongoose.connection.name === "devtrack_test") {
        const ids = [userA?._id, userB?._id].filter(Boolean);

        await Task.deleteMany({ user: { $in: ids } });
        await User.deleteMany({ _id: { $in: ids } });
    }

    await mongoose.connection.close();
});

describe("Security Tests", () => {

    test("Reject request without token", async () => {
        const response = await request(app)
            .get("/api/tasks");

        expect(response.statusCode).toBe(401);
    });

    test("Reject invalid JWT token", async () => {
        const response = await request(app)
            .get("/api/tasks")
            .set("Authorization", "Bearer invalid-token");

        expect(response.statusCode).toBe(401);
    });

    test("Reject token signed with wrong secret", async () => {
        const invalidToken = jwt.sign(
            { id: userA._id },
            "incorrect-secret"
        );

        const response = await request(app)
            .get("/api/tasks")
            .set("Authorization", `Bearer ${invalidToken}`);

        expect(response.statusCode).toBe(401);
    });

    test("Reject expired JWT token", async () => {
        const expiredToken = jwt.sign(
            { id: userA._id },
            process.env.JWT_SECRET,
            { expiresIn: -1 }
        );

        const response = await request(app)
            .get("/api/tasks")
            .set("Authorization", `Bearer ${expiredToken}`);

        expect(response.statusCode).toBe(401);
    });

    test("Prevent viewing another user's tasks", async () => {
        const response = await request(app)
            .get("/api/tasks")
            .set("Authorization", `Bearer ${tokenA}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.tasks).toHaveLength(0);
    });

    test("Prevent reading another user's task", async () => {
        const response = await request(app)
            .get(`/api/tasks/${taskB._id}`)
            .set("Authorization", `Bearer ${tokenA}`);

        expect(response.statusCode).toBe(404);
    });

    test("Prevent updating another user's task", async () => {
        const response = await request(app)
            .put(`/api/tasks/${taskB._id}`)
            .set("Authorization", `Bearer ${tokenA}`)
            .send({
                title: "Unauthorized Update"
            });

        expect(response.statusCode).toBe(404);

        const task = await Task.findById(taskB._id);

        expect(task.title).toBe("Private Task");
    });

    test("Prevent deleting another user's task", async () => {
        const response = await request(app)
            .delete(`/api/tasks/${taskB._id}`)
            .set("Authorization", `Bearer ${tokenA}`);

        expect(response.statusCode).toBe(404);

        const task = await Task.findById(taskB._id);

        expect(task).not.toBeNull();
    });

    test("Allow owner to access their task", async () => {
        const response = await request(app)
            .get(`/api/tasks/${taskB._id}`)
            .set("Authorization", `Bearer ${tokenB}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.task.title).toBe("Private Task");
    });

    test("Reject invalid email format", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "invalid-email",
                password: "TestPassword123"
            });

        expect(response.statusCode).toBe(400);
    });

    test("Reject short password", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "short-password@example.com",
                password: "123"
            });

        expect(response.statusCode).toBe(400);
    });

});