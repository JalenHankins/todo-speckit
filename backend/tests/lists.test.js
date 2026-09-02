/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import { registerUser, resetTables, syncTestDatabase } from "./helpers.js";

const auth = (token) => ({ Authorization: `Bearer ${token}` });

describe("Feature 2 — Todo List Management", () => {
  beforeAll(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  beforeEach(async () => {
    await resetTables();
  });

  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      const { res: registered } = await registerUser();

      const res = await request(app)
        .post("/todo/lists")
        .set(auth(registered.body.token))
        .send({ name: "Groceries" });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(Number),
        name: "Groceries",
        userId: registered.body.userId,
      });
    });

    it("User creates a list with an empty name", async () => {
      const { res: registered } = await registerUser();

      const res = await request(app)
        .post("/todo/lists")
        .set(auth(registered.body.token))
        .send({ name: "   " });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "List name is required." });
    });

    it("User creates a list with a name that is too long", async () => {
      const { res: registered } = await registerUser();

      const res = await request(app)
        .post("/todo/lists")
        .set(auth(registered.body.token))
        .send({ name: "a".repeat(101) });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "List name must be 100 characters or fewer." });
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      const { res: registered } = await registerUser();
      await request(app)
        .post("/todo/lists")
        .set(auth(registered.body.token))
        .send({ name: "Work" });
      await request(app)
        .post("/todo/lists")
        .set(auth(registered.body.token))
        .send({ name: "Personal" });

      const res = await request(app).get("/todo/lists").set(auth(registered.body.token));

      expect(res.status).toBe(200);
      expect(res.body.map((list) => list.name)).toEqual(["Personal", "Work"]);
    });

    it("User cannot see another user's lists", async () => {
      const { res: userA } = await registerUser({
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser({
        username: "userb",
        email: "userb@example.com",
      });

      await request(app)
        .post("/todo/lists")
        .set(auth(userA.body.token))
        .send({ name: "Mine" });
      await request(app)
        .post("/todo/lists")
        .set(auth(userB.body.token))
        .send({ name: "Secret Project" });

      const res = await request(app).get("/todo/lists").set(auth(userA.body.token));

      expect(res.status).toBe(200);
      expect(res.body.every((list) => list.userId === userA.body.userId)).toBe(true);
      expect(res.body.map((list) => list.name)).not.toContain("Secret Project");
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      const { res: registered } = await registerUser();
      const created = await request(app)
        .post("/todo/lists")
        .set(auth(registered.body.token))
        .send({ name: "Groceries" });

      const res = await request(app)
        .put(`/todo/lists/${created.body.id}`)
        .set(auth(registered.body.token))
        .send({ name: "Shopping" });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: created.body.id,
        name: "Shopping",
        userId: registered.body.userId,
      });
    });

    it("User deletes a list", async () => {
      const { res: registered } = await registerUser();
      const created = await request(app)
        .post("/todo/lists")
        .set(auth(registered.body.token))
        .send({ name: "Groceries" });

      const res = await request(app)
        .delete(`/todo/lists/${created.body.id}`)
        .set(auth(registered.body.token));

      expect([200, 204]).toContain(res.status);

      const remaining = await request(app)
        .get("/todo/lists")
        .set(auth(registered.body.token));
      expect(remaining.body.find((list) => list.id === created.body.id)).toBeUndefined();
    });
  });

  describe("US-2.5 — Private lists only", () => {
    it("User attempts to rename another user's list", async () => {
      const { res: userA } = await registerUser({
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser({
        username: "userb",
        email: "userb@example.com",
      });
      const created = await request(app)
        .post("/todo/lists")
        .set(auth(userB.body.token))
        .send({ name: "Secret Project" });

      const res = await request(app)
        .put(`/todo/lists/${created.body.id}`)
        .set(auth(userA.body.token))
        .send({ name: "Hijacked" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `List with id=${created.body.id} not found.`,
      });

      const stored = await db.list.findByPk(created.body.id);
      expect(stored.name).toBe("Secret Project");
    });

    it("User attempts to delete another user's list", async () => {
      const { res: userA } = await registerUser({
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser({
        username: "userb",
        email: "userb@example.com",
      });
      const created = await request(app)
        .post("/todo/lists")
        .set(auth(userB.body.token))
        .send({ name: "Secret Project" });

      const res = await request(app)
        .delete(`/todo/lists/${created.body.id}`)
        .set(auth(userA.body.token));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `List with id=${created.body.id} not found.`,
      });

      const stored = await db.list.findByPk(created.body.id);
      expect(stored).not.toBeNull();
    });

    it("Client cannot assign a list to another user on create", async () => {
      const { res: userA } = await registerUser({
        username: "usera",
        email: "usera@example.com",
      });

      const res = await request(app)
        .post("/todo/lists")
        .set(auth(userA.body.token))
        .send({ name: "Groceries", userId: 999 });

      expect(res.status).toBe(201);
      expect(res.body.userId).toBe(userA.body.userId);
      expect(res.body.userId).not.toBe(999);

      const stored = await db.list.findByPk(res.body.id);
      expect(stored.userId).toBe(userA.body.userId);
    });

    it("Unauthenticated API request to lists", async () => {
      const res = await request(app).get("/todo/lists");

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });
  });
});
