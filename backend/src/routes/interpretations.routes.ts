import { Router } from 'express';
import { PrismaClient, UserRole } from '@prisma/client';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { generateAIInterpretation } from '../services/ai.service.js';

const router = Router();
const prisma = new PrismaClient();

/**
 * GET /api/interpretations
 * Get interpretations (filtered by role)
 */
router.get('/', authenticate, authorize(UserRole.STAFF, UserRole.ADMIN), async (req, res) => {
  try {
    const { clientId, status, priority } = req.query;

    let where: any = { deletedAt: null };
    if (clientId) where.testResult = { clientId };
    if (status) where.status = status;
    if (priority) where.priority = priority;

    const interpretations = await prisma.interpretation.findMany({
      where,
      include: {
        testResult: {
          include: {
            client: {
              include: {
                user: {
                  select: { email: true },
                },
              },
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
      },
      orderBy: [
        { priority: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    res.json(interpretations);
  } catch (error) {
    console.error('Get interpretations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/interpretations/:id
 * Get interpretation by ID
 */
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user!;

    const interpretation = await prisma.interpretation.findFirst({
      where: { id, deletedAt: null },
      include: {
        testResult: {
          include: {
            client: {
              include: {
                user: {
                  select: { email: true },
                },
              },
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
      },
    });

    if (!interpretation) {
      return res.status(404).json({ error: 'Interpretation not found' });
    }

    // Authorization check
    if (user.role === UserRole.CLIENT) {
      const clientProfile = await prisma.clientProfile.findUnique({
        where: { userId: user.userId },
      });
      if (clientProfile?.id !== interpretation.testResult.clientId) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    res.json(interpretation);
  } catch (error) {
    console.error('Get interpretation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/interpretations
 * Create new interpretation (Staff/Admin only)
 */
router.post('/', authenticate, authorize(UserRole.STAFF, UserRole.ADMIN), async (req, res) => {
  try {
    const user = req.user!;
    const {
      testResultId,
      abnormalityAnalysis,
      riskAssessment,
      lifestyleRecommendations,
      dietRecommendations,
      exerciseRecommendations,
      followUpInstructions,
      referrals,
      medications,
      nextScreeningDate,
      patientExplanation,
      priority,
      status,
    } = req.body;

    if (!testResultId) {
      return res.status(400).json({ error: 'Test result ID is required' });
    }

    // Verify test result exists
    const testResult = await prisma.testResult.findUnique({
      where: { id: testResultId },
    });
    if (!testResult) {
      return res.status(404).json({ error: 'Test result not found' });
    }

    // Check if interpretation already exists
    const existing = await prisma.interpretation.findUnique({
      where: { testResultId },
    });
    if (existing) {
      return res.status(409).json({ error: 'Interpretation already exists for this test result' });
    }

    // Get staff profile
    const staffProfile = await prisma.staffProfile.findUnique({
      where: { userId: user.userId },
    });
    if (!staffProfile && user.role !== UserRole.ADMIN) {
      return res.status(404).json({ error: 'Staff profile not found' });
    }

    const interpretation = await prisma.interpretation.create({
      data: {
        testResultId,
        staffId: staffProfile?.id || user.userId,
        abnormalityAnalysis,
        riskAssessment,
        lifestyleRecommendations,
        dietRecommendations,
        exerciseRecommendations,
        followUpInstructions,
        referrals,
        medications,
        nextScreeningDate: nextScreeningDate ? new Date(nextScreeningDate) : null,
        patientExplanation,
        priority: priority || 'ROUTINE',
        status: status || 'DRAFT',
        aiAssisted: false,
        ...(status === 'FINALIZED' && { finalizedAt: new Date() }),
      },
      include: {
        testResult: {
          include: {
            client: true,
          },
        },
        staff: true,
      },
    });

    // Create notification if finalized
    if (status === 'FINALIZED') {
      await prisma.notification.create({
        data: {
          userId: interpretation.testResult.client.userId,
          type: 'INTERPRETATION_COMPLETE',
          title: 'Interpretation Complete',
          message: 'Your test results have been reviewed and interpreted by our medical staff',
          actionUrl: `/results/${testResultId}`,
        },
      });
    }

    res.status(201).json(interpretation);
  } catch (error) {
    console.error('Create interpretation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/interpretations/:id/ai-assist
 * Generate AI-assisted interpretation suggestions
 */
router.post('/:id/ai-assist', authenticate, authorize(UserRole.STAFF, UserRole.ADMIN), async (req, res) => {
  try {
    const { id } = req.params;

    const interpretation = await prisma.interpretation.findUnique({
      where: { id },
      include: {
        testResult: {
          include: {
            client: {
              include: {
                user: true,
              },
            },
          },
        },
      },
    });

    if (!interpretation) {
      return res.status(404).json({ error: 'Interpretation not found' });
    }

    // Get questionnaire data
    const questionnaire = await prisma.questionnaire.findFirst({
      where: {
        clientId: interpretation.testResult.clientId,
        status: 'COMPLETED',
      },
      orderBy: { completedAt: 'desc' },
    });

    // Generate AI suggestions
    try {
      const aiSuggestions = await generateAIInterpretation({
        testResult: interpretation.testResult,
        clientProfile: interpretation.testResult.client,
        questionnaire,
      });

      res.json({
        suggestions: aiSuggestions,
        disclaimer: 'AI-generated suggestions must be reviewed and approved by qualified medical personnel before being shared with patients.',
      });
    } catch (aiError) {
      console.error('AI generation error:', aiError);
      res.status(500).json({ error: 'Failed to generate AI suggestions. Please check AI service configuration.' });
    }
  } catch (error) {
    console.error('AI assist error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/interpretations/:id
 * Update interpretation (Staff/Admin only)
 */
router.put('/:id', authenticate, authorize(UserRole.STAFF, UserRole.ADMIN), async (req, res) => {
  try {
    const { id } = req.params;
    const {
      abnormalityAnalysis,
      riskAssessment,
      lifestyleRecommendations,
      dietRecommendations,
      exerciseRecommendations,
      followUpInstructions,
      referrals,
      medications,
      nextScreeningDate,
      patientExplanation,
      priority,
      status,
      aiAssisted,
      aiPromptUsed,
    } = req.body;

    // Get existing interpretation
    const existing = await prisma.interpretation.findUnique({
      where: { id },
      include: {
        testResult: {
          include: {
            client: true,
          },
        },
      },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Interpretation not found' });
    }

    const interpretation = await prisma.interpretation.update({
      where: { id },
      data: {
        ...(abnormalityAnalysis !== undefined && { abnormalityAnalysis }),
        ...(riskAssessment !== undefined && { riskAssessment }),
        ...(lifestyleRecommendations !== undefined && { lifestyleRecommendations }),
        ...(dietRecommendations !== undefined && { dietRecommendations }),
        ...(exerciseRecommendations !== undefined && { exerciseRecommendations }),
        ...(followUpInstructions !== undefined && { followUpInstructions }),
        ...(referrals !== undefined && { referrals }),
        ...(medications !== undefined && { medications }),
        ...(nextScreeningDate !== undefined && { 
          nextScreeningDate: nextScreeningDate ? new Date(nextScreeningDate) : null 
        }),
        ...(patientExplanation !== undefined && { patientExplanation }),
        ...(priority && { priority }),
        ...(status && { status }),
        ...(aiAssisted !== undefined && { aiAssisted }),
        ...(aiPromptUsed !== undefined && { aiPromptUsed }),
        ...(status === 'FINALIZED' && !existing.finalizedAt && { finalizedAt: new Date() }),
      },
      include: {
        testResult: {
          include: {
            client: true,
          },
        },
        staff: true,
      },
    });

    // Create notification if newly finalized
    if (status === 'FINALIZED' && !existing.finalizedAt) {
      await prisma.notification.create({
        data: {
          userId: interpretation.testResult.client.userId,
          type: 'INTERPRETATION_COMPLETE',
          title: 'Interpretation Complete',
          message: 'Your test results have been reviewed and interpreted by our medical staff',
          actionUrl: `/results/${interpretation.testResultId}`,
        },
      });
    }

    res.json(interpretation);
  } catch (error) {
    console.error('Update interpretation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/interpretations/:id
 * Delete interpretation (Admin only - soft delete)
 */
router.delete('/:id', authenticate, authorize(UserRole.ADMIN), async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.interpretation.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    res.json({ message: 'Interpretation deleted successfully' });
  } catch (error) {
    console.error('Delete interpretation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
