import { Router } from 'express';
import { PrismaClient, UserRole } from '@prisma/client';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();
const prisma = new PrismaClient();

/**
 * GET /api/appointments
 * Get appointments (filtered by role)
 */
router.get('/', authenticate, async (req, res) => {
  try {
    const user = req.user!;
    const { status, date, staffId, clientId } = req.query;

    let where: any = { deletedAt: null };

    // Role-based filtering
    if (user.role === UserRole.CLIENT) {
      const clientProfile = await prisma.clientProfile.findUnique({
        where: { userId: user.userId },
      });
      if (!clientProfile) {
        return res.status(404).json({ error: 'Client profile not found' });
      }
      where.clientId = clientProfile.id;
    } else if (user.role === UserRole.STAFF) {
      const staffProfile = await prisma.staffProfile.findUnique({
        where: { userId: user.userId },
      });
      if (staffProfile) {
        where.staffId = staffProfile.id;
      }
    }

    // Additional filters
    if (status) where.status = status;
    if (date) where.scheduledDate = new Date(date as string);
    if (staffId && user.role === UserRole.ADMIN) where.staffId = staffId;
    if (clientId && user.role !== UserRole.CLIENT) where.clientId = clientId;

    const appointments = await prisma.appointment.findMany({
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
        package: true,
      },
      orderBy: [
        { scheduledDate: 'desc' },
        { scheduledTime: 'asc' },
      ],
    });

    res.json(appointments);
  } catch (error) {
    console.error('Get appointments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/appointments/:id
 * Get appointment by ID
 */
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user!;

    const appointment = await prisma.appointment.findFirst({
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
        package: true,
      },
    });

    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    // Authorization check
    if (user.role === UserRole.CLIENT) {
      const clientProfile = await prisma.clientProfile.findUnique({
        where: { userId: user.userId },
      });
      if (clientProfile?.id !== appointment.clientId) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    res.json(appointment);
  } catch (error) {
    console.error('Get appointment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/appointments
 * Create new appointment
 */
router.post('/', authenticate, async (req, res) => {
  try {
    const user = req.user!;
    const { packageId, scheduledDate, scheduledTime, notes } = req.body;

    if (!packageId || !scheduledDate || !scheduledTime) {
      return res.status(400).json({ error: 'Package, date, and time are required' });
    }

    // Get client profile
    let clientId: string;
    if (user.role === UserRole.CLIENT) {
      const clientProfile = await prisma.clientProfile.findUnique({
        where: { userId: user.userId },
      });
      if (!clientProfile) {
        return res.status(404).json({ error: 'Client profile not found' });
      }
      clientId = clientProfile.id;
    } else if (req.body.clientId && user.role !== UserRole.CLIENT) {
      clientId = req.body.clientId;
    } else {
      return res.status(400).json({ error: 'Client ID is required' });
    }

    // Verify package exists
    const pkg = await prisma.screeningPackage.findFirst({
      where: { id: packageId, isActive: true, deletedAt: null },
    });
    if (!pkg) {
      return res.status(404).json({ error: 'Package not found' });
    }

    const appointment = await prisma.appointment.create({
      data: {
        clientId,
        packageId,
        scheduledDate: new Date(scheduledDate),
        scheduledTime,
        notes,
        staffId: req.body.staffId,
      },
      include: {
        client: true,
        package: true,
        staff: true,
      },
    });

    // Create notification
    const clientUser = await prisma.clientProfile.findUnique({
      where: { id: clientId },
      include: { user: true },
    });

    if (clientUser) {
      await prisma.notification.create({
        data: {
          userId: clientUser.userId,
          type: 'APPOINTMENT_REMINDER',
          title: 'Appointment Scheduled',
          message: `Your appointment for ${pkg.name} has been scheduled for ${scheduledDate} at ${scheduledTime}`,
          actionUrl: `/appointments/${appointment.id}`,
        },
      });
    }

    res.status(201).json(appointment);
  } catch (error) {
    console.error('Create appointment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/appointments/:id
 * Update appointment
 */
router.put('/:id', authenticate, authorize(UserRole.STAFF, UserRole.ADMIN), async (req, res) => {
  try {
    const { id } = req.params;
    const { staffId, scheduledDate, scheduledTime, status, notes } = req.body;

    const appointment = await prisma.appointment.update({
      where: { id },
      data: {
        ...(staffId !== undefined && { staffId }),
        ...(scheduledDate && { scheduledDate: new Date(scheduledDate) }),
        ...(scheduledTime && { scheduledTime }),
        ...(status && { status }),
        ...(notes !== undefined && { notes }),
      },
      include: {
        client: true,
        package: true,
        staff: true,
      },
    });

    res.json(appointment);
  } catch (error) {
    console.error('Update appointment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/appointments/:id
 * Cancel appointment (soft delete)
 */
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user!;

    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: { client: true },
    });

    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    // Authorization check for clients
    if (user.role === UserRole.CLIENT) {
      const clientProfile = await prisma.clientProfile.findUnique({
        where: { userId: user.userId },
      });
      if (clientProfile?.id !== appointment.clientId) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    await prisma.appointment.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        deletedAt: new Date(),
      },
    });

    res.json({ message: 'Appointment cancelled successfully' });
  } catch (error) {
    console.error('Delete appointment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
