import { Notes } from "../model/note.model.js";
import { User } from "../model/user.model.js";

// Create a new note
export const createNote = async (req, res) => {
  try {
    const { title, content } = req.body;
    const { user } = req;

    const isUser = await User.findByPk(user.id);
    if (!isUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const newNote = await Notes.create({
      title,
      content,
      userId: user.id,
    });

    return res.status(201).json(newNote);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Create Note error", error: error.message });
    console.error("Create Note error:", error);
  }
};

// Get all notes for a user
export const getNotes = async (req, res) => {
  try {
    const { user } = req;
    const notes = await Notes.findAll({ where: { userId: user.id } });
    return res.status(200).json(notes);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Get Notes error", error: error.message });
    console.error("Get Notes error:", error);
  }
};

// Get a single note by ID
export const getNoteById = async (req, res) => {
  try {
    const { id } = req.params;
    const { user } = req;

    const note = await Notes.findOne({ where: { id, userId: user.id } });
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }
    return res.status(200).json(note);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Get Note error", error: error.message });
    console.error("Get Note error:", error);
  }
};

// Update a note by ID
export const updateNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content } = req.body;
    const { user } = req;

    const note = await Notes.findOne({ where: { id, userId: user.id } });
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

    note.title = title || note.title;
    note.content = content || note.content;
    await note.save();

    return res.status(200).json(note);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Update Note error", error: error.message });
    console.error("Update Note error:", error);
  }
};

// Delete a note by ID
export const deleteNoteById = async (req, res) => {
  try {
    const { id } = req.params;
    const { user } = req;

    const note = await Notes.findOne({ where: { id, userId: user.id } });
    if (!note) {
      return res.status(404).json({ message: "Note not found" });
    }

    await note.destroy();
    return res.status(200).json({ message: "Note deleted successfully" });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Delete Note error", error: error.message });
    console.error("Delete Note error:", error);
  }
};

// Delete all notes for a user
export const deleteAllNotes = async (req, res) => {
  try {
    const { user } = req;
    await Notes.destroy({ where: { userId: user.id } });
    return res.status(200).json({ message: "All notes deleted successfully" });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Delete All Notes error", error: error.message });
    console.error("Delete All Notes error:", error);
  }
};
