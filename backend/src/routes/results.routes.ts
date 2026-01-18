import { Router } from 'express';
import { PrismaClient, UserRole } from '@prisma/client';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();
const prisma = new PrismaClient();

/**
 * GET /api/results
 * Get test results (filtered by role)
 */
router.get('/', authenticate, async (req, res) => {
  try {
    const user = req.user!;
    const { clientId } = req.query;

    let where: any = { deletedAt: null };

    if (user.role === UserRole.CLIENT) {
      const clientProfile = await prisma.clientProfile.findUnique({
        where: { userId: user.userId },
      });
      if (!clientProfile) {
        return res.status(404).json({ error: 'Client profile not found' });
      }
      where.clientId = clientProfile.id;
    } else if (clientId) {
      where.clientId = clientId;
    }

    const results = await prisma.testResult.findMany({
      where,
      include: {
        client: {
          include: {
            user: {
              select: { email: true },
            },
          },
        },
        staff: {
          include: {
            user: {
              select: { email: true },
            },
          },
        },
        interpretation: true,
      },
      orderBy: { testDate: 'desc' },
    });

    res.json(results);
  } catch (error) {
    console.error('Get results error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/results/:id
 * Get test result by ID
 */
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user!;

    const result = await prisma.testResult.findFirst({
      where: { id, deletedAt: null },
      include: {
        client: {
          include: {
            user: {
              select: { email: true },
            },
          },
        },
        staff: {
          include: {
            user: {
              select: { email: true },
            },
          },
        },
        interpretation: true,
      },
    });

    if (!result) {
      return res.status(404).json({ error: 'Test result not found' });
    }

    // Authorization check
    if (user.role === UserRole.CLIENT) {
      const clientProfile = await prisma.clientProfile.findUnique({
        where: { userId: user.userId },
      });
      if (clientProfile?.id !== result.clientId) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    res.json(result);
  } catch (error) {
    console.error('Get result error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/results
 * Create new test result (Staff/Admin only)
 */
router.post('/', authenticate, authorize(UserRole.STAFF, UserRole.ADMIN), async (req, res) => {
  try {
    const user = req.user!;
    const { clientId, vitalSigns, bloodWork, urinalysis, imaging, packageTests, attachments } = req.body;

    if (!clientId) {
      return res.status(400).json({ error: 'Client ID is required' });
    }

    // Get staff profile
    const staffProfile = await prisma.staffProfile.findUnique({
      where: { userId: user.userId },
    });

    if (!staffProfile && user.role !== UserRole.ADMIN) {
      return res.status(404).json({ error: 'Staff profile not found' });
    }

    // Check for abnormal values
    let isAbnormal = false;
    if (vitalSigns || bloodWork || urinalysis || imaging || packageTests) {
      // Simple check - in real app, would have more sophisticated logic
      isAbnormal = 
        (vitalSigns && JSON.stringify(vitalSigns).includes('abnormal')) ||
        (bloodWork && JSON.stringify(bloodWork).includes('abnormal')) ||
        (urinalysis && JSON.stringify(urinalysis).includes('abnormal')) ||
        (imaging && JSON.stringify(imaging).includes('abnormal')) ||
        (packageTests && JSON.stringify(packageTests).includes('abnormal'));
    }

    const result = await prisma.testResult.create({
      data: {
        clientId,
        staffId: staffProfile?.id || user.userId, // Fallback to user ID for admins
        vitalSigns: vitalSigns || {},
        bloodWork: bloodWork || {},
        urinalysis: urinalysis || {},
        imaging: imaging || {},
        packageTests: packageTests || {},
        attachments: attachments || [],
        isAbnormal,
      },
      include: {
        client: true,
        staff: true,
      },
    });

    // Create notification for client
    const clientUser = await prisma.clientProfile.findUnique({
      where: { id: clientId },
      include: { user: true },
    });

    if (clientUser) {
      await prisma.notification.create({
        data: {
          userId: clientUser.userId,
          type: 'RESULTS_READY',
          title: 'Test Results Available',
          message: 'Your test results are now available for review',
          actionUrl: `/results/${result.id}`,
        },
      });
    }

    res.status(201).json(result);
  } catch (error) {
    console.error('Create result error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/results/:id
 * Update test result (Staff/Admin only)
 */
router.put('/:id', authenticate, authorize(UserRole.STAFF, UserRole.ADMIN), async (req, res) => {
  try {
    const { id } = req.params;
    const { vitalSigns, bloodWork, urinalysis, imaging, packageTests, attachments, isAbnormal } = req.body;

    const result = await prisma.testResult.update({
      where: { id },
      data: {
        ...(vitalSigns && { vitalSigns }),
        ...(bloodWork && { bloodWork }),
        ...(urinalysis && { urinalysis }),
        ...(imaging && { imaging }),
        ...(packageTests && { packageTests }),
        ...(attachments && { attachments }),
        ...(isAbnormal !== undefined && { isAbnormal }),
      },
      include: {
        client: true,
        staff: true,
        interpretation: true,
      },
    });

    res.json(result);
  } catch (error) {
    console.error('Update result error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/results/:id
 * Delete test result (Admin only - soft delete)
 */
router.delete('/:id', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.testResult.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    res.json({ message: 'Test result deleted successfully' });
  } catch (error) {
    console.error('Delete result error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
