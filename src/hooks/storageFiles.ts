// Files on the phone used for offline caches and sync queues.
import * as FileSystem from 'expo-file-system/legacy';

export const SYNC_QUEUE_FILE = FileSystem.documentDirectory + 'pending_sync_queue.json';
export const CASH_CONFIG_FILE = FileSystem.documentDirectory + 'cached_cash_config.json';
export const CASH_TRANSACTIONS_FILE = FileSystem.documentDirectory + 'cached_cash_transactions.json';
export const CASH_SYNC_QUEUE_FILE = FileSystem.documentDirectory + 'pending_cash_sync_queue.json';
export const SUPPLIERS_FILE = FileSystem.documentDirectory + 'cached_wholesale_suppliers.json';
