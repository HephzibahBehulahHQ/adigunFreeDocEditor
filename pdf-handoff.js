const transferKey = "adigun-pdf-handoff";

async function withTransferStore(action) {
  const database = await new Promise((resolve, reject) => {
    const request = indexedDB.open(transferKey, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction("files", "readwrite");
      const request = action(transaction.objectStore("files"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export async function stagePdfForWorkspace(file) {
  const token = crypto.randomUUID();
  sessionStorage.setItem(transferKey, token);
  try {
    await withTransferStore(store => {
      const cursor = store.openCursor();
      cursor.onsuccess = () => {
        const entry = cursor.result;
        if (!entry) return;
        if (entry.value.expires < Date.now()) entry.delete();
        entry.continue();
      };
      return store.put({ file, expires: Date.now() + 60_000 }, token);
    });
  } catch (error) {
    sessionStorage.removeItem(transferKey);
    throw error;
  }
}

export async function takePdfForWorkspace() {
  const token = sessionStorage.getItem(transferKey);
  if (!token) return null;
  sessionStorage.removeItem(transferKey);
  const entry = await withTransferStore(store => {
    const request = store.get(token);
    store.delete(token);
    return request;
  });
  if (!entry || entry.expires < Date.now()) throw new Error("The temporary PDF transfer expired.");
  return entry.file;
}
