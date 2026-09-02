import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";

/** Recreate tables. Drop leftover tables first so FKs cannot block sync. */
export const syncTestDatabase = async () => {
  await db.sequelize.query("SET FOREIGN_KEY_CHECKS = 0");
  await db.sequelize.getQueryInterface().dropAllTables();
  await db.sequelize.query("SET FOREIGN_KEY_CHECKS = 1");
  await db.sequelize.sync({ force: true });
};

export const resetTables = async () => {
  await db.todo.destroy({ where: {} });
  await db.list.destroy({ where: {} });
  await db.session.destroy({ where: {} });
  await db.user.destroy({ where: {} });
};

export const validRegisterBody = (overrides = {}) => ({
  fName: "Jane",
  lName: "Doe",
  email: "jdoe@example.com",
  username: "jdoe",
  password: "password123",
  ...overrides,
});

export const registerUser = async (overrides = {}) => {
  const body = validRegisterBody(overrides);
  const res = await request(app).post("/todo/register").send(body);
  return { res, body };
};
