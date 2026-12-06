/* Налаштування Appwrite. Ці значення публічні (їх видно в браузері) —
   секретним є лише API-ключ, і він тут не потрібен, бо сесіями керує
   сам Appwrite через cookie.

   Де взяти: консоль Appwrite -> ваш проєкт -> Overview.
   Не забудьте додати домен сторінки у Settings -> Platforms -> Web App,
   інакше Appwrite відмовить у запитах.

   Поки projectId порожній, сторінки працюють у гостьовому режимі:
   усе зберігається локально, як і раніше. */

window.APPWRITE_CONFIG = {
  endpoint: 'https://fra.cloud.appwrite.io/v1',
  projectId: '6b14634f0004b793941f',
  databaseId: 'kazik',
  tables: {
    saves: 'saves',
    pulls: 'pulls',
  },
}
