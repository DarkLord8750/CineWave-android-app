/**
 * Web shim for expo-sqlite: avoids bundling wa-sqlite.wasm under Metro web export.
 * Native Android and iOS builds always resolve the real expo-sqlite native module.
 */
const unsupported = async () => {
  throw new Error('SQLite anime mapping index is unavailable on web.');
};

export const deserializeDatabaseAsync = unsupported;
export const openDatabaseAsync = unsupported;
export const openDatabaseSync = () => {
  throw new Error('SQLite anime mapping index is unavailable on web.');
};
export const deleteDatabaseAsync = async () => {};
export const deleteDatabaseSync = () => {};

export default {
  deserializeDatabaseAsync,
  openDatabaseAsync,
  openDatabaseSync,
  deleteDatabaseAsync,
  deleteDatabaseSync,
};
