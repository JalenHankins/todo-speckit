<script setup>
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import AuthServices from "../services/authServices.js";
import Utils from "../config/utils.js";

const hiddenRouteNames = new Set(["login", "register"]);
const route = useRoute();
const router = useRouter();
const loading = ref(false);

const visible = computed(() => !hiddenRouteNames.has(route.name));
const user = computed(() => Utils.getStore("user") || {});
const displayName = computed(() => {
  const first = user.value.fName || "";
  const last = user.value.lName || "";
  return `${first} ${last}`.trim();
});

async function signOut() {
  loading.value = true;
  try {
    await AuthServices.logoutUser();
  } catch {
    // Always clear the local session even if the API call fails.
  } finally {
    Utils.removeItem("user");
    loading.value = false;
    await router.push({ name: "login" });
  }
}
</script>

<template>
  <v-app-bar v-if="visible" color="primary">
    <v-spacer />
    <span class="text-on-primary me-4">{{ displayName }}</span>
    <v-btn variant="text" :loading="loading" @click="signOut">Sign out</v-btn>
  </v-app-bar>
</template>
