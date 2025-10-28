
import { GoogleGenAI } from "@google/genai";
import type { EquipmentType, Language, KnowledgeFile } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const fileToGenerativePart = async (file: File) => {
  const base64EncodedData = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: {
      data: base64EncodedData,
      mimeType: file.type,
    },
  };
};

interface DiagnoseParams {
  faultCode: string;
  equipmentType: EquipmentType;
  equipmentModel: string;
  files: File[];
  additionalText: string;
  language: Language;
  knowledgeFiles: KnowledgeFile[];
}

export const generateSolution = async ({
  faultCode,
  equipmentType,
  equipmentModel,
  files,
  additionalText,
  language,
  knowledgeFiles,
}: DiagnoseParams): Promise<string> => {
    
  const langInstruction = language === 'ar' 
    ? 'الرجاء الرد باللغة العربية.' 
    : 'Please respond in English.';

  const systemInstruction = `You are SmartLift AI, an expert AI technician specializing in elevator and escalator repair. Your purpose is to diagnose faults and provide clear, step-by-step solutions. Use the provided information (fault code, equipment type and model, user observations, and any attached files like manuals or photos) to generate a detailed diagnostic report and repair guide. The attached files should be considered as primary training and reference material for the specified equipment model. Structure your response clearly with headings for Diagnosis, Potential Causes, and Recommended Actions. ${langInstruction}`;
  
  const textPart = {
    text: `
      Fault Diagnosis Request:
      - Language for Response: ${language}
      - Equipment Type: ${equipmentType || 'Not specified'}
      - Equipment Model: ${equipmentModel || 'Not specified'}
      - Fault Code: ${faultCode || 'Not specified'}
      - User Observations: ${additionalText || 'None'}
    `
  };
  
  const fileParts = await Promise.all(files.map(fileToGenerativePart));

  const knowledgeFileParts = knowledgeFiles.map(kf => ({
    inlineData: {
      data: kf.data,
      mimeType: kf.mimeType,
    },
  }));


  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents: {
        parts: [textPart, ...fileParts, ...knowledgeFileParts]
      },
      config: {
        systemInstruction: systemInstruction
      }
    });

    return response.text;
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("The AI service failed to process the request. Please check your connection and API key.");
  }
};