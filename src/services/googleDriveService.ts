import {
  initWorkspaceAuth,
  signInWithGoogleWorkspace,
  getWorkspaceAccessToken
} from './googleWorkspaceAuth';

export const initDriveAuth = initWorkspaceAuth;
export const signInWithGoogleDrive = signInWithGoogleWorkspace;

export const getDriveAccessToken = async (): Promise<string | null> => {
  return getWorkspaceAccessToken();
};

const SAVE_FILE_NAME = 'the_jounnte_game_save.json';

export async function saveGameToGoogleDrive(accessToken: string, profileData: any): Promise<boolean> {
  try {
    // 1. Check if file already exists
    const searchRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=name='${SAVE_FILE_NAME}' and trashed=false`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    const searchData = await searchRes.json();
    const existingFile = searchData.files && searchData.files[0];

    const fileContent = JSON.stringify(profileData, null, 2);
    const file = new Blob([fileContent], { type: 'application/json' });
    const metadata = {
      name: SAVE_FILE_NAME,
      mimeType: 'application/json',
    };

    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', file);

    let url = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
    let method = 'POST';

    if (existingFile) {
      url = `https://www.googleapis.com/upload/drive/v3/files/${existingFile.id}?uploadType=multipart`;
      method = 'PATCH';
    }

    const res = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    });

    return res.ok;
  } catch (err) {
    console.error('Erro ao salvar no Google Drive:', err);
    return false;
  }
}

export async function loadGameFromGoogleDrive(accessToken: string): Promise<any | null> {
  try {
    const searchRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=name='${SAVE_FILE_NAME}' and trashed=false`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    const searchData = await searchRes.json();
    const existingFile = searchData.files && searchData.files[0];
    if (!existingFile) return null;

    const fileRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${existingFile.id}?alt=media`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (!fileRes.ok) return null;
    const data = await fileRes.json();
    return data;
  } catch (err) {
    console.error('Erro ao carregar do Google Drive:', err);
    return null;
  }
}
