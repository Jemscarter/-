import { GoogleGenAI } from "@google/genai";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("API_KEY not found in environment variables.");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const GeminiService = {
  summarizeText: async (text: string, courseName: string): Promise<string> => {
    const ai = getClient();
    if (!ai) return "שגיאה: מפתח API חסר. לא ניתן ליצור סיכום.";

    try {
      const prompt = `
        אתה עוזר הוראה מומחה.
        הנה הערות גולמיות לקורס: "${courseName}".
        
        משימה:
        1. צור סיכום מובנה, ברור ותמציתי בעברית.
        2. השתמש בכותרות, נקודות בולט והדגשות כדי להבליט נקודות מפתח.
        3. הטון צריך להיות אקדמי אך קל לקריאה.
        4. אם הטקסט קצר, הרחב מעט על המושגים המרכזיים.
        
        הערות גולמיות:
        ${text}
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      return response.text || "לא נוצר סיכום.";
    } catch (error) {
      console.error("Gemini API Error:", error);
      return "אירעה שגיאה בעת יצירת הסיכום באמצעות AI.";
    }
  }
};