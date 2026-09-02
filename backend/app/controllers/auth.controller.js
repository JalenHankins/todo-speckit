import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import db from "../models/index.js";
import authConfig from "../config/auth.config.js";
import logger from "../config/logger.js";

const SALT_ROUNDS = 10;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const exports = {};

const toAuthPayload = (user, token) => ({
  userId: user.id,
  username: user.username,
  email: user.email,
  fName: user.fName,
  lName: user.lName,
  role: user.role,
  token,
});

const requiredMessage = (value, message) => {
  if (!value || !String(value).trim()) {
    return message;
  }
  return null;
};

const issueOrReuseSession = async (user) => {
  const existing = await db.session.findOne({
    where: {
      userId: user.id,
      expirationDate: { [Op.gt]: new Date() },
      token: { [Op.ne]: "" },
    },
  });

  if (existing) {
    return existing.token;
  }

  const token = jwt.sign({ id: user.id }, authConfig.secret, { expiresIn: 86400 });
  await db.session.create({
    token,
    email: user.email,
    expirationDate: new Date(Date.now() + SESSION_TTL_MS),
    userId: user.id,
  });

  return token;
};

exports.register = async (req, res) => {
  const fName = req.body.fName;
  const lName = req.body.lName;
  const email = typeof req.body.email === "string" ? req.body.email.trim() : "";
  const username =
    typeof req.body.username === "string" ? req.body.username.trim().toLowerCase() : "";
  const password = req.body.password;

  const missing =
    requiredMessage(fName, "First name is required.") ||
    requiredMessage(lName, "Last name is required.") ||
    requiredMessage(email, "Email is required.") ||
    requiredMessage(username, "Username is required.") ||
    requiredMessage(password, "Password is required.");

  if (missing) {
    return res.status(400).send({ message: missing });
  }

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).send({ message: "Enter a valid email address." });
  }

  if (String(password).length < 8) {
    return res.status(400).send({ message: "Password must be at least 8 characters." });
  }

  try {
    const duplicateUsername = await db.user.findOne({ where: { username } });
    if (duplicateUsername) {
      return res.status(400).send({ message: "Username is already taken." });
    }

    const duplicateEmail = await db.user.findOne({ where: { email } });
    if (duplicateEmail) {
      return res.status(400).send({ message: "Email is already registered." });
    }

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await db.user.create({
      fName: String(fName).trim(),
      lName: String(lName).trim(),
      email,
      username,
      password: hashed,
      role: "worker",
    });

    const token = await issueOrReuseSession(user);
    return res.status(201).send(toAuthPayload(user, token));
  } catch (err) {
    logger.error(`register failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to register user." });
  }
};

exports.login = async (req, res) => {
  const username =
    typeof req.body.username === "string" ? req.body.username.trim().toLowerCase() : "";
  const password = req.body.password;

  const missing =
    requiredMessage(username, "Username is required.") ||
    requiredMessage(password, "Password is required.");

  if (missing) {
    return res.status(400).send({ message: missing });
  }

  try {
    const user = await db.user.unscoped().findOne({ where: { username } });
    if (!user) {
      return res.status(401).send({ message: "Invalid username or password." });
    }

    const matches = await bcrypt.compare(password, user.password);
    if (!matches) {
      return res.status(401).send({ message: "Invalid username or password." });
    }

    const token = await issueOrReuseSession(user);
    return res.status(200).send(toAuthPayload(user, token));
  } catch (err) {
    logger.error(`login failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to sign in." });
  }
};

exports.logout = async (req, res) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";

  try {
    const session = await db.session.findOne({ where: { token } });
    if (session) {
      session.token = "";
      await session.save();
    }

    return res.send({ message: "Logged out successfully." });
  } catch (err) {
    logger.error(`logout failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to sign out." });
  }
};

export default exports;
