import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function removeWatermark(imageBase64: string, mimeType: string): Promise<string | null> {
  try {
    const prompt = "Detect and remove only the text watermarks/overlays from this image. It is CRITICAL to preserve all original textures, colors, and human features (skin texture, facial features, hair) perfectly. Do not blur or flatten the areas where text is removed; instead, reconstruct the underlying detail using extremely high-fidelity inpainting. The output must be a professional-quality restoration that looks like the original without the watermark. Return ONLY the final cleaned-up image.";
    
    console.log("Calling Gemini for high-fidelity restoration...");
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: [
          {
            inlineData: {
              data: imageBase64,
              mimeType: mimeType,
            },
          },
          {
            text: prompt,
          },
        ],
      },
    });

    const candidate = response.candidates?.[0];
    if (candidate?.finishReason) {
      console.log("Gemini Finish Reason:", candidate.finishReason);
    }

    for (const part of candidate?.content?.parts || []) {
      if (part.inlineData) {
        console.log("Received image part from Gemini");
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
      if (part.text) {
        console.log("Received text part from Gemini:", part.text);
      }
    }
    
    console.warn("No image part found in Gemini response");
    return null;
  } catch (error) {
    console.error("Gemini Error:", error);
    throw error;
  }
}
