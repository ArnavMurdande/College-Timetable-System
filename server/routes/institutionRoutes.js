// File: server/routes/institutionRoutes.js

import express from 'express';
import { PrismaClient } from '@prisma/client';
import { protect, masterAdmin, admin } from '../middleware/authMiddleware.js';

const prisma = new PrismaClient();
const router = express.Router();

router.use(protect);

// @desc    Create a new institution
// @route   POST /api/institutions
// @access  Private/MASTER_ADMIN
router.post('/', masterAdmin, async (req, res, next) => {
  // ... (logic for creating is unchanged)
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ message: 'Please provide a name for the institution' });
  }
  try {
    const institutionExists = await prisma.institution.findUnique({ where: { name: name.trim() } });
    if (institutionExists) {
      return res.status(400).json({ message: 'An institution with this name already exists' });
    }
    const institution = await prisma.institution.create({ data: { name: name.trim() } });
    res.status(201).json(institution);
  } catch (error) {
    next(error);
  }
});

// @desc    Get all institutions
// @route   GET /api/institutions
// @access  Private/MASTER_ADMIN or ADMIN
router.get('/', admin, async (req, res, next) => { // Changed to 'admin' to allow Admins to see the list too
  try {
    const institutions = await prisma.institution.findMany({ orderBy: { name: 'asc' } });
    res.status(200).json(institutions);
  } catch (error) {
    next(error);
  }
});

// NEW: Delete an institution
// @desc    Delete an institution
// @route   DELETE /api/institutions/:id
// @access  Private/MASTER_ADMIN
router.delete('/:id', masterAdmin, async (req, res, next) => {
    const { id } = req.params;
    const institutionId = parseInt(id);

    if (isNaN(institutionId)) {
        return res.status(400).json({ message: "Invalid Institution ID." });
    }

    try {
        // Check for related data before deleting
        const relatedUsers = await prisma.user.count({ where: { institutionId } });
        if (relatedUsers > 0) {
            return res.status(409).json({ message: `Cannot delete institution. It is associated with ${relatedUsers} user(s). Please reassign or delete them first.` });
        }
        // Add more checks for other related data (departments, subjects, etc.) as needed

        await prisma.institution.delete({ where: { id: institutionId } });
        res.status(200).json({ message: "Institution deleted successfully." });
    } catch (error) {
        if (error.code === 'P2025') {
            return res.status(404).json({ message: "Institution not found." });
        }
        next(error);
    }
});

export default router;