import db from "../models/index.js";
import logger from "../config/logger.js";
import {
  getAccessibleListOrNull,
  getAccessibleTodoOrNull,
} from "../authorization/authorization.js";

const MAX_TITLE_LENGTH = 255;

const exports = {};

const parseId = (raw) => {
  const id = parseInt(raw, 10);
  return Number.isNaN(id) ? null : id;
};

const validateTitle = (title) => {
  if (typeof title !== "string" || !title.trim()) {
    return "Todo title is required.";
  }
  if (title.trim().length > MAX_TITLE_LENGTH) {
    return "Todo title must be 255 characters or fewer.";
  }
  return null;
};

const listNotFound = (id) => ({ message: `List with id=${id} not found.` });
const todoNotFound = (id) => ({ message: `Todo with id=${id} not found.` });

const todoOrder = [
  ["completed", "ASC"],
  ["createdAt", "ASC"],
];

exports.findAllByList = async (req, res) => {
  const listId = parseId(req.params.listId);
  if (listId === null) {
    return res.status(400).send({ message: "List id is invalid." });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);
    if (!list) {
      return res.status(404).send(listNotFound(listId));
    }

    const todos = await db.todo.findAll({
      where: { listId, userId: req.user.id },
      order: todoOrder,
    });
    return res.send(todos);
  } catch (err) {
    logger.error(`todo.findAllByList failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to retrieve todos." });
  }
};

exports.create = async (req, res) => {
  const listId = parseId(req.params.listId);
  if (listId === null) {
    return res.status(400).send({ message: "List id is invalid." });
  }

  const message = validateTitle(req.body?.title);
  if (message) {
    return res.status(400).send({ message });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);
    if (!list) {
      return res.status(404).send(listNotFound(listId));
    }

    const todo = await db.todo.create({
      title: req.body.title.trim(),
      completed: false,
      listId: list.id,
      userId: req.user.id,
    });
    return res.status(201).send(todo);
  } catch (err) {
    logger.error(`todo.create failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to create todo." });
  }
};

exports.update = async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).send({ message: "Todo id is invalid." });
  }

  if (Object.prototype.hasOwnProperty.call(req.body || {}, "title")) {
    const message = validateTitle(req.body.title);
    if (message) {
      return res.status(400).send({ message });
    }
  }

  try {
    const todo = await getAccessibleTodoOrNull(req, id);
    if (!todo) {
      return res.status(404).send(todoNotFound(id));
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "title")) {
      todo.title = req.body.title.trim();
    }
    if (Object.prototype.hasOwnProperty.call(req.body, "completed")) {
      todo.completed = Boolean(req.body.completed);
    }

    await todo.save();
    return res.send(todo);
  } catch (err) {
    logger.error(`todo.update failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to update todo." });
  }
};

exports.delete = async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).send({ message: "Todo id is invalid." });
  }

  try {
    const todo = await getAccessibleTodoOrNull(req, id);
    if (!todo) {
      return res.status(404).send(todoNotFound(id));
    }

    await todo.destroy();
    return res.status(200).send({ message: `Todo with id=${id} was deleted.` });
  } catch (err) {
    logger.error(`todo.delete failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to delete todo." });
  }
};

export default exports;
