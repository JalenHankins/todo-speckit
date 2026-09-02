/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import request from "supertest";
import bcrypt from "bcryptjs";
import app from "../server.js";
import db from "../app/models/index.js";
import { registerUser, syncTestDatabase, validRegisterBody } from "./helpers.js";

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeAll(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  beforeEach(async () => {
    await db.session.destroy({ where: {} });
    await db.user.destroy({ where: {} });
  });

  describe("US-1.1 — Registration", () => {
    it("User registers with valid information", async () => {
      const { res } = await registerUser();

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        userId: expect.any(Number),
        username: "jdoe",
        email: "jdoe@example.com",
        fName: "Jane",
        lName: "Doe",
        role: "worker",
        token: expect.any(String),
      });
      expect(res.body.password).toBeUndefined();

      const stored = await db.user.unscoped().findByPk(res.body.userId);
      expect(stored.password).not.toBe("password123");
      expect(await bcrypt.compare("password123", stored.password)).toBe(true);
    });

    it("User submits registration with missing email", async () => {
      const res = await request(app)
        .post("/todo/register")
        .send(validRegisterBody({ email: "" }));

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Email is required." });
    });

    it("User submits registration with password too short", async () => {
      const res = await request(app)
        .post("/todo/register")
        .send(validRegisterBody({ password: "short" }));

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Password must be at least 8 characters." });
    });

    it("User registers with a duplicate username", async () => {
      await registerUser();
      const res = await request(app)
        .post("/todo/register")
        .send(validRegisterBody({ email: "other@example.com" }));

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Username is already taken." });
    });

    it("User registers with a duplicate email", async () => {
      await registerUser();
      const res = await request(app)
        .post("/todo/register")
        .send(validRegisterBody({ username: "otheruser" }));

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Email is already registered." });
    });
  });

  describe("US-1.2 — Sign in", () => {
    it("User signs in with valid credentials", async () => {
      const { res: registered } = await registerUser();
      const res = await request(app).post("/todo/login").send({
        username: "jdoe",
        password: "password123",
      });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        userId: expect.any(Number),
        username: "jdoe",
        token: expect.any(String),
        role: "worker",
      });
      expect(res.body.token).toBe(registered.body.token);

      const sessions = await db.session.findAll({ where: { userId: res.body.userId } });
      expect(sessions.length).toBe(1);
    });

    it("User signs in with invalid password", async () => {
      await registerUser();
      const res = await request(app).post("/todo/login").send({
        username: "jdoe",
        password: "wrong-password",
      });

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ message: "Invalid username or password." });
    });

    it("User signs in with missing username", async () => {
      const res = await request(app).post("/todo/login").send({
        username: "",
        password: "password123",
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Username is required." });
    });

    it("User signs in with missing password", async () => {
      const res = await request(app).post("/todo/login").send({
        username: "jdoe",
        password: "",
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Password is required." });
    });
  });

  describe("US-1.4 — Sign out", () => {
    it("User signs out", async () => {
      const { res: registered } = await registerUser();
      const token = registered.body.token;

      const res = await request(app)
        .post("/todo/logout")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);

      const session = await db.session.findOne({ where: { token } });
      expect(session).toBeNull();

      const blocked = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${token}`);
      expect(blocked.status).toBe(401);
    });
  });
});
