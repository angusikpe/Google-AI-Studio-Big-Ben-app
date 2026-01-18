import { Router } from 'express';
import { PrismaClient, UserRole } from '@prisma/client';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();
const prisma = new PrismaClient();

/**
 * GET /api/questionnaires
 * Get questionnaires for current user or specific client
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

    const questionnaires = await prisma.questionnaire.findMany({
      where,
      include: {
        client: {
          include: {
            user: {
              select: { email: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(questionnaires);
  } catch (error) {
    console.error('Get questionnaires error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/questionnaires/:id
 * Get questionnaire by ID
 */
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user!;

    const questionnaire = await prisma.questionnaire.findFirst({
      where: { id, deletedAt: null },
      include: {
        client: {
          include: {
            user: {
              select: { email: true },
            },
          },
        },
      },
    });

    if (!questionnaire) {
      return res.status(404).json({ error: 'Questionnaire not found' });
    }

    // Authorization check
    if (user.role === UserRole.CLIENT) {
      const clientProfile = await prisma.clientProfile.findUnique({
        where: { userId: user.userId },
      });
      if (clientProfile?.id !== questionnaire.clientId) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    res.json(questionnaire);
  } catch (error) {
    console.error('Get questionnaire error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/questionnaires
 * Create new questionnaire
 */
router.post('/', authenticate, authorize(UserRole.CLIENT), async (req, res) => {
  try {
    const user = req.user!;
    const { medicalHistory, lifestyleAssessment, symptoms, familyHistory, status } = req.body;

    const clientProfile = await prisma.clientProfile.findUnique({
      where: { userId: user.userId },
    });

    if (!clientProfile) {
      return res.status(404).json({ error: 'Client profile not found' });
    }

    const questionnaire = await prisma.questionnaire.create({
      data: {
        clientId: clientProfile.id,
        medicalHistory: medicalHistory || {},
        lifestyleAssessment: lifestyleAssessment || {},
        symptoms: symptoms || {},
        familyHistory: familyHistory || {},
        status: status || 'DRAFT',
        ...(status === 'COMPLETED' && { completedAt: new Date() }),
      },
      include: {
        client: true,
      },
    });

    res.status(201).json(questionnaire);
  } catch (error) {
    console.error('Create questionnaire error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/questionnaires/:id
 * Update questionnaire (save draft or complete)
 */
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user!;
    const { medicalHistory, lifestyleAssessment, symptoms, familyHistory, status } = req.body;

    // Get existing questionnaire
    const existing = await prisma.questionnaire.findFirst({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Questionnaire not found' });
    }

    // Authorization check
    if (user.role === UserRole.CLIENT) {
      const clientProfile = await prisma.clientProfile.findUnique({
        where: { userId: user.userId },
      });
      if (clientProfile?.id !== existing.clientId) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    const questionnaire = await prisma.questionnaire.update({
      where: { id },
      data: {
        ...(medicalHistory && { medicalHistory }),
        ...(lifestyleAssessment && { lifestyleAssessment }),
        ...(symptoms && { symptoms }),
        ...(familyHistory && { familyHistory }),
        ...(status && { status }),
        ...(status === 'COMPLETED' && !existing.completedAt && { completedAt: new Date() }),
      },
      include: {
        client: true,
      },
    });

    res.json(questionnaire);
  } catch (error) {
    console.error('Update questionnaire error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/questionnaires/:id
 * Delete questionnaire (soft delete)
 */
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user!;

    const questionnaire = await prisma.questionnaire.findUnique({
      where: { id },
    });

    if (!questionnaire) {
      return res.status(404).json({ error: 'Questionnaire not found' });
    }

    // Authorization check
    if (user.role === UserRole.CLIENT) {
      const clientProfile = await prisma.clientProfile.findUnique({
        where: { userId: user.userId },
      });
      if (clientProfile?.id !== questionnaire.clientId) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    await prisma.questionnaire.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    res.json({ message: 'Questionnaire deleted successfully' });
  } catch (error) {
    console.error('Delete questionnaire error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
