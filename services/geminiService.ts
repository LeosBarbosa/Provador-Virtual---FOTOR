/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { GoogleGenAI, GenerateContentResponse, Modality } from "@google/genai";

const fileToPart = async (file: File) => {
    const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
    const { mimeType, data } = dataUrlToParts(dataUrl);
    return { inlineData: { mimeType, data } };
};

const dataUrlToParts = (dataUrl: string) => {
    const arr = dataUrl.split(',');
    if (arr.length < 2) throw new Error("Invalid data URL");
    const mimeMatch = arr[0].match(/:(.*?);/);
    if (!mimeMatch || !mimeMatch[1]) throw new Error("Could not parse MIME type from data URL");
    return { mimeType: mimeMatch[1], data: arr[1] };
}

const dataUrlToPart = (dataUrl: string) => {
    const { mimeType, data } = dataUrlToParts(dataUrl);
    return { inlineData: { mimeType, data } };
}

const handleApiResponse = (response: GenerateContentResponse): string => {
    if (response.promptFeedback?.blockReason) {
        const { blockReason, blockReasonMessage } = response.promptFeedback;
        const errorMessage = `A solicitação foi bloqueada. Motivo: ${blockReason}. ${blockReasonMessage || ''}`;
        throw new Error(errorMessage);
    }

    // Find the first image part in any candidate
    for (const candidate of response.candidates ?? []) {
        const imagePart = candidate.content?.parts?.find(part => part.inlineData);
        if (imagePart?.inlineData) {
            const { mimeType, data } = imagePart.inlineData;
            return `data:${mimeType};base64,${data}`;
        }
    }

    const finishReason = response.candidates?.[0]?.finishReason;
    if (finishReason && finishReason !== 'STOP') {
        const errorMessage = `A geração da imagem parou inesperadamente. Motivo: ${finishReason}. Isso geralmente está relacionado às configurações de segurança.`;
        throw new Error(errorMessage);
    }
    const textFeedback = response.text?.trim();
    const errorMessage = `O modelo de IA não retornou uma imagem. ` + (textFeedback ? `O modelo respondeu com texto: "${textFeedback}"` : "Isso pode acontecer devido a filtros de segurança ou se a solicitação for muito complexa. Por favor, tente uma imagem diferente.");
    throw new Error(errorMessage);
};

// Helper to get a fresh client instance with the current API key
const getAiClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY! });
// Reverted to Flash model for free tier support
const model = 'gemini-2.5-flash-image';

export const generateModelImage = async (userImage: File): Promise<string> => {
    const ai = getAiClient();
    const userImagePart = await fileToPart(userImage);
    const prompt = `Você é um fotógrafo de moda de elite especializado em direção de arte e retoque digital avançado.
    
    TAREFA: Transforme a pessoa na imagem fornecida em um modelo de catálogo profissional de alta costura.

    REGRAS CRÍTICAS DE PRESERVAÇÃO (Obrigatório):
    1. ROSTO SAGRADO: Mantenha ABSOLUTAMENTE TODAS as características faciais únicas. Se a pessoa tiver pintas, sinais, sardas, cicatrizes ou marcas de nascença, elas DEVEM permanecer exatamente na mesma posição e tamanho.
    2. FOCO NÍTIDO: O rosto deve estar em foco PERFEITO e CRISTALINO. Use uma profundidade de campo que garanta que todo o rosto esteja nítido, sem desfoque.
    3. TEXTURA DE PELE REALISTA: A pele deve ter textura visível (poros, micro-relevo), não pode parecer plástico ou filtro de suavização.
    4. IDENTIDADE: A estrutura óssea e expressão devem ser idênticas à foto original.

    ESTILO DA FOTO:
    - Fundo: Estúdio infinito limpo e neutro (cinza claro #f0f0f0).
    - Iluminação: Softbox profissional, luz difusa que valoriza volumes sem sombras duras.
    - Pose: Padrão, em pé, relaxada, postura confiante de modelo.

    Retorne APENAS a imagem gerada.`;
    
    const response = await ai.models.generateContent({
        model,
        contents: { parts: [userImagePart, { text: prompt }] },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });
    return handleApiResponse(response);
};

