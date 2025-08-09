import { HandoverNote, UnsavedHandoverNote, StaffMember } from '../types';

const HANDOVER_SHEET_NAME = '申し送り一覧';
const STAFF_SHEET_NAME = 'スタッフ一覧';

const HANDOVER_SHEET_RANGE = `${HANDOVER_SHEET_NAME}!A:P`;
const STAFF_SHEET_RANGE = `${STAFF_SHEET_NAME}!A:B`;

// Helper to check if gapi is ready
const isGapiReady = (): boolean => {
  return typeof window !== 'undefined' && window.gapi && window.gapi.client && window.gapi.client.sheets;
};

// Maps a spreadsheet row (array of values) to a HandoverNote object
const mapRowToNote = (row: any[]): HandoverNote => {
  const [
    id, createdAt, userName, content, receptionStatus, source, sourceDetails,
    urgency, additionalTask, desiredDateTime, staffName, notes,
    confirmations, processedAt, processedBy, processingDetails
  ] = row;

  let parsedConfirmations = [];
  try {
      parsedConfirmations = confirmations ? JSON.parse(confirmations) : [];
      if (!Array.isArray(parsedConfirmations)) parsedConfirmations = [];
  } catch (e) {
      console.warn('Could not parse confirmations JSON:', confirmations);
  }

  let parsedDesiredDateTime = [];
  try {
      parsedDesiredDateTime = desiredDateTime ? JSON.parse(desiredDateTime) : [];
      if (!Array.isArray(parsedDesiredDateTime)) parsedDesiredDateTime = [];
  } catch(e) {
      console.warn('Could not parse desiredDateTime JSON:', desiredDateTime);
  }

  return {
    id, createdAt, userName, content, receptionStatus, source, sourceDetails,
    urgency, additionalTask, staffName, notes,
    desiredDateTime: parsedDesiredDateTime,
    confirmations: parsedConfirmations,
    processedAt: processedAt || null,
    processedBy: processedBy || null,
    processingDetails: processingDetails || null,
  };
};

// Maps a HandoverNote object to a spreadsheet row (array of values)
const mapNoteToRow = (note: HandoverNote): any[] => {
  return [
    note.id, note.createdAt, note.userName, note.content, note.receptionStatus,
    note.source, note.sourceDetails, note.urgency, note.additionalTask,
    JSON.stringify(note.desiredDateTime), note.staffName, note.notes,
    JSON.stringify(note.confirmations), note.processedAt || '', note.processedBy || '',
    note.processingDetails || '',
  ];
};

/**
 * Retrieves all handover notes from the Google Sheet.
 */
export const getHandoverNotes = async (spreadsheetId: string): Promise<HandoverNote[]> => {
  if (!isGapiReady()) throw new Error("Google API client is not ready.");
  if (!spreadsheetId) throw new Error("Spreadsheet ID is not configured.");

  try {
    const response = await window.gapi.client.sheets.spreadsheets.values.get({
      spreadsheetId: spreadsheetId,
      range: HANDOVER_SHEET_RANGE,
    });
    
    const values = response.result.values;
    if (!values || values.length <= 1) { return []; }

    return values.slice(1).map(mapRowToNote);
  } catch (error: any) {
    console.error("Error fetching notes from Google Sheets:", error);
    const message = error.result?.error?.message || "スプレッドシートからのデータ取得に失敗しました。";
    throw new Error(message);
  }
};

/**
 * Adds a new note to the Google Sheet.
 */
export const saveNewHandoverNote = async (spreadsheetId: string, newNoteData: UnsavedHandoverNote): Promise<HandoverNote> => {
  if (!isGapiReady()) throw new Error("Google API client is not ready.");
  if (!spreadsheetId) throw new Error("Spreadsheet ID is not configured.");

  const newNote: HandoverNote = {
    ...newNoteData,
    id: `note_${new Date().getTime()}_${Math.random().toString(36).substring(2, 9)}`,
    createdAt: new Date().toISOString(),
    confirmations: [],
    processedAt: null,
    processedBy: null,
    processingDetails: null,
  };
  
  const newRow = mapNoteToRow(newNote);
  
  try {
    await window.gapi.client.sheets.spreadsheets.values.append({
      spreadsheetId: spreadsheetId,
      range: HANDOVER_SHEET_NAME,
      valueInputOption: 'USER_ENTERED',
      resource: {
        values: [newRow],
      },
    });
    return newNote;
  } catch (error) {
    console.error("Error saving new note to Google Sheets:", error);
    throw new Error("スプレッドシートへの保存に失敗しました。");
  }
};

