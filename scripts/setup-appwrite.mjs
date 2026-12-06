/* Одноразове налаштування Appwrite: створює базу й таблиці для гри.

   Запуск:
     cp .env.example .env   # один раз: вписати projectId і API-ключ
     npm run setup:appwrite

   Значення беремо з консолі Appwrite: Overview та Settings → API keys.
   .env читає сам Node (--env-file-if-exists), і в git цей файл не потрапляє.
   Можна й без .env, передавши змінні прямо в команді.

   API-ключ потрібен лише тут. У браузер він не потрапляє: сторінки працюють
   від імені користувача через сесію Appwrite.

   Скрипт безпечний для повторного запуску: що вже є — те пропускається. */

import { Client, TablesDB, Permission, Role } from 'node-appwrite'

const endpoint = process.env.APPWRITE_ENDPOINT ?? 'https://fra.cloud.appwrite.io/v1'
const projectId = process.env.APPWRITE_PROJECT_ID
const apiKey = process.env.APPWRITE_API_KEY
const databaseId = process.env.APPWRITE_DATABASE_ID ?? 'kazik'
const savesTable = process.env.APPWRITE_SAVES_TABLE ?? 'saves'
const pullsTable = process.env.APPWRITE_PULLS_TABLE ?? 'pulls'

if (!projectId || !apiKey) {
  console.error('Потрібні APPWRITE_PROJECT_ID та APPWRITE_API_KEY.')
  console.error('Найпростіше: cp .env.example .env, вписати значення й запустити знову.')
  process.exit(1)
}

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey)
const tables = new TablesDB(client)

/** Виконати дію, пропустивши помилку «вже існує». */
async function ensure(what, action) {
  try {
    await action()
    console.log('створено:', what)
  } catch (error) {
    if (error?.code === 409) console.log('уже є:    ', what)
    else throw error
  }
}

// Кожен користувач бачить лише свої рядки: створювати може будь-який
// залогінений, а читати/міняти — лише власник (права ставляться на рядок).
const tablePermissions = [Permission.create(Role.users())]

async function main() {
  await ensure(`база «${databaseId}»`, () => tables.create({ databaseId, name: 'Kazik' }))

  await ensure(`таблиця «${savesTable}»`, () => tables.createTable({
    databaseId, tableId: savesTable, name: 'Збереження клікера',
    permissions: tablePermissions, rowSecurity: true,
  }))
  await ensure('saves.userId', () => tables.createStringColumn({ databaseId, tableId: savesTable, key: 'userId', size: 64, required: true }))
  await ensure('saves.state', () => tables.createStringColumn({ databaseId, tableId: savesTable, key: 'state', size: 100000, required: true }))
  await ensure('saves.updatedAt', () => tables.createIntegerColumn({ databaseId, tableId: savesTable, key: 'updatedAt', required: false }))

  await ensure(`таблиця «${pullsTable}»`, () => tables.createTable({
    databaseId, tableId: pullsTable, name: 'Історія круток',
    permissions: tablePermissions, rowSecurity: true,
  }))
  await ensure('pulls.userId', () => tables.createStringColumn({ databaseId, tableId: pullsTable, key: 'userId', size: 64, required: true }))
  await ensure('pulls.name', () => tables.createStringColumn({ databaseId, tableId: pullsTable, key: 'name', size: 128, required: true }))
  await ensure('pulls.at', () => tables.createIntegerColumn({ databaseId, tableId: pullsTable, key: 'at', required: true }))
  await ensure('pulls.rarity', () => tables.createIntegerColumn({ databaseId, tableId: pullsTable, key: 'rarity', required: true, min: 1, max: 5 }))
  await ensure('pulls.standart', () => tables.createBooleanColumn({ databaseId, tableId: pullsTable, key: 'standart', required: true }))

  console.log('\nГотово. Лишилось:')
  console.log(`  1) вписати projectId «${projectId}» у public/appwrite-config.js`)
  console.log('  2) додати домен сторінки в Appwrite → Settings → Platforms → Web App')
}

main().catch(error => {
  console.error('Помилка налаштування:', error?.message ?? error)
  process.exit(1)
})
