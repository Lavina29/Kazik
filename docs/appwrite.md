# Акаунти через Appwrite

Поки `projectId` не заповнено, сторінки працюють як і раніше: усе лежить у
`localStorage` цього браузера, кнопки входу немає. Усе нижче — щоб прогрес
ходив за гравцем між браузерами.

## 1. Проєкт в Appwrite

1. Створіть проєкт у консолі Appwrite (план Education вмикається в
   **Billing → Education** за студентським акаунтом GitHub).
2. **Overview** → скопіюйте **Project ID** і **API Endpoint**.
3. **Settings → Platforms → Add platform → Web App** і додайте домени, з яких
   відкриватимете гру. Для розробки це `localhost`. Без цього Appwrite
   відмовлятиме у запитах із браузера.

## 2. Таблиці

Один раз створіть базу й таблиці. Спершу складіть `.env`:

```bash
cp .env.example .env
```

і впишіть у нього `APPWRITE_PROJECT_ID` та `APPWRITE_API_KEY`. Далі просто:

```bash
npm run setup:appwrite
```

`.env` читає сам Node (`--env-file-if-exists`), тож ніяких додаткових пакетів
не треба, а сам файл у git не потрапляє (`.gitignore`). Можна й без нього,
передавши змінні прямо в команді:

```bash
APPWRITE_PROJECT_ID=<project id> APPWRITE_API_KEY=<api key> npm run setup:appwrite
```

API-ключ робиться в **Settings → API keys**, потрібні права на
`databases.read`, `databases.write`, `tables.read`, `tables.write`,
`rows.read`, `rows.write`. Ключ потрібен **лише для цього скрипта** — у
браузер він не потрапляє, сторінки працюють від імені користувача через
сесію Appwrite.

> API-ключ обходить усі права й бачить дані всіх користувачів. Тримайте його
> тільки в `.env`, не комітьте й не показуйте. Якщо він колись засвітився —
> відкличте його в Appwrite і створіть новий: видалити файл замало, бо в
> історії git він лишиться.

Скрипт безпечний для повторного запуску: що вже існує — пропускається.
Змінні `APPWRITE_ENDPOINT`, `APPWRITE_DATABASE_ID`, `APPWRITE_SAVES_TABLE`,
`APPWRITE_PULLS_TABLE` можна не задавати — будуть типові значення.

Що створюється:

| Таблиця | Колонки | Для чого |
|---|---|---|
| `saves` | `userId`, `state`, `updatedAt` | збереження клікера, один рядок на гравця (`rowId` = id користувача) |
| `pulls` | `userId`, `at`, `name`, `rarity`, `standart` | історія круток, рядок на крут |

Обидві таблиці з `rowSecurity: true`: створювати рядки може будь-який
залогінений, а читати й міняти — лише власник (права ставляться на рядок під
час створення).

## 3. Налаштування сторінок

Впишіть `projectId` (і за потреби свій `endpoint`) у `public/appwrite-config.js`:

```js
window.APPWRITE_CONFIG = {
  endpoint: 'https://fra.cloud.appwrite.io/v1',
  projectId: 'ваш-project-id',
  databaseId: 'kazik',
  tables: { saves: 'saves', pulls: 'pulls' },
}
```

Ці значення публічні — їх і так видно в браузері, секретів тут немає.

```bash
npm run web   # збирає сторінки й піднімає http://localhost:8080
```

## Як це влаштовано

- `src/account/config.ts` — читає налаштування; без `projectId` усе
  вимикається, і гра працює локально.
- `src/account/sdk.ts` — міст до SDK. Браузерний збірник Appwrite лежить
  готовим у пакеті (`dist/iife/sdk.js`), `npm run build:web` кладе його в
  `public/vendor/appwrite.js`, а сторінка підключає звичайним `<script>`.
  У нашому коді лише type-імпорти, тому бандлер не потрібен.
- `src/account/appwrite.ts` — єдиний файл, що справді говорить із хмарою.
  Решта модуля бачить лише інтерфейси `AuthApi` та `RemoteApi`, тому логіку
  можна перевіряти з підробленими реалізаціями.
- `src/account/service.ts` — стан акаунта (`unconfigured` / `loading` /
  `guest` / `user`) і підписка на зміни.
- `src/account/sync.ts` — злиття локального й хмарного: історія круток
  об'єднується без дублікатів, а зі збережень клікера виграє те, де більше
  здобуто бітсів.
- `src/account/ui/accountBar.ts` — панель і форма входу/реєстрації.

Локальне сховище лишається головним: гра пише в нього одразу й не чекає на
мережу, а в хмару дані йдуть слідом. Через це сторінки працюють офлайн і без
налаштованого Appwrite.
