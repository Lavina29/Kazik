/* Читання налаштувань Appwrite зі сторінки (public/appwrite-config.js). */

export interface AppwriteConfig {
  endpoint: string
  projectId: string
  databaseId: string
  tables: { saves: string; pulls: string }
}

/** public/appwrite-config.js кладе налаштування в глобальний об'єкт сторінки. */
const globalConfig = (): Partial<AppwriteConfig> | undefined =>
  (globalThis as { APPWRITE_CONFIG?: Partial<AppwriteConfig> }).APPWRITE_CONFIG

const DEFAULTS = {
  endpoint: 'https://fra.cloud.appwrite.io/v1',
  databaseId: 'kazik',
  tables: { saves: 'saves', pulls: 'pulls' },
}

/** Повертає налаштування або null, якщо проєкт ще не вказано. */
export function readConfig(source: Partial<AppwriteConfig> | undefined = globalConfig()): AppwriteConfig | null {
  const projectId = source?.projectId?.trim()
  const endpoint = source?.endpoint?.trim() || DEFAULTS.endpoint
  if (!projectId || !endpoint) return null

  return {
    endpoint,
    projectId,
    databaseId: source?.databaseId?.trim() || DEFAULTS.databaseId,
    tables: {
      saves: source?.tables?.saves?.trim() || DEFAULTS.tables.saves,
      pulls: source?.tables?.pulls?.trim() || DEFAULTS.tables.pulls,
    },
  }
}

export const isConfigured = (source?: Partial<AppwriteConfig>): boolean => readConfig(source) !== null