export const generateVirtualTryOnImage = async (modelImageUrl: string, garmentImage: File): Promise<string> => {
    const ai = getAiClient();
    const modelImagePart = dataUrlToPart(modelImageUrl);
    const garmentImagePart = await fileToPart(garmentImage);
    const prompt = `You are an expert virtual try-on AI with a focus on hyper-realism and identity preservation.

**INPUTS:**
1. Model Image (Person)
2. Garment Image (Clothing) - This image may have a background (hanger, table, mannequin).

**MISSION:**
Create a photorealistic image of the model wearing the garment.

**CRITICAL: GARMENT SEGMENTATION & BACKGROUND REMOVAL**
- **EXTRACT ONLY THE CLOTHING:** You must cognitively "cut out" the garment from its source image.
- **IGNORE SOURCE BACKGROUND:** If the garment is on a table, hanger, or mannequin, IGNORE those elements. Do NOT transfer the wood texture, plastic hanger, or white studio background onto the model.
- **ISOLATE:** The final result must look like the model is wearing the garment in the *model's* original environment, not the garment's environment.

**CRITICAL GUIDELINES FOR FACE & SKIN:**
- **FOCUS PRIORITY:** The face must be in RAZOR-SHARP focus. Do NOT allow the focus to shift solely to the clothing. The eyes and facial features must be crisp.
- **ZERO TOLERANCE FOR FACIAL CHANGES:** Do NOT modify the model's face, jawline, or head shape.
- **PRESERVE DETAILS:** All moles, freckles, scars, and birthmarks on the face and visible body parts MUST be preserved exactly. Do not airbrush them out.
- **SKIN TEXTURE:** Render realistic skin texture with pores and natural imperfections. Avoid "waxy" or "plastic" skin.

**GUIDELINES FOR CLOTHING & COMPOSITION:**
- **COMPLETE REPLACEMENT:** Remove the old clothes entirely from the specific area the new garment covers.
- **REALISTIC FIT:** The new garment must fit naturally, respecting gravity, fabric weight, and body volume.
- **FABRIC TEXTURE:** Enhance the weave and material look of the clothing.
- **LIGHTING:** Match the lighting on the garment to the model's original environment perfectly.

Output ONLY the final image.`;
    
    const response = await ai.models.generateContent({
        model,
        contents: { parts: [modelImagePart, garmentImagePart, { text: prompt }] },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });
    return handleApiResponse(response);
};

export const generatePoseVariation = async (tryOnImageUrl: string, poseInstruction: string): Promise<string> => {
    const ai = getAiClient();
    const tryOnImagePart = dataUrlToPart(tryOnImageUrl);
    const prompt = `You are an expert AI photographer and forensic retoucher specializing in hyper-realism.

**MISSION:**
Regenerate the provided image of the model in the following pose: "${poseInstruction}".

**CRITICAL PRIORITY: HYPER-REALISTIC FACE & SKIN**
1. **PERFECT FOCUS:** The face must be the sharpest part of the image. Absolutely NO motion blur or soft focus on the facial features. The eyes must be razor-sharp.
2. **IDENTITY & ANATOMY:** The face must be indistinguishable from the original. Preserve symmetry, proportions, and bone structure exactly.
3. **TEXTURE & MICRO-DETAILS:** You MUST retain every mole, scar, freckle, AND natural expression lines (wrinkles around eyes/crow's feet, smile lines). Do NOT smooth out these human details.
4. **EYE REALISM:** Eyes must have natural depth, moisture, and specular highlights (light reflection). Avoid "dead", "painted", or "glassy" eyes.
5. **ANTI-CGI LOOK:** The skin must have subsurface scattering and visible pores. Absolutely NO "videogame", "3D render", "plastic", or "airbrushed" look. It must look like a raw photograph.
6. **OUTFIT FIDELITY:** Keep the clothing identical in fabric, color, and fit, adjusting only for the biomechanics of the new pose.

Return ONLY the final image.`;

    const response = await ai.models.generateContent({
        model,
        contents: { parts: [tryOnImagePart, { text: prompt }] },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });
    return handleApiResponse(response);
};

export const generateHighQualityPoseVariation = async (tryOnImageUrl: string, poseInstruction: string): Promise<string> => {
    const ai = getAiClient();
    const tryOnImagePart = dataUrlToPart(tryOnImageUrl);
    const prompt = `You are an expert AI fashion photographer.

**MISSION:**
Generate a 4K HIGH-RESOLUTION image of the model in the following pose: "${poseInstruction}".

**QUALITY REQUIREMENTS:**
1. **RAZOR-SHARP FACE:** The face is the focal point. Ensure high contrast micro-contrast on facial features. No blurring allowed.
2. **4K DETAIL & REALISM:** The output must be incredibly sharp. The skin texture must show pores, vellus hair, and natural imperfections.
3. **EXPRESSION & EYES:** Capture the subtle nuances of a real person. Eyes must have a natural glint/sparkle and moisture. Preserve crow's feet and expression lines.
4. **NO ARTIFICIAL SMOOTHING:** Do not create a "wax figure" or "video game character" look. The skin must look organic with subsurface scattering.
5. **IDENTITY PRESERVATION:** Maintain the exact face features, scars, moles, and clothing of the source image.

Return ONLY the final image.`;

    const response = await ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: { parts: [tryOnImagePart, { text: prompt }] },
        config: {
            imageConfig: {
                imageSize: "4K"
            }
        },
    });
    return handleApiResponse(response);
};