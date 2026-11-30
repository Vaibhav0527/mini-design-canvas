import mongoose from 'mongoose';
import Canvas from '../models/Canvas.js';
import { validateCanvasPayload } from '../validators/canvasValidator.js';

/**
 * POST /api/canvases
 * Creates and persists a new canvas.
 */
export async function createCanvas(req, res, next) {
  try {
    const { error, data } = validateCanvasPayload(req.body, { isUpdate: false });
    if (error) {
      return res.status(400).json({ message: error });
    }

    const canvas = await Canvas.create({
      ownerId: req.account.id,
      name: data.name,
      elements: data.elements || [],
    });

    return res.status(201).json(canvas);
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/canvases
 * Lists saved canvases owned by the authenticated user, sorted by most recently updated.
 */
export async function getCanvases(req, res, next) {
  try {
    const canvases = await Canvas.find({ ownerId: req.account.id })
      .select('name elements createdAt updatedAt')
      .sort({ updatedAt: -1 });

    return res.status(200).json(canvases);
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/canvases/:id
 * Retrieves a single canvas owned by the authenticated user.
 */
export async function getCanvasById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid canvas ID format' });
    }

    const canvas = await Canvas.findOne({ _id: id, ownerId: req.account.id });
    if (!canvas) {
      return res.status(404).json({ message: 'Canvas not found' });
    }

    return res.status(200).json(canvas);
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/canvases/:id
 * Updates canvas name and/or elements for a canvas owned by the authenticated user.
 */
export async function updateCanvas(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid canvas ID format' });
    }

    const { error, data } = validateCanvasPayload(req.body, { isUpdate: true });
    if (error) {
      return res.status(400).json({ message: error });
    }

    const updated = await Canvas.findOneAndUpdate(
      { _id: id, ownerId: req.account.id },
      { $set: data },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Canvas not found' });
    }

    return res.status(200).json(updated);
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/canvases/:id
 * Deletes a saved canvas owned by the authenticated user.
 */
export async function deleteCanvas(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid canvas ID format' });
    }

    const deleted = await Canvas.findOneAndDelete({ _id: id, ownerId: req.account.id });
    if (!deleted) {
      return res.status(404).json({ message: 'Canvas not found' });
    }

    return res.status(200).json({
      message: 'Canvas deleted successfully',
      id: deleted._id,
    });
  } catch (err) {
    return next(err);
  }
}
