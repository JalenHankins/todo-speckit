<script setup>
import { onMounted, ref } from "vue";
import ListServices from "../services/listServices.js";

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
  </v-container>
</template>
