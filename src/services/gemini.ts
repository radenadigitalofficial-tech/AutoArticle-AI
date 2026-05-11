import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface ArticleOptions {
  topic: string;
  tone: string;
  style: string;
  length: "short" | "medium" | "long";
  language: string;
  targetAudience?: string;
  keywords?: string[];
}

export async function generateArticle(options: ArticleOptions): Promise<string> {
  const { topic, tone, style, length, language, targetAudience, keywords } = options;

  const lengthGuide = {
    short: "sekitar 300-500 kata",
    medium: "sekitar 700-1000 kata",
    long: "lebih dari 1500 kata",
  };

  const systemInstruction = `Anda adalah seorang penulis artikel profesional yang ahli dalam SEO dan penulisan kreatif. 
Tugas Anda adalah membuat artikel berkualitas tinggi berdasarkan topik yang diberikan.

STRUKTUR & SEO:
- Gunakan format Markdown untuk struktur artikel (heading H1 untuk judul, H2 dan H3 untuk subjudul).
- Pastikan penggunaan kata kunci yang relevan secara natural.
- Optimalkan kepadatan kata kunci untuk SEO tanpa merusak keterbacaan.
${keywords && keywords.length > 0 ? `- Kata kunci yang harus disertakan: ${keywords.join(", ")}.` : ""}

GAYA & NADA:
- Bahasa yang digunakan harus: ${language}.
- Gaya penulisan: ${style}.
- Nada tulisan: ${tone}.
- Panjang artikel: ${lengthGuide[length]}.
${targetAudience ? `- Target audiens: ${targetAudience}.` : ""}

Pastikan artikel memiliki judul yang menarik (H1), pendahuluan yang kuat, isi yang informatif dengan subjudul yang jelas, dan kesimpulan yang berkesan.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Buatkan artikel SEO-optimized tentang: ${topic}`,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    return response.text || "Gagal menghasilkan artikel. Silakan coba lagi.";
  } catch (error) {
    console.error("Error generating article:", error);
    throw new Error("Terjadi kesalahan saat menghubungi AI. Pastikan topik Anda sesuai dengan kebijakan konten.");
  }
}

export async function suggestKeywords(topic: string): Promise<string[]> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Berikan daftar 5-8 kata kunci SEO yang paling relevan untuk topik: "${topic}". Berikan hanya daftar kata kunci yang dipisahkan dengan koma, tanpa penjelasan tambahan.`,
    });

    const text = response.text || "";
    return text.split(",").map(k => k.trim()).filter(k => k.length > 0);
  } catch (error) {
    console.error("Error suggesting keywords:", error);
    return [];
  }
}

export async function generateThumbnail(topic: string): Promise<string | null> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: [
        {
          text: `Buatkan gambar thumbnail artikel yang profesional, modern, dan estetik untuk topik: "${topic}". Gambar harus memiliki kualitas tinggi, pencahayaan yang bagus, dan komposisi yang menarik. Tanpa teks di dalam gambar.`,
        },
      ],
      config: {
        imageConfig: {
          aspectRatio: "16:9",
        },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Error generating thumbnail:", error);
    return null;
  }
}
