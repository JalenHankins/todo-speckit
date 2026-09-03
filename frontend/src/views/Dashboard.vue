<script setup>
import { onMounted, ref } from "vue";
import ListServices from "../services/listServices.js";
import TodoServices from "../services/todoServices.js";
import {
  formatDueDate,
  isTodoOverdue,
  optionalDueDateRules,
  toDateInputValue,
} from "../config/validation.js";

const lists = ref([]);
const loading = ref(false);
const errorMessage = ref("");

const createDialog = ref(false);
const createForm = ref(null);
const createName = ref("");
const createLoading = ref(false);
const nameRules = [(value) => !!value?.trim() || "List name is required."];

const renameDialog = ref(false);
const renameForm = ref(null);
const renameName = ref("");
const renameLoading = ref(false);
const listBeingRenamed = ref(null);

const deleteDialog = ref(false);
const deleteLoading = ref(false);
const listBeingDeleted = ref(null);

const itemsDialog = ref(false);
const itemsList = ref(null);
const todos = ref([]);
const todosLoading = ref(false);
const itemsError = ref("");

const addItemDialog = ref(false);
const addItemForm = ref(null);
const addItemTitle = ref("");
const addItemDueDate = ref("");
const addItemLoading = ref(false);
const titleRules = [(value) => !!value?.trim() || "Todo title is required."];
const dueDateRules = optionalDueDateRules;

const editItemDialog = ref(false);
const editItemForm = ref(null);
const editItemTitle = ref("");
const editItemDueDate = ref("");
const editItemLoading = ref(false);
const todoBeingEdited = ref(null);

const deleteItemDialog = ref(false);
const deleteItemLoading = ref(false);
const todoBeingDeleted = ref(null);

async function loadLists() {
  loading.value = true;
  errorMessage.value = "";
  try {
    const res = await ListServices.getAll();
    lists.value = res.data;
  } catch (err) {
    errorMessage.value = err.response?.data?.message || "Unable to load lists.";
  } finally {
    loading.value = false;
  }
}

function sortLists() {
  lists.value = [...lists.value].sort((a, b) => a.name.localeCompare(b.name));
}

function openCreate() {
  createName.value = "";
  createDialog.value = true;
}

async function createList() {
  const { valid } = await createForm.value.validate();
  if (!valid) {
    return;
  }

  createLoading.value = true;
  errorMessage.value = "";
  try {
    const res = await ListServices.create({ name: createName.value.trim() });
    lists.value = [...lists.value, res.data];
    sortLists();
    createDialog.value = false;
    createName.value = "";
  } catch (err) {
    errorMessage.value = err.response?.data?.message || "Unable to create list.";
  } finally {
    createLoading.value = false;
  }
}

function openRename(list) {
  listBeingRenamed.value = list;
  renameName.value = list.name;
  renameDialog.value = true;
}

async function renameList() {
  const { valid } = await renameForm.value.validate();
  if (!valid) {
    return;
  }

  renameLoading.value = true;
  errorMessage.value = "";
  try {
    const res = await ListServices.update(listBeingRenamed.value.id, {
      name: renameName.value.trim(),
    });
    lists.value = lists.value.map((list) =>
      list.id === res.data.id ? res.data : list
    );
    sortLists();
    renameDialog.value = false;
  } catch (err) {
    errorMessage.value = err.response?.data?.message || "Unable to rename list.";
  } finally {
    renameLoading.value = false;
  }
}

function openDelete(list) {
  listBeingDeleted.value = list;
  deleteDialog.value = true;
}

async function deleteList() {
  deleteLoading.value = true;
  errorMessage.value = "";
  try {
    await ListServices.delete(listBeingDeleted.value.id);
    lists.value = lists.value.filter((list) => list.id !== listBeingDeleted.value.id);
    deleteDialog.value = false;
  } catch (err) {
    errorMessage.value = err.response?.data?.message || "Unable to delete list.";
  } finally {
    deleteLoading.value = false;
  }
}

async function loadTodos() {
  todosLoading.value = true;
  itemsError.value = "";
  try {
    const res = await TodoServices.getAll(itemsList.value.id);
    todos.value = res.data;
  } catch (err) {
    itemsError.value = err.response?.data?.message || "Unable to load todos.";
  } finally {
    todosLoading.value = false;
  }
}

async function openItems(list) {
  itemsList.value = list;
  todos.value = [];
  itemsDialog.value = true;
  await loadTodos();
}

