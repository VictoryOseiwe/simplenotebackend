import express from "express";

import {
  createNote,
  deleteAllNotes,
  deleteNoteById,
  getNoteById,
  getNotes,
  updateNote,
} from "../controllers/note.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

// create note route
router.post("/", authMiddleware, createNote);

// get all notes route
router.get("/", authMiddleware, getNotes);

// get note by id route
router.get("/:id", authMiddleware, getNoteById);

// update note by id route
router.put("/:id", authMiddleware, updateNote);

// delete note by id route
router.delete("/:id", authMiddleware, deleteNoteById);

// delete all notes route
router.delete("/", authMiddleware, deleteAllNotes);

export default router;
