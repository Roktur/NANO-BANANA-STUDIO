

import { ResultItem, CustomPrompt } from '../types';

const DB_NAME = 'NanoBananaDB';
const DB_VERSION = 2;
const PROMPT_STORE_NAME = 'customPrompts';
const HISTORY_STORE_NAME = 'historyStore';

let db: IDBDatabase;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (db) {
      resolve(db);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
      console.error('Database error:', request.error);
      reject('Database error: ' + request.error);
    };

    request.onsuccess = (event) => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const dbInstance = (event.target as IDBOpenDBRequest).result;
      if (!dbInstance.objectStoreNames.contains(PROMPT_STORE_NAME)) {
        const store = dbInstance.createObjectStore(PROMPT_STORE_NAME, { keyPath: 'id' });
        store.createIndex('mode', 'mode', { unique: false });
      }
      if (!dbInstance.objectStoreNames.contains(HISTORY_STORE_NAME)) {
        dbInstance.createObjectStore(HISTORY_STORE_NAME, { keyPath: 'id' });
      }
    };
  });
}

// Custom Prompts Functions
export async function getAllPrompts(): Promise<CustomPrompt[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(PROMPT_STORE_NAME, 'readonly');
    const store = transaction.objectStore(PROMPT_STORE_NAME);
    const request = store.getAll();

    request.onerror = () => {
      console.error('Error fetching prompts:', request.error);
      reject(request.error);
    };

    request.onsuccess = () => {
      resolve(request.result as CustomPrompt[]);
    };
  });
}

export async function addPrompt(prompt: CustomPrompt): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(PROMPT_STORE_NAME, 'readwrite');
    const store = transaction.objectStore(PROMPT_STORE_NAME);
    const request = store.add(prompt);

    request.onerror = () => {
      console.error('Error adding prompt:', request.error);
      reject(request.error);
    };

    request.onsuccess = () => {
      resolve();
    };
  });
}

export async function deletePrompt(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(PROMPT_STORE_NAME, 'readwrite');
    const store = transaction.objectStore(PROMPT_STORE_NAME);
    const request = store.delete(id);

    request.onerror = () => {
      console.error('Error deleting prompt:', request.error);
      reject(request.error);
    };

    request.onsuccess = () => {
      resolve();
    };
  });
}

// History Functions
export async function saveHistory(results: ResultItem[]): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(HISTORY_STORE_NAME, 'readwrite');
        const store = transaction.objectStore(HISTORY_STORE_NAME);
        
        // Clear old history first
        const clearRequest = store.clear();
        clearRequest.onerror = () => {
             console.error('Error clearing history:', clearRequest.error);
             reject(clearRequest.error);
        }
        clearRequest.onsuccess = () => {
            // Add new history items
            if (results.length === 0) {
                resolve();
                return;
            }
            
            let itemsAdded = 0;
            results.forEach(result => {
                const addRequest = store.put(result);
                addRequest.onerror = () => {
                    console.error('Error adding history item:', addRequest.error);
                    // Don't reject, try to save as many as possible
                };
                addRequest.onsuccess = () => {
                    itemsAdded++;
                    if (itemsAdded === results.length) {
                        resolve();
                    }
                }
            });
        }
    });
}

export async function getHistory(): Promise<ResultItem[]> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(HISTORY_STORE_NAME, 'readonly');
        const store = transaction.objectStore(HISTORY_STORE_NAME);
        const request = store.getAll();

        request.onerror = () => {
            console.error('Error fetching history:', request.error);
            reject(request.error);
        };

        request.onsuccess = () => {
            resolve((request.result as ResultItem[]).reverse()); // History is saved oldest first, so reverse on load
        };
    });
}

export async function clearHistory(): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(HISTORY_STORE_NAME, 'readwrite');
        const store = transaction.objectStore(HISTORY_STORE_NAME);
        const request = store.clear();

        request.onerror = () => {
            console.error('Error clearing history:', request.error);
            reject(request.error);
        };

        request.onsuccess = () => {
            resolve();
        };
    });
}