function closeItems() {
  itemsDialog.value = false;
  addItemDialog.value = false;
  editItemDialog.value = false;
  deleteItemDialog.value = false;
}

function openAddItem() {
  addItemTitle.value = "";
  addItemDueDate.value = "";
  addItemDialog.value = true;
}

async function addItem() {
  const { valid } = await addItemForm.value.validate();
  if (!valid) {
    return;
  }

  addItemLoading.value = true;
  itemsError.value = "";
  try {
    const payload = { title: addItemTitle.value.trim() };
    if (addItemDueDate.value?.trim()) {
      payload.dueDate = addItemDueDate.value.trim();
    }
    const res = await TodoServices.create(itemsList.value.id, payload);
    todos.value = [...todos.value, res.data];
    addItemDialog.value = false;
    addItemTitle.value = "";
    addItemDueDate.value = "";
  } catch (err) {
    itemsError.value = err.response?.data?.message || "Unable to add todo.";
  } finally {
    addItemLoading.value = false;
  }
}

async function toggleComplete(todo, completed) {
  itemsError.value = "";
  try {
    const res = await TodoServices.update(todo.id, { completed });
    todos.value = todos.value.map((item) => (item.id === todo.id ? res.data : item));
  } catch (err) {
    itemsError.value = err.response?.data?.message || "Unable to update todo.";
  }
}

function openEditItem(todo) {
  todoBeingEdited.value = todo;
  editItemTitle.value = todo.title;
  editItemDueDate.value = toDateInputValue(todo.dueDate);
  editItemDialog.value = true;
}

async function saveEditItem() {
  const { valid } = await editItemForm.value.validate();
  if (!valid) {
    return;
  }

  editItemLoading.value = true;
  itemsError.value = "";
  try {
    const payload = { title: editItemTitle.value.trim() };
    const nextDue = editItemDueDate.value?.trim() || null;
    const prevDue = todoBeingEdited.value.dueDate || null;
    if (nextDue !== prevDue) {
      payload.dueDate = nextDue;
    }
    const res = await TodoServices.update(todoBeingEdited.value.id, payload);
    todos.value = todos.value.map((item) =>
      item.id === res.data.id ? res.data : item
    );
    editItemDialog.value = false;
  } catch (err) {
    itemsError.value = err.response?.data?.message || "Unable to update todo.";
  } finally {
    editItemLoading.value = false;
  }
}

function openDeleteItem(todo) {
  todoBeingDeleted.value = todo;
  deleteItemDialog.value = true;
}

async function deleteItem() {
  deleteItemLoading.value = true;
  itemsError.value = "";
  try {
    await TodoServices.delete(todoBeingDeleted.value.id);
    todos.value = todos.value.filter((item) => item.id !== todoBeingDeleted.value.id);
    deleteItemDialog.value = false;
  } catch (err) {
    itemsError.value = err.response?.data?.message || "Unable to delete todo.";
  } finally {
    deleteItemLoading.value = false;
  }
}

onMounted(loadLists);
</script>

