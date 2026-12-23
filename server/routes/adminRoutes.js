// File: server/routes/adminRoutes.js

import express from 'express';
import { PrismaClient, UserRole } from '@prisma/client';
import { protect, admin, masterAdmin } from '../middleware/authMiddleware.js'; // Using new role-specific middleware

const prisma = new PrismaClient();
const router = express.Router();

// Apply protect middleware to all admin routes
router.use(protect);

/**
 * @desc    Get all users for management purposes (for Institution Management page)
 * @route   GET /api/admin/users
 * @access  Private/MASTER_ADMIN
 */
router.get('/users', masterAdmin, async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        // REMOVED 'name' FIELD as it does not exist on the User model
        role: true,
        isPending: true,
        institution: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        email: 'asc',
      },
    });

    // Frontend will create a display name from the email if 'name' is missing
    res.status(200).json(users);
  } catch (error) {
    console.error('Error fetching all users:', error);
    next(error);
  }
});

/**
 * @desc    Assign a user as an Admin to a specific institution
 * @route   PUT /api/admin/users/:userId/assign-admin
 * @access  Private/MASTER_ADMIN
 */
router.put('/users/:userId/assign-admin', masterAdmin, async (req, res, next) => {
  const { userId } = req.params;
  const { institutionId } = req.body;

  if (!institutionId) {
    return res.status(400).json({ message: 'Institution ID is required' });
  }

  try {
    const userIdInt = parseInt(userId, 10);
    const institutionIdInt = parseInt(institutionId, 10);

    if (isNaN(userIdInt) || isNaN(institutionIdInt)) {
        return res.status(400).json({ message: 'Invalid User or Institution ID format' });
    }

    const user = await prisma.user.findUnique({ where: { id: userIdInt } });
    const institution = await prisma.institution.findUnique({ where: { id: institutionIdInt } });

    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!institution) return res.status(404).json({ message: 'Institution not found' });

    const updatedUser = await prisma.user.update({
      where: { id: userIdInt },
      data: {
        role: UserRole.Admin,
        isPending: false,
        institutionId: institutionIdInt,
      },
    });

    res.status(200).json({
      message: 'User successfully assigned as Admin',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        role: updatedUser.role,
        institutionId: updatedUser.institutionId,
      },
    });
  } catch (error) {
    console.error('Error assigning admin:', error);
    next(error);
  }
});

// --- Routes from your original AdminPage ---
// These are now also protected by masterAdmin for full control

/**
 * @desc    Approve or change a user's role
 * @route   PUT /api/admin/users/:userId/role
 * @access  Private/MASTER_ADMIN
 */
router.put('/users/:userId/role', masterAdmin, async (req, res, next) => {
  const { userId } = req.params;
  const { role } = req.body;
  const targetUserId = parseInt(userId);

  if (isNaN(targetUserId)) return res.status(400).json({ message: 'Invalid user ID.' });
  if (!role || !Object.values(UserRole).includes(role)) return res.status(400).json({ message: `Invalid role. Must be one of: ${Object.values(UserRole).join(', ')}` });
  if (targetUserId === req.user.id) return res.status(400).json({ message: 'Cannot change your own role here.' });

  try {
    const userToUpdate = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!userToUpdate) return res.status(404).json({ message: 'User not found.' });

    // Auto-approve if making Admin or Faculty
    const newPendingStatus = (role === 'Admin' || role === 'Faculty' || role === 'MASTER_ADMIN') ? false : userToUpdate.isPending;

    const updatedUser = await prisma.user.update({
      where: { id: targetUserId },
      data: { role: role, isPending: newPendingStatus },
      select: { id: true, email: true, role: true, isPending: true },
    });
    res.status(200).json({ message: 'User role updated successfully.', user: updatedUser });
  } catch (error) {
    console.error("Admin Update User Role Error:", error);
    next(error);
  }
});

/**
 * @desc    Delete a user
 * @route   DELETE /api/admin/users/:userId
 * @access  Private/MASTER_ADMIN
 */
router.delete('/users/:userId', masterAdmin, async (req, res, next) => {
    const { userId } = req.params;
    const targetUserId = parseInt(userId);

    if (isNaN(targetUserId)) return res.status(400).json({ message: 'Invalid user ID format.' });
    if (targetUserId === req.user.id) return res.status(400).json({ message: 'You cannot delete your own account.' });

    try {
        await prisma.user.delete({ where: { id: targetUserId } });
        res.status(200).json({ message: `User ID ${targetUserId} deleted successfully.` });
    } catch (error) {
        if (error.code === 'P2025') return res.status(404).json({ message: 'User not found.' });
        next(error);
    }
});

export default router;
