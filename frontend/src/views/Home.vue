<script setup>
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import AuthServices from "../services/authServices.js";
import Utils from "../config/utils.js";

const router = useRouter();
const loading = ref(false);
const user = computed(() => Utils.getStore("user") || {});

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
  <v-container class="py-10">
    <h1 class="text-h4 mb-2">Welcome, {{ user.fName }}</h1>
    <p class="text-body-1 mb-6">You are signed in.</p>
    <v-btn
      color="primary"
      variant="elevated"
      class="oc-cta"
      :loading="loading"
      @click="signOut"
    >
      Sign out
    </v-btn>
  </v-container>
</template>
