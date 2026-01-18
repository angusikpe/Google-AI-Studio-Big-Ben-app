import OpenAI from 'openai';

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4';
const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';

let openaiClient: OpenAI | null = null;

// Initialize OpenAI client if API key is available
if (OPENAI_API_KEY) {
  openaiClient = new OpenAI({
    apiKey: OPENAI_API_KEY,
    baseURL: OPENAI_BASE_URL,
  });
}

interface AIInterpretationInput {
  testResult: any;
  clientProfile: any;
  questionnaire?: any;
}

interface AIInterpretationOutput {
  abnormalityAnalysis: string;
  riskAssessment: string;
  lifestyleRecommendations: string;
  dietRecommendations: string;
  exerciseRecommendations: string;
  followUpInstructions: string;
  patientExplanation: string;
  priority: 'ROUTINE' | 'MODERATE' | 'URGENT' | 'CRITICAL';
}

/**
 * Generate AI-assisted interpretation of test results
 */
export async function generateAIInterpretation(
  input: AIInterpretationInput
): Promise<AIInterpretationOutput> {
  if (!openaiClient) {
    throw new Error('OpenAI API is not configured. Please set OPENAI_API_KEY in environment variables.');
  }

  const { testResult, clientProfile, questionnaire } = input;

  // Build context for AI
  const context = buildContextPrompt(testResult, clientProfile, questionnaire);

  try {
    const response = await openaiClient.chat.completions.create({
      model: OPENAI_MODEL,
      messages: [
        {
          role: 'system',
          content: `You are a medical AI assistant helping healthcare professionals interpret health screening results. 
Your role is to:
1. Analyze test results for abnormalities
2. Assess health risks based on test results and patient history
3. Provide personalized lifestyle, diet, and exercise recommendations
4. Suggest appropriate follow-up actions
5. Explain findings in patient-friendly language

IMPORTANT: 
- Always emphasize that your analysis must be reviewed by qualified medical professionals
- Use evidence-based recommendations
- Consider patient's demographics, medical history, and lifestyle
- Flag urgent issues that require immediate medical attention
- Be specific and actionable in recommendations

Return your response as a JSON object with these keys:
- abnormalityAnalysis: Detailed analysis of any abnormal findings
- riskAssessment: Assessment of health risks based on results
- lifestyleRecommendations: Specific lifestyle changes recommended
- dietRecommendations: Specific dietary recommendations
- exerciseRecommendations: Specific exercise recommendations
- followUpInstructions: Next steps and follow-up timeline
- patientExplanation: Plain-language explanation for the patient
- priority: One of ROUTINE, MODERATE, URGENT, or CRITICAL`,
        },
        {
          role: 'user',
          content: context,
        },
      ],
      temperature: 0.7,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from AI service');
    }

    const aiResponse = JSON.parse(content);

    return {
      abnormalityAnalysis: aiResponse.abnormalityAnalysis || '',
      riskAssessment: aiResponse.riskAssessment || '',
      lifestyleRecommendations: aiResponse.lifestyleRecommendations || '',
      dietRecommendations: aiResponse.dietRecommendations || '',
      exerciseRecommendations: aiResponse.exerciseRecommendations || '',
      followUpInstructions: aiResponse.followUpInstructions || '',
      patientExplanation: aiResponse.patientExplanation || '',
      priority: aiResponse.priority || 'ROUTINE',
    };
  } catch (error) {
    console.error('AI interpretation error:', error);
    throw new Error('Failed to generate AI interpretation');
  }
}

/**
 * Build context prompt for AI from patient data
 */
function buildContextPrompt(
  testResult: any,
  clientProfile: any,
  questionnaire?: any
): string {
  const age = calculateAge(new Date(clientProfile.dateOfBirth));
  
  let prompt = `Patient Demographics:
- Age: ${age} years
- Gender: ${clientProfile.gender}
- Medical History: ${JSON.stringify(clientProfile.medicalHistory || {}, null, 2)}

`;

  if (questionnaire) {
    prompt += `Health Questionnaire:
- Medical History: ${JSON.stringify(questionnaire.medicalHistory || {}, null, 2)}
- Lifestyle: ${JSON.stringify(questionnaire.lifestyleAssessment || {}, null, 2)}
- Current Symptoms: ${JSON.stringify(questionnaire.symptoms || {}, null, 2)}
- Family History: ${JSON.stringify(questionnaire.familyHistory || {}, null, 2)}

`;
  }

  prompt += `Test Results:
`;

  if (testResult.vitalSigns && Object.keys(testResult.vitalSigns).length > 0) {
    prompt += `- Vital Signs: ${JSON.stringify(testResult.vitalSigns, null, 2)}\n`;
  }

  if (testResult.bloodWork && Object.keys(testResult.bloodWork).length > 0) {
    prompt += `- Blood Work: ${JSON.stringify(testResult.bloodWork, null, 2)}\n`;
  }

  if (testResult.urinalysis && Object.keys(testResult.urinalysis).length > 0) {
    prompt += `- Urinalysis: ${JSON.stringify(testResult.urinalysis, null, 2)}\n`;
  }

  if (testResult.imaging && Object.keys(testResult.imaging).length > 0) {
    prompt += `- Imaging: ${JSON.stringify(testResult.imaging, null, 2)}\n`;
  }

  if (testResult.packageTests && Object.keys(testResult.packageTests).length > 0) {
    prompt += `- Package-Specific Tests: ${JSON.stringify(testResult.packageTests, null, 2)}\n`;
  }

  prompt += `\nPlease analyze these results and provide comprehensive interpretation and recommendations.`;

  return prompt;
}

/**
 * Calculate age from date of birth
 */
function calculateAge(dateOfBirth: Date): number {
  const today = new Date();
  let age = today.getFullYear() - dateOfBirth.getFullYear();
  const monthDiff = today.getMonth() - dateOfBirth.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dateOfBirth.getDate())) {
    age--;
  }
  
  return age;
}

/**
 * Check if AI service is available
 */
export function isAIServiceAvailable(): boolean {
  return openaiClient !== null;
}
