/* Міст до Appwrite Web SDK.

   Сам SDK підключається звичайним <script src="vendor/appwrite.js"> і кладе
   себе в window.Appwrite — тому в нашому коді це лише type-імпорти, які
   зникають після компіляції. Жодного бандлера для цього не потрібно.
   Файл vendor/appwrite.js кладе туди npm run build:web (scripts/copy-vendor.mjs). */

import type { AppwriteConfig } from './config.js'

type AppwriteSdk = typeof import('appwrite')

export interface AppwriteBundle {
  sdk: AppwriteSdk
  client: InstanceType<AppwriteSdk['Client']>
  account: InstanceType<AppwriteSdk['Account']>
  tables: InstanceType<AppwriteSdk['TablesDB']>
  config: AppwriteConfig
}

/** null — скрипт SDK не підключено до сторінки. */
export function createBundle(config: AppwriteConfig): AppwriteBundle | null {
  const sdk = (globalThis as { Appwrite?: AppwriteSdk }).Appwrite
  if (!sdk) return null

  const client = new sdk.Client().setEndpoint(config.endpoint).setProject(config.projectId)
  return {
    sdk,
    client,
    account: new sdk.Account(client),
    tables: new sdk.TablesDB(client),
    config,
  }
}
