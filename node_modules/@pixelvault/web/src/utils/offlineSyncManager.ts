 import type { CanvasJSON } from '@pixelvault/shared';

const DB_NAME = 'pixelvault';
const DB_VERSION = 1;
const CANVAS_STORE = 'canvases';
const SYNC_QUEUE_STORE = 'syncQueue';

// Opens the IndexedDB database
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(CANVAS_STORE)) {
        db.createObjectStore(CANVAS_STORE, { keyPath: 'pageId' });
      }
      if (!db.objectStoreNames.contains(SYNC_QUEUE_STORE)) {
        db.createObjectStore(SYNC_QUEUE_STORE, { keyPath: 'pageId' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const offlineSyncManager = {
  // Save canvas locally to IndexedDB
  async saveLocal(pageId: string, canvasJson: CanvasJSON): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CANVAS_STORE, 'readwrite');
      tx.objectStore(CANVAS_STORE).put({ pageId, canvasJson, savedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  // Load canvas from IndexedDB
  async loadLocal(pageId: string): Promise<CanvasJSON | null> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CANVAS_STORE, 'readonly');
      const request = tx.objectStore(CANVAS_STORE).get(pageId);
      request.onsuccess = () => {
        const result = request.result as { canvasJson: CanvasJSON } | undefined;
        resolve(result?.canvasJson ?? null);
      };
      request.onerror = () => reject(request.error);
    });
  },

  // Add a pending save to the sync queue
  async queueSync(pageId: string, canvasJson: CanvasJSON): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(SYNC_QUEUE_STORE, 'readwrite');
      tx.objectStore(SYNC_QUEUE_STORE).put({
        pageId,
        canvasJson,
        queuedAt: Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  // Flush all queued saves to the server when back online
  async flushQueue(): Promise<void> {
    const db = await openDB();
    const items: Array<{ pageId: string; canvasJson: CanvasJSON }> =
      await new Promise((resolve, reject) => {
        const tx = db.transaction(SYNC_QUEUE_STORE, 'readonly');
        const request = tx.objectStore(SYNC_QUEUE_STORE).getAll();
        request.onsuccess = () => resolve(request.result as Array<{ pageId: string; canvasJson: CanvasJSON }>);
        request.onerror = () => reject(request.error);
      });

    for (const item of items) {
      try {
        await fetch(`/api/pages/${item.pageId}`, {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ canvasJson: item.canvasJson }),
        });

        // Remove from queue on success
        const db2 = await openDB();
        await new Promise<void>((resolve, reject) => {
          const tx = db2.transaction(SYNC_QUEUE_STORE, 'readwrite');
          tx.objectStore(SYNC_QUEUE_STORE).delete(item.pageId);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } catch {
        // Leave in queue if failed — will retry next time online
        console.warn('[sync] failed to sync page', item.pageId);
      }
    }
  },

  // Listen for online event and flush queue automatically
  startOnlineListener(): void {
    window.addEventListener('online', () => {
      console.log('[sync] back online — flushing queue');
      void this.flushQueue();
    });
  },
};
