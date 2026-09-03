/**
 * Feature 3 — Todo List Item Management
 * Spec: features/feature-3-todo-list-item-management.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import { registerUser, resetTables, syncTestDatabase } from "./helpers.js";

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const createList = (token, name) =>
  request(app).post("/todo/lists").set(auth(token)).send({ name });

const createTodo = (token, listId, title, extra = {}) =>
  request(app)
    .post(`/todo/lists/${listId}/todos`)
    .set(auth(token))
    .send({ title, ...extra });

describe("Feature 3 — Todo List Item Management", () => {
  beforeAll(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  beforeEach(async () => {
    await resetTables();
  });

  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      const { res: registered } = await registerUser();
      const list = await createList(registered.body.token, "Groceries");

      const res = await createTodo(registered.body.token, list.body.id, "Buy milk");

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(Number),
        title: "Buy milk",
        completed: false,
        userId: registered.body.userId,
        listId: list.body.id,
      });
    });

    it("User adds a todo with an empty title", async () => {
      const { res: registered } = await registerUser();
      const list = await createList(registered.body.token, "Groceries");

      const res = await createTodo(registered.body.token, list.body.id, "   ");

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Todo title is required." });
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("User only sees their own todos when opening items", async () => {
      const { res: userA } = await registerUser({
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser({
        username: "userb",
        email: "userb@example.com",
      });

      const listA = await createList(userA.body.token, "Work");
      const listB = await createList(userB.body.token, "Work");
      await createTodo(userA.body.token, listA.body.id, "My task");
      await createTodo(userB.body.token, listB.body.id, "Their task");

      const res = await request(app)
        .get(`/todo/lists/${listA.body.id}/todos`)
        .set(auth(userA.body.token));

      expect(res.status).toBe(200);
      expect(res.body.map((todo) => todo.title)).toEqual(["My task"]);
      expect(res.body.map((todo) => todo.title)).not.toContain("Their task");
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      const { res: registered } = await registerUser();
      const list = await createList(registered.body.token, "Groceries");
      const created = await createTodo(registered.body.token, list.body.id, "Buy milk");

      const res = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(registered.body.token))
        .send({ completed: true });

      expect(res.status).toBe(200);
      expect(res.body.completed).toBe(true);
    });

    it("User marks a completed todo as incomplete", async () => {
      const { res: registered } = await registerUser();
      const list = await createList(registered.body.token, "Groceries");
      const created = await createTodo(registered.body.token, list.body.id, "Buy milk");
      await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(registered.body.token))
        .send({ completed: true });

      const res = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(registered.body.token))
        .send({ completed: false });

      expect(res.status).toBe(200);
      expect(res.body.completed).toBe(false);
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      const { res: registered } = await registerUser();
      const list = await createList(registered.body.token, "Groceries");
      const created = await createTodo(registered.body.token, list.body.id, "Buy milk");

      const res = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(registered.body.token))
        .send({ title: "Buy oat milk" });

      expect(res.status).toBe(200);
      expect(res.body.title).toBe("Buy oat milk");
    });

    it("User deletes a todo", async () => {
      const { res: registered } = await registerUser();
      const list = await createList(registered.body.token, "Groceries");
      const created = await createTodo(registered.body.token, list.body.id, "Buy milk");

      const res = await request(app)
        .delete(`/todo/todos/${created.body.id}`)
        .set(auth(registered.body.token));

      expect([200, 204]).toContain(res.status);

      const remaining = await request(app)
        .get(`/todo/lists/${list.body.id}/todos`)
        .set(auth(registered.body.token));
      expect(remaining.body.find((todo) => todo.id === created.body.id)).toBeUndefined();
    });
  });

  describe("US-3.5 — Private items only", () => {
    it("User cannot read todos in another user's list", async () => {
      const { res: userA } = await registerUser({
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser({
        username: "userb",
        email: "userb@example.com",
      });
      const listB = await createList(userB.body.token, "Secret");
      await createTodo(userB.body.token, listB.body.id, "Hidden task");

      const res = await request(app)
        .get(`/todo/lists/${listB.body.id}/todos`)
        .set(auth(userA.body.token));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `List with id=${listB.body.id} not found.`,
      });
      expect(JSON.stringify(res.body)).not.toContain("Hidden task");
    });

    it("User attempts to add a todo to another user's list", async () => {
      const { res: userA } = await registerUser({
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser({
        username: "userb",
        email: "userb@example.com",
      });
      const listB = await createList(userB.body.token, "Secret");

      const res = await createTodo(userA.body.token, listB.body.id, "Intruder task");

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `List with id=${listB.body.id} not found.`,
      });

      const remaining = await request(app)
        .get(`/todo/lists/${listB.body.id}/todos`)
        .set(auth(userB.body.token));
      expect(remaining.body.map((todo) => todo.title)).not.toContain("Intruder task");
    });

    it("User attempts to rename another user's todo", async () => {
      const { res: userA } = await registerUser({
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser({
        username: "userb",
        email: "userb@example.com",
      });
      const listB = await createList(userB.body.token, "Secret");
      const todoB = await createTodo(userB.body.token, listB.body.id, "Hidden task");

      const res = await request(app)
        .put(`/todo/todos/${todoB.body.id}`)
        .set(auth(userA.body.token))
        .send({ title: "Hijacked" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `Todo with id=${todoB.body.id} not found.`,
      });

      const stored = await db.todo.findByPk(todoB.body.id);
      expect(stored.title).toBe("Hidden task");
    });

    it("User attempts to delete another user's todo", async () => {
      const { res: userA } = await registerUser({
        username: "usera",
        email: "usera@example.com",
      });
      const { res: userB } = await registerUser({
        username: "userb",
        email: "userb@example.com",
      });
      const listB = await createList(userB.body.token, "Secret");
      const todoB = await createTodo(userB.body.token, listB.body.id, "Hidden task");

      const res = await request(app)
        .delete(`/todo/todos/${todoB.body.id}`)
        .set(auth(userA.body.token));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        message: `Todo with id=${todoB.body.id} not found.`,
      });

      const stored = await db.todo.findByPk(todoB.body.id);
      expect(stored).not.toBeNull();
    });

    it("Client cannot assign a todo to another user on create", async () => {
      const { res: userA } = await registerUser({
        username: "usera",
        email: "usera@example.com",
      });
      const list = await createList(userA.body.token, "Groceries");

      const res = await createTodo(userA.body.token, list.body.id, "Buy milk", {
        userId: 999,
      });

      expect(res.status).toBe(201);
      expect(res.body.userId).toBe(userA.body.userId);
      expect(res.body.userId).not.toBe(999);
    });

    it("Unauthenticated API request for todos", async () => {
      const res = await request(app).get("/todo/lists/1/todos");

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/i);
    });
  });

  describe("US-3.6 — Lists carry their items", () => {
    it("Deleting a list removes its todos", async () => {
      const { res: registered } = await registerUser();
      const list = await createList(registered.body.token, "Groceries");
      const milk = await createTodo(registered.body.token, list.body.id, "Buy milk");
      const eggs = await createTodo(registered.body.token, list.body.id, "Buy eggs");

      const res = await request(app)
        .delete(`/todo/lists/${list.body.id}`)
        .set(auth(registered.body.token));

      expect([200, 204]).toContain(res.status);
      expect(await db.todo.findByPk(milk.body.id)).toBeNull();
      expect(await db.todo.findByPk(eggs.body.id)).toBeNull();
    });
  });

  describe("Feature 5 — Todo Due Date", () => {
    describe("US-5.1 — Set a due date when creating a todo", () => {
      it("User adds a todo with a due date", async () => {
        const { res: registered } = await registerUser();
        const list = await createList(registered.body.token, "Groceries");

        const res = await createTodo(registered.body.token, list.body.id, "Buy milk", {
          dueDate: "2026-07-15",
        });

        expect(res.status).toBe(201);
        expect(res.body.dueDate).toBe("2026-07-15");
      });

      it("User adds a todo without a due date", async () => {
        const { res: registered } = await registerUser();
        const list = await createList(registered.body.token, "Groceries");

        const res = await createTodo(registered.body.token, list.body.id, "Buy milk");

        expect(res.status).toBe(201);
        expect(res.body.dueDate).toBeNull();
      });

      it("API rejects an invalid due date on create", async () => {
        const { res: registered } = await registerUser();
        const list = await createList(registered.body.token, "Groceries");

        const res = await createTodo(registered.body.token, list.body.id, "Task", {
          dueDate: "not-a-date",
        });

        expect(res.status).toBe(400);
        expect(res.body).toEqual({
          message: "Due date must be a valid date in YYYY-MM-DD format.",
        });
        expect(await db.todo.count()).toBe(0);
      });
    });

    describe("US-5.3 — Edit or clear a due date", () => {
      it("User sets a due date when editing a todo", async () => {
        const { res: registered } = await registerUser();
        const list = await createList(registered.body.token, "Groceries");
        const created = await createTodo(registered.body.token, list.body.id, "Buy milk");

        const res = await request(app)
          .put(`/todo/todos/${created.body.id}`)
          .set(auth(registered.body.token))
          .send({ dueDate: "2026-07-20" });

        expect(res.status).toBe(200);
        expect(res.body.dueDate).toBe("2026-07-20");
      });

      it("User clears a due date when editing a todo", async () => {
        const { res: registered } = await registerUser();
        const list = await createList(registered.body.token, "Groceries");
        const created = await createTodo(registered.body.token, list.body.id, "Buy milk", {
          dueDate: "2026-07-20",
        });

        const res = await request(app)
          .put(`/todo/todos/${created.body.id}`)
          .set(auth(registered.body.token))
          .send({ dueDate: null });

        expect(res.status).toBe(200);
        expect(res.body.dueDate).toBeNull();
      });

      it("API rejects an invalid due date on update", async () => {
        const { res: registered } = await registerUser();
        const list = await createList(registered.body.token, "Groceries");
        const created = await createTodo(registered.body.token, list.body.id, "Buy milk", {
          dueDate: "2026-07-15",
        });

        const res = await request(app)
          .put(`/todo/todos/${created.body.id}`)
          .set(auth(registered.body.token))
          .send({ dueDate: "2026-99-99" });

        expect(res.status).toBe(400);
        expect(res.body).toEqual({
          message: "Due date must be a valid date in YYYY-MM-DD format.",
        });

        const stored = await db.todo.findByPk(created.body.id);
        expect(stored.dueDate).toBe("2026-07-15");
      });

      it("User cannot set due date on another user's todo", async () => {
        const { res: userA } = await registerUser({
          username: "usera",
          email: "usera@example.com",
        });
        const { res: userB } = await registerUser({
          username: "userb",
          email: "userb@example.com",
        });
        const listB = await createList(userB.body.token, "Secret");
        const todoB = await createTodo(userB.body.token, listB.body.id, "Hidden task");

        const res = await request(app)
          .put(`/todo/todos/${todoB.body.id}`)
          .set(auth(userA.body.token))
          .send({ dueDate: "2026-07-15" });

        expect(res.status).toBe(404);
        expect(res.body).toEqual({
          message: `Todo with id=${todoB.body.id} not found.`,
        });

        const stored = await db.todo.findByPk(todoB.body.id);
        expect(stored.dueDate).toBeNull();
      });
    });
  });
});
