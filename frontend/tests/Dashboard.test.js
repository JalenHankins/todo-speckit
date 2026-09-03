/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import Dashboard from "../src/views/Dashboard.vue";
import ListServices from "../src/services/listServices.js";
import TodoServices from "../src/services/todoServices.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/listServices.js", () => ({
  default: {
    getAll: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("../src/services/todoServices.js", () => ({
  default: {
    getAll: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

const groceries = { id: 1, name: "Groceries", userId: 1 };
const work = { id: 2, name: "Work", userId: 1 };
const personal = { id: 3, name: "Personal", userId: 1 };

function buttonByText(root, text) {
  return [...root.querySelectorAll("button")].find((btn) =>
    btn.textContent.includes(text)
  );
}

function buttonByExactText(root, text) {
  return [...root.querySelectorAll("button")].find(
    (btn) => btn.textContent.trim() === text
  );
}

function getByAria(label) {
  return document.body.querySelector(`[aria-label="${label}"]`);
}

async function mountDashboard() {
  return mountWithPlugins(Dashboard, { attachTo: document.body });
}

describe("Feature 2 — Todo List Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ListServices.getAll.mockResolvedValue({ data: [] });
    TodoServices.getAll.mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      ListServices.create.mockResolvedValue({ data: groceries });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      buttonByText(document.body, "+ New List").click();
      await flushPromises();

      const input = document.body.querySelector('input[name="listName"]');
      input.value = "Groceries";
      input.dispatchEvent(new Event("input"));
      await flushPromises();

      buttonByText(document.body, "Create").click();
      await flushPromises();

      expect(ListServices.create).toHaveBeenCalledWith({ name: "Groceries" });
      expect(wrapper.text()).toContain("Groceries");
    });

    it("User creates a list with an empty name", async () => {
      await mountDashboard();
      await flushPromises();

      buttonByText(document.body, "+ New List").click();
      await flushPromises();
      buttonByText(document.body, "Create").click();
      await flushPromises();

      expect(document.body.textContent).toContain("List name is required.");
      expect(ListServices.create).not.toHaveBeenCalled();
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      ListServices.getAll.mockResolvedValue({ data: [work, personal] });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      expect(wrapper.text()).toContain("Work");
      expect(wrapper.text()).toContain("Personal");
      expect(wrapper.find('[aria-label="Edit list"]').exists()).toBe(true);
      expect(wrapper.find('[aria-label="Delete list"]').exists()).toBe(true);
    });

    it("User has no lists", async () => {
      const { wrapper } = await mountDashboard();
      await flushPromises();

      expect(wrapper.text()).toContain("No lists yet. Create your first list.");
    });
  });

  describe("US-2.3 — Manage list rows", () => {
    it("List rows show edit and delete actions", async () => {
      ListServices.getAll.mockResolvedValue({ data: [groceries] });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      expect(wrapper.text()).toContain("Groceries");
      expect(wrapper.find('[aria-label="Edit list"]').exists()).toBe(true);
      expect(wrapper.find('[aria-label="Delete list"]').exists()).toBe(true);
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      ListServices.getAll.mockResolvedValue({ data: [groceries] });
      ListServices.update.mockResolvedValue({
        data: { ...groceries, name: "Shopping" },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      wrapper.get('[aria-label="Edit list"]').trigger("click");
      await flushPromises();

      const input = document.body.querySelector('input[name="renameListName"]');
      input.value = "Shopping";
      input.dispatchEvent(new Event("input"));
      await flushPromises();

      buttonByText(document.body, "Save").click();
      await flushPromises();

      expect(ListServices.update).toHaveBeenCalledWith(1, { name: "Shopping" });
      expect(wrapper.text()).toContain("Shopping");
      expect(wrapper.text()).not.toContain("Groceries");
    });

    it("User deletes a list", async () => {
      ListServices.getAll.mockResolvedValue({ data: [groceries] });
      ListServices.delete.mockResolvedValue({ data: { message: "deleted" } });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      wrapper.get('[aria-label="Delete list"]').trigger("click");
      await flushPromises();
      buttonByText(document.body, "Delete").click();
      await flushPromises();

      expect(ListServices.delete).toHaveBeenCalledWith(1);
      expect(wrapper.text()).not.toContain("Groceries");
    });
  });
});

describe("Feature 3 — Todo List Item Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ListServices.getAll.mockResolvedValue({ data: [] });
    TodoServices.getAll.mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      ListServices.getAll.mockResolvedValue({ data: [groceries] });
      TodoServices.create.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          userId: 1,
        },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      wrapper.get('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();
      buttonByText(document.body, "+ Add Item").click();
      await flushPromises();

      const input = document.body.querySelector('input[name="todoTitle"]');
      input.value = "Buy milk";
      input.dispatchEvent(new Event("input"));
      await flushPromises();

      buttonByExactText(document.body, "Add").click();
      await flushPromises();

      expect(TodoServices.create).toHaveBeenCalledWith(1, { title: "Buy milk" });
      expect(document.body.textContent).toContain("Buy milk");
    });

    it("User adds a todo with an empty title", async () => {
      ListServices.getAll.mockResolvedValue({ data: [groceries] });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      wrapper.get('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();
      buttonByText(document.body, "+ Add Item").click();
      await flushPromises();
      buttonByExactText(document.body, "Add").click();
      await flushPromises();

      expect(document.body.textContent).toContain("Todo title is required.");
      expect(TodoServices.create).not.toHaveBeenCalled();
    });

    it("Add item is only available inside the items dialog", async () => {
      ListServices.getAll.mockResolvedValue({ data: [groceries] });

      await mountDashboard();
      await flushPromises();

      expect(document.body.textContent).not.toContain("+ Add Item");
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("List items dialog shows empty state", async () => {
      ListServices.getAll.mockResolvedValue({ data: [personal] });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      wrapper.get('[aria-label="View items for Personal"]').trigger("click");
      await flushPromises();

      expect(document.body.textContent).toContain("No todos in this list yet.");
    });

    it("User opens items for different lists", async () => {
      ListServices.getAll.mockResolvedValue({ data: [work, personal] });
      TodoServices.getAll
        .mockResolvedValueOnce({
          data: [{ id: 1, listId: 3, title: "Call mom", completed: false }],
        })
        .mockResolvedValueOnce({
          data: [
            { id: 2, listId: 2, title: "Email client", completed: false },
            { id: 3, listId: 2, title: "Write report", completed: false },
          ],
        });

      const { wrapper } = await mountDashboard();
      await flushPromises();

      wrapper.get('[aria-label="View items for Personal"]').trigger("click");
      await flushPromises();
      expect(document.body.textContent).toContain("Call mom");
      expect(document.body.textContent).not.toContain("Email client");

      buttonByText(document.body, "Close").click();
      await flushPromises();

      wrapper.get('[aria-label="View items for Work"]').trigger("click");
      await flushPromises();
      expect(document.body.textContent).toContain("Email client");
      expect(document.body.textContent).toContain("Write report");
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      ListServices.getAll.mockResolvedValue({ data: [groceries] });
      TodoServices.getAll.mockResolvedValue({
        data: [{ id: 10, listId: 1, title: "Buy milk", completed: false }],
      });
      TodoServices.update.mockResolvedValue({
        data: { id: 10, listId: 1, title: "Buy milk", completed: true },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      wrapper.get('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();

      getByAria("Toggle Buy milk").click();
      await flushPromises();

      expect(TodoServices.update).toHaveBeenCalledWith(10, { completed: true });
      expect(document.body.querySelector(".text-decoration-line-through")).not.toBeNull();
    });

    it("User marks a completed todo as incomplete", async () => {
      ListServices.getAll.mockResolvedValue({ data: [groceries] });
      TodoServices.getAll.mockResolvedValue({
        data: [{ id: 10, listId: 1, title: "Buy milk", completed: true }],
      });
      TodoServices.update.mockResolvedValue({
        data: { id: 10, listId: 1, title: "Buy milk", completed: false },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      wrapper.get('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();

      getByAria("Toggle Buy milk").click();
      await flushPromises();

      expect(TodoServices.update).toHaveBeenCalledWith(10, { completed: false });
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      ListServices.getAll.mockResolvedValue({ data: [groceries] });
      TodoServices.getAll.mockResolvedValue({
        data: [{ id: 10, listId: 1, title: "Buy milk", completed: false }],
      });
      TodoServices.update.mockResolvedValue({
        data: { id: 10, listId: 1, title: "Buy oat milk", completed: false },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      wrapper.get('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();
      getByAria("Edit todo").click();
      await flushPromises();

      const input = document.body.querySelector('input[name="editTodoTitle"]');
      input.value = "Buy oat milk";
      input.dispatchEvent(new Event("input"));
      await flushPromises();
      buttonByText(document.body, "Save").click();
      await flushPromises();

      expect(TodoServices.update).toHaveBeenCalledWith(10, { title: "Buy oat milk" });
      expect(document.body.textContent).toContain("Buy oat milk");
    });

    it("User deletes a todo", async () => {
      ListServices.getAll.mockResolvedValue({ data: [groceries] });
      TodoServices.getAll.mockResolvedValue({
        data: [{ id: 10, listId: 1, title: "Buy milk", completed: false }],
      });
      TodoServices.delete.mockResolvedValue({ data: { message: "deleted" } });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      wrapper.get('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();
      getByAria("Delete todo").click();
      await flushPromises();

      const confirm = [...document.body.querySelectorAll("button")].find(
        (btn) => btn.textContent.trim() === "Delete"
      );
      confirm.click();
      await flushPromises();

      expect(TodoServices.delete).toHaveBeenCalledWith(10);
      expect(document.body.textContent).toContain("No todos in this list yet.");
    });
  });
});

function yesterdayIso() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

describe("Feature 5 — Todo Due Date", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ListServices.getAll.mockResolvedValue({ data: [] });
    TodoServices.getAll.mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  describe("US-5.1 — Set a due date when creating a todo", () => {
    it("User adds a todo with a due date", async () => {
      ListServices.getAll.mockResolvedValue({ data: [groceries] });
      TodoServices.create.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          dueDate: "2026-07-15",
          userId: 1,
        },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      wrapper.get('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();
      buttonByText(document.body, "+ Add Item").click();
      await flushPromises();

      const title = document.body.querySelector('input[name="todoTitle"]');
      title.value = "Buy milk";
      title.dispatchEvent(new Event("input"));
      const due = document.body.querySelector('input[name="todoDueDate"]');
      due.value = "2026-07-15";
      due.dispatchEvent(new Event("input"));
      await flushPromises();

      buttonByExactText(document.body, "Add").click();
      await flushPromises();

      expect(TodoServices.create).toHaveBeenCalledWith(1, {
        title: "Buy milk",
        dueDate: "2026-07-15",
      });
      expect(document.body.textContent).toContain("Jul 15, 2026");
    });
  });

  describe("US-5.3 — Edit or clear a due date", () => {
    it("User sets a due date when editing a todo", async () => {
      ListServices.getAll.mockResolvedValue({ data: [groceries] });
      TodoServices.getAll.mockResolvedValue({
        data: [{ id: 10, listId: 1, title: "Buy milk", completed: false, dueDate: null }],
      });
      TodoServices.update.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          dueDate: "2026-07-20",
        },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      wrapper.get('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();
      getByAria("Edit todo").click();
      await flushPromises();

      const due = document.body.querySelector('input[name="editTodoDueDate"]');
      due.value = "2026-07-20";
      due.dispatchEvent(new Event("input"));
      await flushPromises();
      buttonByText(document.body, "Save").click();
      await flushPromises();

      expect(TodoServices.update).toHaveBeenCalledWith(10, {
        title: "Buy milk",
        dueDate: "2026-07-20",
      });
      expect(document.body.textContent).toContain("Jul 20, 2026");
    });

    it("User clears a due date when editing a todo", async () => {
      ListServices.getAll.mockResolvedValue({ data: [groceries] });
      TodoServices.getAll.mockResolvedValue({
        data: [
          { id: 10, listId: 1, title: "Buy milk", completed: false, dueDate: "2026-07-20" },
        ],
      });
      TodoServices.update.mockResolvedValue({
        data: {
          id: 10,
          listId: 1,
          title: "Buy milk",
          completed: false,
          dueDate: null,
        },
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      wrapper.get('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();
      getByAria("Edit todo").click();
      await flushPromises();

      const due = document.body.querySelector('input[name="editTodoDueDate"]');
      due.value = "";
      due.dispatchEvent(new Event("input"));
      await flushPromises();
      buttonByText(document.body, "Save").click();
      await flushPromises();

      expect(TodoServices.update).toHaveBeenCalledWith(10, {
        title: "Buy milk",
        dueDate: null,
      });
      expect(document.body.querySelector('[data-testid="todo-due-date"]')).toBeNull();
    });
  });

  describe("US-5.4 — Spot overdue todos", () => {
    it("Incomplete todo past due date is styled as overdue", async () => {
      const dueDate = yesterdayIso();
      ListServices.getAll.mockResolvedValue({ data: [groceries] });
      TodoServices.getAll.mockResolvedValue({
        data: [{ id: 10, listId: 1, title: "Buy milk", completed: false, dueDate }],
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      wrapper.get('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();

      const dueEl = document.body.querySelector('[data-testid="todo-due-date"]');
      expect(dueEl).not.toBeNull();
      expect(dueEl.classList.contains("text-error")).toBe(true);
    });

    it("Completed todo past due date is not styled as overdue", async () => {
      const dueDate = yesterdayIso();
      ListServices.getAll.mockResolvedValue({ data: [groceries] });
      TodoServices.getAll.mockResolvedValue({
        data: [{ id: 10, listId: 1, title: "Buy milk", completed: true, dueDate }],
      });

      const { wrapper } = await mountDashboard();
      await flushPromises();
      wrapper.get('[aria-label="View items for Groceries"]').trigger("click");
      await flushPromises();

      const dueEl = document.body.querySelector('[data-testid="todo-due-date"]');
      expect(dueEl).not.toBeNull();
      expect(dueEl.classList.contains("text-error")).toBe(false);
    });
  });
});
