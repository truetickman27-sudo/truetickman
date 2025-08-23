import { Client, Databases, Account, Storage, ID } from 'appwrite';

// Appwrite configuration
const client = new Client()
  .setEndpoint(import.meta.env.VITE_APPWRITE_ENDPOINT || 'https://fra.cloud.appwrite.io/v1')
  .setProject(import.meta.env.VITE_APPWRITE_PROJECT_ID || '68a37e9d0029be8228eb');

// Initialize Appwrite services
export const databases = new Databases(client);
export const account = new Account(client);
export const storage = new Storage(client);

// Database and Collection IDs
export const DATABASE_ID = '68a37ebb001258d93242';
export const COLLECTIONS = {
  JOURNALS: 'journals',
  STORIES: 'stories',
  USERS: 'users'
};

// Helper to generate unique IDs
export const generateId = () => ID.unique();

// Export client for advanced usage
export { client };

console.log('📱 Appwrite initialized:', {
  endpoint: import.meta.env.VITE_APPWRITE_ENDPOINT,
  project: import.meta.env.VITE_APPWRITE_PROJECT_ID
});