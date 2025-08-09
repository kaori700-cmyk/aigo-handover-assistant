import { GoogleGenAI, Type } from "@google/genai";
import { UnsavedHandoverNote } from "../types";

const processHandoverNote = async (rawText: string, currentDate: string, staffNameInput: string): Promise<UnsavedHandoverNote> => {
  // The API key is now retrieved from localStorage, set by the user in the Settings page.
  const apiKey = localStorage.getItem('apiKey');
  if (!apiKey) {
    throw new Error("APIキーが設定されていません。設定ページでキーを設定してください。");
  }
  const ai = new GoogleGenAI({ apiKey });

  const systemInstruction = `あなたは訪問介護事業所の申し送り処理専門アシスタントです。
電話や口頭で受けた申し送り内容を、指定されたJSONスキーマに沿って正確に整理してください。
入力された情報から各項目を推測し、該当情報がない場合は「不明」または適切なデフォルト値を設定してください。
- 利用者名: フルネームが望ましいが、姓だけでも受け入れる。
- 受付状況: 申し送りを受けた状況（電話、ケア中、担当者会議、事務所来訪、その他）を文脈から推測する。
- 申し送り元: 誰からの申し送りか（家族、本人、ケアマネ、医療機関、その他）を文脈から推測する。
- 申し送り元詳細: 申し送り元の具体的な情報（例：息子さん、〇〇病院の△△医師）を抽出する。
- 緊急度: 内容から判断し、「高」「中」「低」のいずれかを選択。料金や契約の変更は「中」、利用者の健康状態に直接関わる急な依頼は「高」とする。
- 希望日時: 「明日」「来週の月曜の午前10時」といった相対的な日時表現は、処理実行日である${currentDate}を基準に、具体的な日時の配列（['YYYY-MM-DD HH:mm', ...形式]）に変換してください。時刻が不明な場合は午前9時（09:00）としてください。日付に関する言及がない場合は空の配列 [] としてください。
- 受付者: この申し送りを入力している職員名は「${staffNameInput}」です。文中に別の職員名が明確に記載されていない限り、この名前を 'staffName' フィールドに使用してください。
- その他特記事項: 上記以外の補足情報を記載する。`;
  
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      userName: { type: Type.STRING, description: "利用者名" },
      content: { type: Type.STRING, description: "申し送り内容の要約" },
      receptionStatus: { type: Type.STRING, enum: ['電話', 'ケア中', '担当者会議', '事務所来訪', 'その他'], description: "受付状況" },
      source: { type: Type.STRING, enum: ['家族', '本人', 'ケアマネ', '医療機関', 'その他'], description: "申し送り元" },
      sourceDetails: { type: Type.STRING, description: "申し送り元の詳細（息子さん、〇〇病院など）" },
      urgency: { type: Type.STRING, enum: ['高', '中', '低'], description: "緊急度" },
      additionalTask: { type: Type.STRING, enum: ['あり', 'なし'], description: "追加業務の有無" },
      desiredDateTime: { 
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "希望日時の配列。相対的な表現は 'YYYY-MM-DD HH:mm' 形式に変換する。"
      },
      staffName: { type: Type.STRING, description: "申し送りを受けた職員名" },
      notes: { type: Type.STRING, description: "その他特記事項" },
    },
    required: ["userName", "content", "receptionStatus", "source", "sourceDetails", "urgency", "additionalTask", "desiredDateTime", "staffName", "notes"],
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: rawText,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.2,
      },
    });

    const jsonText = response.text.trim();
    // Assuming the API respects the schema and returns a valid object.
    const parsedJson = JSON.parse(jsonText);
    
    return parsedJson as UnsavedHandoverNote;
  } catch (error) {
    console.error("Error processing handover note with Gemini API:", error);
    if (error instanceof Error && error.message.includes('JSON')) {
        throw new Error("AIからの応答が不正な形式です。AIが解釈しやすいように、もう少し具体的に入力してください。");
    }
    throw new Error("AIによる処理に失敗しました。入力内容を確認して再度お試しください。");
  }
};

export { processHandoverNote };