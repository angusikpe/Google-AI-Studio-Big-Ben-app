import { Router } from 'express';
import { PrismaClient, UserRole } from '@prisma/client';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { hashPassword } from '../utils/auth.js';

const router = Router();
const prisma = new PrismaClient();

/**
 * GET /api/admin/users
 * Get all users (Admin only)
 */
router.get('/users', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  try {
    const { role, isActive } = req.query;

    const where: any = {};
    if (role) where.role = role;
    if (isActive !== undefined) where.isActive = isActive === 'true';

    const users = await prisma.user.findMany({
      where,
      include: {
        clientProfile: true,
        staffProfile: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Remove sensitive data
    const sanitizedUsers = users.map(user => ({
      ...user,
      passwordHash: undefined,
      refreshToken: undefined,
    }));

    res.json(sanitizedUsers);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/admin/users/:id
 * Update user (Admin only)
 */
router.put('/users/:id', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  try {
    const { id } = req.params;
    const { email, role, isActive, password } = req.body;

    const data: any = {};
    if (email) data.email = email.toLowerCase();
    if (role) data.role = role;
    if (isActive !== undefined) data.isActive = isActive;
    if (password) data.passwordHash = await hashPassword(password);

    const user = await prisma.user.update({
      where: { id },
      data,
      include: {
        clientProfile: true,
        staffProfile: true,
      },
    });

    res.json({
      ...user,
      passwordHash: undefined,
      refreshToken: undefined,
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/admin/users/:id
 * Soft delete user (Admin only)
 */
router.delete('/users/:id', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.user.update({
      where: { id },
      data: {
        isActive: false,
        deletedAt: new Date(),
      },
    });

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/admin/analytics
 * Get system analytics (Admin only)
 */
router.get('/analytics', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const dateFilter = {
      ...(startDate && { gte: new Date(startDate as string) }),
      ...(endDate && { lte: new Date(endDate as string) }),
    };

    // User statistics
    const totalUsers = await prisma.user.count({ where: { isActive: true } });
    const clientsCount = await prisma.user.count({ 
      where: { role: UserRole.CLIENT, isActive: true } 
    });
    const staffCount = await prisma.user.count({ 
      where: { role: UserRole.STAFF, isActive: true } 
    });

    // Appointment statistics
    const totalAppointments = await prisma.appointment.count({
      where: { 
        deletedAt: null,
        ...(Object.keys(dateFilter).length > 0 && { scheduledDate: dateFilter }),
      },
    });
    const appointmentsByStatus = await prisma.appointment.groupBy({
      by: ['status'],
      _count: true,
      where: { 
        deletedAt: null,
        ...(Object.keys(dateFilter).length > 0 && { scheduledDate: dateFilter }),
      },
    });

    // Results statistics
    const totalResults = await prisma.testResult.count({
      where: {
        deletedAt: null,
        ...(Object.keys(dateFilter).length > 0 && { testDate: dateFilter }),
      },
    });
    const abnormalResults = await prisma.testResult.count({
      where: {
        deletedAt: null,
        isAbnormal: true,
        ...(Object.keys(dateFilter).length > 0 && { testDate: dateFilter }),
      },
    });

    // Questionnaire statistics
    const completedQuestionnaires = await prisma.questionnaire.count({
      where: {
        status: 'COMPLETED',
        deletedAt: null,
        ...(Object.keys(dateFilter).length > 0 && { completedAt: dateFilter }),
      },
    });

    // Package statistics
    const packageUsage = await prisma.appointment.groupBy({
      by: ['packageId'],
      _count: true,
      where: {
        deletedAt: null,
        ...(Object.keys(dateFilter).length > 0 && { scheduledDate: dateFilter }),
      },
    });

    // Get package details for the usage stats
    const packages = await prisma.screeningPackage.findMany();
    const packageUsageWithNames = packageUsage.map(pu => {
      const pkg = packages.find(p => p.id === pu.packageId);
      return {
        packageId: pu.packageId,
        packageName: pkg?.name || 'Unknown',
        count: pu._count,
      };
    });

    res.json({
      users: {
        total: totalUsers,
        clients: clientsCount,
        staff: staffCount,
      },
      appointments: {
        total: totalAppointments,
        byStatus: appointmentsByStatus,
      },
      results: {
        total: totalResults,
        abnormal: abnormalResults,
        normal: totalResults - abnormalResults,
      },
      questionnaires: {
        completed: completedQuestionnaires,
      },
      packageUsage: packageUsageWithNames,
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/admin/settings
 * Get system settings (Admin only)
 */
router.get('/settings', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  try {
    const { category } = req.query;

    const where: any = {};
    if (category) where.category = category;

    const settings = await prisma.systemSettings.findMany({
      where,
      orderBy: { category: 'asc' },
    });

    res.json(settings);
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/admin/settings/:key
 * Update system setting (Admin only)
 */
router.put('/settings/:key', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  try {
    const { key } = req.params;
    const { value, category } = req.body;

    if (!value) {
      return res.status(400).json({ error: 'Value is required' });
    }

    const setting = await prisma.systemSettings.upsert({
      where: { key },
      update: { value, ...(category && { category }) },
      create: { key, value, category: category || 'general' },
    });

    res.json(setting);
  } catch (error) {
    console.error('Update setting error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/admin/clients
 * Get all clients with details (Admin only)
 */
router.get('/clients', authenticate, authorize(UserRole.ADMIN, UserRole.STAFF), async (req, res) => {
  try {
    const { search } = req.query;

    const where: any = { deletedAt: null };

    if (search) {
      where.OR = [
        { firstName: { contains: search as string, mode: 'insensitive' } },
        { lastName: { contains: search as string, mode: 'insensitive' } },
        { phone: { contains: search as string } },
        { user: { email: { contains: search as string, mode: 'insensitive' } } },
      ];
    }

    const clients = await prisma.clientProfile.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            isActive: true,
            lastLogin: true,
          },
        },
        appointments: {
          where: { deletedAt: null },
          orderBy: { scheduledDate: 'desc' },
          take: 5,
        },
        questionnaires: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        testResults: {
          where: { deletedAt: null },
          orderBy: { testDate: 'desc' },
          take: 5,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(clients);
  } catch (error) {
    console.error('Get clients error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