<template>
  <v-container class="py-10">
    <v-card>
      <v-card-item>
        <h1 class="text-h4">My Lists</h1>
        <template #append>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            @click="openCreate"
          >
            + New List
          </v-btn>
        </template>
      </v-card-item>

      <v-card-text>
        <v-progress-linear v-if="loading" indeterminate class="mb-4" />
        <v-alert v-if="errorMessage" type="error" class="mb-4">
          {{ errorMessage }}
        </v-alert>

        <p v-if="!loading && lists.length === 0" class="text-body-1">
          No lists yet. Create your first list.
        </p>

        <v-list v-if="lists.length">
          <v-list-item v-for="list in lists" :key="list.id">
            <v-list-item-title>{{ list.name }}</v-list-item-title>
            <template #append>
              <v-btn
                icon
                size="small"
                :aria-label="`View items for ${list.name}`"
                @click="openItems(list)"
              >
                <v-icon>mdi-format-list-bulleted</v-icon>
              </v-btn>
              <v-btn
                icon
                size="small"
                aria-label="Edit list"
                @click="openRename(list)"
              >
                <v-icon>mdi-pencil</v-icon>
              </v-btn>
              <v-btn
                icon
                size="small"
                aria-label="Delete list"
                @click="openDelete(list)"
              >
                <v-icon>mdi-delete</v-icon>
              </v-btn>
            </template>
          </v-list-item>
        </v-list>
      </v-card-text>
    </v-card>

    <v-dialog v-model="createDialog" max-width="480">
      <v-card>
        <v-card-title>New List</v-card-title>
        <v-card-text>
          <v-form ref="createForm" @submit.prevent="createList">
            <v-text-field
              v-model="createName"
              name="listName"
              label="List name"
              :rules="nameRules"
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="createDialog = false">
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="createLoading"
            @click="createList"
          >
            Create
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="renameDialog" max-width="480">
      <v-card>
        <v-card-title>Rename List</v-card-title>
        <v-card-text>
          <v-form ref="renameForm" @submit.prevent="renameList">
            <v-text-field
              v-model="renameName"
              name="renameListName"
              label="List name"
              :rules="nameRules"
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="renameDialog = false">
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="renameLoading"
            @click="renameList"
          >
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteDialog" max-width="480">
      <v-card>
        <v-card-title>Delete List</v-card-title>
        <v-card-text>
          Delete {{ listBeingDeleted?.name }}? This cannot be undone.
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="deleteDialog = false">
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="deleteLoading"
            @click="deleteList"
          >
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-if="itemsDialog" v-model="itemsDialog" max-width="640">
      <v-card>
        <v-card-item>
          <v-card-title>{{ itemsList?.name }} — Items</v-card-title>
          <template #append>
            <v-btn
              color="primary"
              variant="elevated"
              class="oc-cta"
              @click="openAddItem"
            >
              + Add Item
            </v-btn>
          </template>
        </v-card-item>
        <v-card-text>
          <v-progress-linear v-if="todosLoading" indeterminate class="mb-4" />
          <v-alert v-if="itemsError" type="error" class="mb-4">
            {{ itemsError }}
          </v-alert>
          <p v-if="!todosLoading && todos.length === 0" class="text-body-1">
            No todos in this list yet.
          </p>
          <v-list v-if="todos.length">
            <v-list-item v-for="todo in todos" :key="todo.id">
              <template #prepend>
                <v-checkbox
                  :model-value="todo.completed"
                  hide-details
                  density="compact"
                  :aria-label="`Toggle ${todo.title}`"
                  @update:model-value="toggleComplete(todo, $event)"
                />
              </template>
              <v-list-item-title :class="{ 'text-decoration-line-through text-medium-emphasis': todo.completed }">
                {{ todo.title }}
              </v-list-item-title>
              <v-list-item-subtitle v-if="todo.dueDate">
                <span
                  :class="{ 'text-error': isTodoOverdue(todo) }"
                  data-testid="todo-due-date"
                >
                  {{ formatDueDate(todo.dueDate) }}
                </span>
              </v-list-item-subtitle>
              <template #append>
                <v-btn
                  icon
                  size="small"
                  aria-label="Edit todo"
                  @click="openEditItem(todo)"
                >
                  <v-icon>mdi-pencil</v-icon>
                </v-btn>
                <v-btn
                  icon
                  size="small"
                  aria-label="Delete todo"
                  @click="openDeleteItem(todo)"
                >
                  <v-icon>mdi-delete</v-icon>
                </v-btn>
              </template>
            </v-list-item>
          </v-list>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="closeItems">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="addItemDialog" max-width="480">
      <v-card>
        <v-card-title>Add Item</v-card-title>
        <v-card-text>
          <v-form ref="addItemForm" @submit.prevent="addItem">
            <v-text-field
              v-model="addItemTitle"
              name="todoTitle"
              label="Todo title"
              :rules="titleRules"
            />
            <v-text-field
              v-model="addItemDueDate"
              name="todoDueDate"
              label="Due date"
              type="date"
              :rules="dueDateRules"
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="addItemDialog = false">
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="addItemLoading"
            @click="addItem"
          >
            Add
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="editItemDialog" max-width="480">
      <v-card>
        <v-card-title>Edit Item</v-card-title>
        <v-card-text>
          <v-form ref="editItemForm" @submit.prevent="saveEditItem">
            <v-text-field
              v-model="editItemTitle"
              name="editTodoTitle"
              label="Todo title"
              :rules="titleRules"
            />
            <v-text-field
              v-model="editItemDueDate"
              name="editTodoDueDate"
              label="Due date"
              type="date"
              :rules="dueDateRules"
            />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="editItemDialog = false">
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="editItemLoading"
            @click="saveEditItem"
          >
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteItemDialog" max-width="480">
      <v-card>
        <v-card-title>Delete Item</v-card-title>
        <v-card-text>
          Delete {{ todoBeingDeleted?.title }}?
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="deleteItemDialog = false">
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="deleteItemLoading"
            @click="deleteItem"
          >
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
