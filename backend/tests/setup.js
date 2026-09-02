import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, "..", ".env.test");
const examplePath = path.join(__dirname, "..", ".env.test.example");
const testEnvFile = fs.existsSync(envPath) ? envPath : examplePath;

dotenv.config({ path: testEnvFile, override: true });

process.env.NODE_ENV = "test";
