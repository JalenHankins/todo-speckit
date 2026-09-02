/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { flushPromises } from "@vue/test-utils";
import Dashboard from "../src/views/Dashboard.vue";
import ListServices from "../src/services/listServices.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/listServices.js", () => ({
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

async function mountDashboard() {
  return mountWithPlugins(Dashboard, { attachTo: document.body });
}

describe("Feature 2 — Todo List Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ListServices.getAll.mockResolvedValue({ data: [] });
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
