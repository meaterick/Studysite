"use client";

import { openDB, type IDBPDatabase } from "idb";

// 실습/과제 코드 셀의 내용을 저장하는 IndexedDB 래퍼.
const DB_NAME = "aegis-code-store";
const STORE = "cells";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE);
        }
      },
    }).catch((err) => {
      // 일시적 IndexedDB 초기화 실패 시 다음 접근에서 재시도할 수 있도록 캐시를 비운다.
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

/** cellId는 보통 `${uid}::${slug}:${docKey}:${index}` 형태의 안정적인 키다. */
export async function loadCellCode(cellId: string): Promise<string | undefined> {
  if (typeof indexedDB === "undefined") return undefined;
  try {
    const db = await getDb();
    return await db.get(STORE, cellId);
  } catch {
    return undefined;
  }
}

export async function saveCellCode(cellId: string, code: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  try {
    const db = await getDb();
    await db.put(STORE, code, cellId);
  } catch {
    // IndexedDB를 못 쓰는 환경(사생활 보호 모드 등)에서는 조용히 무시한다.
  }
}

export async function resetCellCode(cellId: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  try {
    const db = await getDb();
    await db.delete(STORE, cellId);
  } catch {
    // no-op
  }
}

/** 로그아웃·탈퇴 시 특정 계정의 로컬 코드 캐시를 정리한다. */
export async function clearUserCellCodes(uid: string): Promise<void> {
  if (typeof indexedDB === "undefined" || !uid) return;
  try {
    const db = await getDb();
    const prefix = `${uid}::`;
    const tx = db.transaction(STORE, "readwrite");
    let cursor = await tx.store.openCursor();
    while (cursor) {
      if (typeof cursor.key === "string" && cursor.key.startsWith(prefix)) {
        await cursor.delete();
      }
      cursor = await cursor.continue();
    }
    await tx.done;
  } catch {
    // no-op
  }
}
