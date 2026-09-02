<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import AuthServices from "../services/authServices.js";
import Utils from "../config/utils.js";
import { emailRules } from "../config/validation.js";

const router = useRouter();
const form = ref(null);
const loading = ref(false);
const errorMessage = ref("");
const fName = ref("");
const lName = ref("");
const email = ref("");
const username = ref("");
const password = ref("");
const confirmPassword = ref("");

const requiredTrim = (message) => (value) => !!value?.trim() || message;
const usernameRules = [requiredTrim("Username is required.")];
const firstNameRules = [requiredTrim("First name is required.")];
const lastNameRules = [requiredTrim("Last name is required.")];
const passwordRules = [
  (value) => !!value || "Password is required.",
  (value) => (value && value.length >= 8) || "Password must be at least 8 characters.",
];
const confirmPasswordRules = [
  (value) => value === password.value || "Passwords do not match.",
];

async function onSubmit() {
  errorMessage.value = "";
  const { valid } = await form.value.validate();
  if (!valid) {
    return;
  }

  loading.value = true;
  try {
    const res = await AuthServices.registerUser({
      fName: fName.value.trim(),
      lName: lName.value.trim(),
      email: email.value.trim(),
      username: username.value.trim(),
      password: password.value,
    });
    Utils.setStore("user", res.data);
    await router.push({ name: "home" });
  } catch (err) {
    errorMessage.value = err.response?.data?.message || "Unable to create account.";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <v-container class="py-10">
    <v-row justify="center">
      <v-col cols="12" md="6">
        <v-card class="pa-6" elevation="4">
          <v-card-title class="text-h5 px-0">Create account</v-card-title>
          <v-card-text class="px-0">
            <v-alert v-if="errorMessage" type="error" class="mb-4">
              {{ errorMessage }}
            </v-alert>
            <v-form ref="form" @submit.prevent="onSubmit">
              <v-text-field
                v-model="fName"
                name="fName"
                label="First name"
                :rules="firstNameRules"
                autocomplete="given-name"
                class="mb-2"
              />
              <v-text-field
                v-model="lName"
                name="lName"
                label="Last name"
                :rules="lastNameRules"
                autocomplete="family-name"
                class="mb-2"
              />
              <v-text-field
                v-model="email"
                name="email"
                label="Email"
                type="email"
                :rules="emailRules"
                autocomplete="email"
                class="mb-2"
              />
              <v-text-field
                v-model="username"
                name="username"
                label="Username"
                :rules="usernameRules"
                autocomplete="username"
                class="mb-2"
              />
              <v-text-field
                v-model="password"
                name="password"
                label="Password"
                type="password"
                :rules="passwordRules"
                autocomplete="new-password"
                class="mb-2"
              />
              <v-text-field
                v-model="confirmPassword"
                name="confirmPassword"
                label="Confirm password"
                type="password"
                :rules="confirmPasswordRules"
                autocomplete="new-password"
                class="mb-4"
              />
              <v-btn
                type="submit"
                color="primary"
                variant="elevated"
                class="oc-cta"
                :loading="loading"
                block
              >
                Create account
              </v-btn>
            </v-form>
          </v-card-text>
          <v-card-actions class="px-0">
            <v-btn variant="text" color="secondary" :to="{ name: 'login' }">
              Already have an account? Sign in
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>