/**
 * Updates an existing note in the Google Sheet.
 */
export const updateHandoverNote = async (spreadsheetId: string, updatedNote: HandoverNote): Promise<void> => {
    if (!isGapiReady()) throw new Error("Google API client is not ready.");
    if (!spreadsheetId) throw new Error("Spreadsheet ID is not configured.");

    try {
        const response = await window.gapi.client.sheets.spreadsheets.values.get({
            spreadsheetId: spreadsheetId,
            range: HANDOVER_SHEET_RANGE,
        });

        const values = response.result.values;
        if (!values || values.length <= 1) {
             throw new Error("更新対象のデータが見つかりませんでした。");
        }
        
        const rowIndex = values.findIndex((row: any[]) => row[0] === updatedNote.id);
        if (rowIndex === -1) {
            throw new Error(`ID ${updatedNote.id} の申し送りが見つかりませんでした。`);
        }
        const rowToUpdate = rowIndex + 1;

        const newRowData = mapNoteToRow(updatedNote);
        const updateRange = `${HANDOVER_SHEET_NAME}!A${rowToUpdate}:P${rowToUpdate}`;

        await window.gapi.client.sheets.spreadsheets.values.update({
            spreadsheetId: spreadsheetId,
            range: updateRange,
            valueInputOption: 'USER_ENTERED',
            resource: {
                values: [newRowData],
            },
        });

    } catch (error) {
        console.error("Error updating note in Google Sheets:", error);
        throw new Error("スプレッドシートの更新に失敗しました。");
    }
};

/**
 * Retrieves the list of staff from the 'スタッフ一覧' sheet.
 */
export const getStaffList = async (spreadsheetId: string): Promise<StaffMember[]> => {
    if (!isGapiReady()) throw new Error("Google API client is not ready.");
    if (!spreadsheetId) throw new Error("Spreadsheet ID is not configured.");

    try {
        const response = await window.gapi.client.sheets.spreadsheets.values.get({
            spreadsheetId: spreadsheetId,
            range: STAFF_SHEET_RANGE,
        });
        const values = response.result.values;
        if (!values || values.length <= 1) { return []; } // <=1 for header

        return values.slice(1).map((row: any[]): StaffMember => ({
            name: row[0] || '',
            email: row[1] || ''
        })).filter(staff => staff.name && staff.email); // Filter out empty rows
    } catch (error: any) {
        console.error("Error fetching staff list:", error);
        if (error.result?.error?.code === 400) { // Likely "Unable to parse range"
            return []; // Return empty list if sheet doesn't exist, so app doesn't crash
        }
        throw new Error("スタッフ一覧の取得に失敗しました。");
    }
};

/**
 * Adds a new staff member to the 'スタッフ一覧' sheet.
 */
export const addStaffMember = async (spreadsheetId: string, staff: StaffMember): Promise<void> => {
    if (!isGapiReady()) throw new Error("Google API client is not ready.");
    if (!spreadsheetId) throw new Error("Spreadsheet ID is not configured.");

    const newRow = [staff.name, staff.email];
    try {
        await window.gapi.client.sheets.spreadsheets.values.append({
            spreadsheetId: spreadsheetId,
            range: STAFF_SHEET_NAME,
            valueInputOption: 'USER_ENTERED',
            resource: {
                values: [newRow],
            },
        });
    } catch (error: any) {
        console.error("Error adding staff member:", error);
        if (error.result?.error?.message.includes("Unable to parse range")) {
             throw new Error("「スタッフ一覧」という名前のシートが見つかりません。スプレッドシートにシートを作成してください。");
        }
        throw new Error("スタッフの追加に失敗しました。");
    }
};