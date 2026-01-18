import { Router } from 'express';
import { PrismaClient, UserRole } from '@prisma/client';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();
const prisma = new PrismaClient();

/**
 * GET /api/packages
 * Get all active screening packages
 */
router.get('/', async (req, res) => {
  try {
    const { tier } = req.query;
    
    const packages = await prisma.screeningPackage.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        ...(tier && { tier: tier as any }),
      },
      orderBy: [
        { tier: 'asc' },
        { price: 'asc' },
      ],
    });

    res.json(packages);
  } catch (error) {
    console.error('Get packages error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/packages/:id
 * Get package by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const pkg = await prisma.screeningPackage.findFirst({
      where: {
        id,
        isActive: true,
        deletedAt: null,
      },
    });

    if (!pkg) {
      return res.status(404).json({ error: 'Package not found' });
    }

    res.json(pkg);
  } catch (error) {
    console.error('Get package error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/packages
 * Create new package (Admin only)
 */
router.post('/', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  try {
    const { name, tier, description, price, duration, testsIncluded } = req.body;

    if (!name || !tier || !description || !price || !duration || !testsIncluded) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const pkg = await prisma.screeningPackage.create({
      data: {
        name,
        tier,
        description,
        price,
        duration,
        testsIncluded,
      },
    });

    res.status(201).json(pkg);
  } catch (error) {
    console.error('Create package error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/packages/:id
 * Update package (Admin only)
 */
router.put('/:id', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, tier, description, price, duration, testsIncluded, isActive } = req.body;

    const pkg = await prisma.screeningPackage.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(tier && { tier }),
        ...(description && { description }),
        ...(price !== undefined && { price }),
        ...(duration && { duration }),
        ...(testsIncluded && { testsIncluded }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    res.json(pkg);
  } catch (error) {
    console.error('Update package error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/packages/:id
 * Soft delete package (Admin only)
 */
router.delete('/:id', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.screeningPackage.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false,
      },
    });

    res.json({ message: 'Package deleted successfully' });
  } catch (error) {
    console.error('Delete package error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
