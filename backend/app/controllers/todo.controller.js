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

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const INVALID_DUE_DATE = "Due date must be a valid date in YYYY-MM-DD format.";

const listNotFound = (id) => ({ message: `List with id=${id} not found.` });
const todoNotFound = (id) => ({ message: `Todo with id=${id} not found.` });

const parseDueDate = (value) => {
  if (value === undefined) {
    return { omitted: true };
  }
  if (value === null || value === "") {
    return { value: null };
  }
  if (typeof value !== "string" || !DATE_ONLY_REGEX.test(value)) {
    return { error: INVALID_DUE_DATE };
  }

  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  const valid =
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day;

  if (!valid) {
    return { error: INVALID_DUE_DATE };
  }

  return { value };
};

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

  const dueDateResult = parseDueDate(req.body?.dueDate);
  if (dueDateResult.error) {
    return res.status(400).send({ message: dueDateResult.error });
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
      dueDate: dueDateResult.omitted ? null : dueDateResult.value,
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

  const dueDateResult = Object.prototype.hasOwnProperty.call(req.body || {}, "dueDate")
    ? parseDueDate(req.body.dueDate)
    : { omitted: true };
  if (dueDateResult.error) {
    return res.status(400).send({ message: dueDateResult.error });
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
    if (!dueDateResult.omitted) {
      todo.dueDate = dueDateResult.value;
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
