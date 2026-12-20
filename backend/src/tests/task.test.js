const request = require("supertest");
const app = require("../app");

describe("DevTrack API", () => {
    test("GET / should return API running message", async () => {
        const response = await request(app).get("/");

        expect(response.statusCode).toBe(200);

        expect(response.body.message).toBe(
            "DevTrack API is running"
        );
    });
});