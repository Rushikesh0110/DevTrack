const mongoose = require("mongoose");
const dotenv = require("dotenv");
const request = require("supertest");
const path = require("path");
const jwt = require("jsonwebtoken");

dotenv.config({
    path: path.resolve(__dirname, "../../.env.test"),
    quiet: true
});

const app = require("../app");
const Task = require("../models/Task");
const User = require("../models/User");

let token;
let userId;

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

    const user = await User.create({
        name: "Test User",
        email: `test-${Date.now()}@example.com`,
        password: "TestPassword123"
    });

    userId = user._id;

    token = jwt.sign(
        { id: userId },
        process.env.JWT_SECRET
    );
});

beforeEach(async () => {
    await Task.deleteMany({ user: userId });
});

afterAll(async () => {
    if (mongoose.connection.name === "devtrack_test" && userId) {
        await Task.deleteMany({ user: userId });
        await User.deleteOne({ _id: userId });
    }

    await mongoose.connection.close();
});

describe("Task CRUD API", () => {

    test("POST /api/tasks should create a task", async () => {
        const response = await request(app)
            .post("/api/tasks")
            .set("Authorization", `Bearer ${token}`)
            .send({
                title: "Test Task",
                description: "Automated testing",
                status: "To Do",
                priority: "High"
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.task.title).toBe("Test Task");

        const task = await Task.findById(response.body.task._id);

        expect(task).not.toBeNull();
        expect(task.title).toBe("Test Task");
    });

    test("GET /api/tasks should return all tasks", async () => {
        await Task.create({
            user: userId,
            title: "Learn REST API",
            description: "Practice backend development",
            status: "To Do",
            priority: "High"
        });

        const response = await request(app)
            .get("/api/tasks")
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.tasks).toHaveLength(1);
    });

    test("PUT /api/tasks/:id should update a task", async () => {
        const task = await Task.create({
            user: userId,
            title: "Learn Express",
            description: "Backend practice",
            status: "To Do",
            priority: "High"
        });

        const response = await request(app)
            .put(`/api/tasks/${task._id}`)
            .set("Authorization", `Bearer ${token}`)
            .send({
                title: "Updated Task"
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.task.title).toBe("Updated Task");
    });

    test("DELETE /api/tasks/:id should delete a task", async () => {
        const task = await Task.create({
            user: userId,
            title: "Learn Express",
            description: "Backend practice",
            status: "To Do",
            priority: "High"
        });

        const response = await request(app)
            .delete(`/api/tasks/${task._id}`)
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(200);

        const deletedTask = await Task.findById(task._id);

        expect(deletedTask).toBeNull();
    });

    test("POST /api/tasks should fail without a title", async () => {
        const response = await request(app)
            .post("/api/tasks")
            .set("Authorization", `Bearer ${token}`)
            .send({
                description: "Testing validation",
                status: "To Do",
                priority: "High"
            });

        expect(response.statusCode).toBe(400);
    });

    test("GET /api/tasks/:id should return 404 for a missing task", async () => {
        const fakeId = new mongoose.Types.ObjectId();

        const response = await request(app)
            .get(`/api/tasks/${fakeId}`)
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(404);
    });

    test("GET /api/tasks/:id should return 400 for an invalid ID", async () => {
        const response = await request(app)
            .get("/api/tasks/abc")
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(400);
    });

    test("PUT /api/tasks/:id should return 400 for an invalid ID", async () => {
        const response = await request(app)
            .put("/api/tasks/abc")
            .set("Authorization", `Bearer ${token}`)
            .send({
                title: "Updated Task"
            });

        expect(response.statusCode).toBe(400);
    });

    test("DELETE /api/tasks/:id should return 400 for an invalid ID", async () => {
        const response = await request(app)
            .delete("/api/tasks/abc")
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(400);
    });

    test("PUT /api/tasks/:id should return 404 for a missing task", async () => {
        const fakeId = new mongoose.Types.ObjectId();

        const response = await request(app)
            .put(`/api/tasks/${fakeId}`)
            .set("Authorization", `Bearer ${token}`)
            .send({
                title: "Updated Task"
            });

        expect(response.statusCode).toBe(404);
    });

    test("DELETE /api/tasks/:id should return 404 for a missing task", async () => {
        const fakeId = new mongoose.Types.ObjectId();

        const response = await request(app)
            .delete(`/api/tasks/${fakeId}`)
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(404);
    });

    test("GET /api/tasks/:id should return an existing task", async () => {
        const task = await Task.create({
            user: userId,
            title: "Learn Express",
            description: "Backend practice",
            status: "To Do",
            priority: "High"
        });

        const response = await request(app)
            .get(`/api/tasks/${task._id}`)
            .set("Authorization", `Bearer ${token}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.task.title).toBe("Learn Express");
        expect(response.body.task._id).toBe(task._id.toString());
    });
        test("POST should create a task with a due date", async () => {
        const response = await request(app)
            .post("/api/tasks")
            .set("Authorization", `Bearer ${token}`)
            .send({
                title: "Task with deadline",
                dueDate: "2027-01-15"
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.task.dueDate)
            .toBe("2027-01-15T00:00:00.000Z");

        const task = await Task.findById(response.body.task._id);

        expect(task.dueDate.toISOString())
            .toBe("2027-01-15T00:00:00.000Z");
    });

    test("POST should create a task without a due date", async () => {
        const response = await request(app)
            .post("/api/tasks")
            .set("Authorization", `Bearer ${token}`)
            .send({
                title: "Task without deadline"
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.task.dueDate).toBeNull();
    });

    test("PUT should update a task due date", async () => {
        const task = await Task.create({
            user: userId,
            title: "Update deadline",
            dueDate: "2027-01-15"
        });

        const response = await request(app)
            .put(`/api/tasks/${task._id}`)
            .set("Authorization", `Bearer ${token}`)
            .send({
                dueDate: "2027-02-20"
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.task.dueDate)
            .toBe("2027-02-20T00:00:00.000Z");
        expect(response.body.task.title).toBe("Update deadline");
    });

    test("PUT should remove a task due date", async () => {
        const task = await Task.create({
            user: userId,
            title: "Remove deadline",
            dueDate: "2027-01-15"
        });

        const response = await request(app)
            .put(`/api/tasks/${task._id}`)
            .set("Authorization", `Bearer ${token}`)
            .send({
                dueDate: ""
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.task.dueDate).toBeNull();
    });

    test("POST should reject an invalid due date", async () => {
        const response = await request(app)
            .post("/api/tasks")
            .set("Authorization", `Bearer ${token}`)
            .send({
                title: "Invalid deadline",
                dueDate: "invalid-date"
            });

        expect(response.statusCode).toBe(400);
    });
});