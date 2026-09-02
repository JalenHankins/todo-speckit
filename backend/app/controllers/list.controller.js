import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleListOrNull } from "../authorization/authorization.js";

const MAX_NAME_LENGTH = 100;

const exports = {};

const parseListId = (raw) => {
  const id = parseInt(raw, 10);
  return Number.isNaN(id) ? null : id;
};

const validateName = (name) => {
  if (typeof name !== "string" || !name.trim()) {
    return "List name is required.";
  }
  if (name.trim().length > MAX_NAME_LENGTH) {
    return "List name must be 100 characters or fewer.";
  }
  return null;
};

const notFound = (id) => ({ message: `List with id=${id} not found.` });

exports.findAll = async (req, res) => {
  try {
    const lists = await db.list.findAll({
      where: { userId: req.user.id },
      order: [["name", "ASC"]],
    });
    return res.send(lists);
  } catch (err) {
    logger.error(`list.findAll failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to retrieve lists." });
  }
};

exports.create = async (req, res) => {
  const message = validateName(req.body?.name);
  if (message) {
    return res.status(400).send({ message });
  }

  try {
    const list = await db.list.create({
      name: req.body.name.trim(),
      userId: req.user.id,
    });
    return res.status(201).send(list);
  } catch (err) {
    logger.error(`list.create failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to create list." });
  }
};

exports.update = async (req, res) => {
  const id = parseListId(req.params.listId);
  if (id === null) {
    return res.status(400).send({ message: "List id is invalid." });
  }

  const message = validateName(req.body?.name);
  if (message) {
    return res.status(400).send({ message });
  }

  try {
    const list = await getAccessibleListOrNull(req, id);
    if (!list) {
      return res.status(404).send(notFound(id));
    }

    list.name = req.body.name.trim();
    await list.save();
    return res.send(list);
  } catch (err) {
    logger.error(`list.update failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to update list." });
  }
};

exports.delete = async (req, res) => {
  const id = parseListId(req.params.listId);
  if (id === null) {
    return res.status(400).send({ message: "List id is invalid." });
  }

  try {
    const list = await getAccessibleListOrNull(req, id);
    if (!list) {
      return res.status(404).send(notFound(id));
    }

    await db.todo.destroy({ where: { listId: list.id, userId: req.user.id } });
    await list.destroy();
    return res.status(200).send({ message: `List with id=${id} was deleted.` });
  } catch (err) {
    logger.error(`list.delete failed: ${err.message}`);
    return res.status(500).send({ message: "Unable to delete list." });
  }
};

export default exports;
