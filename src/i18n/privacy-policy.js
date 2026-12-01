// Keep both translations aligned with the extension data flows.
export default {
  "ru": {
    "seoTitle": "Политика конфиденциальности",
    "seoDescription": "Какие данные обрабатывает расширение VKify, зачем они нужны, где хранятся и каким сервисам передаются.",
    "titleTop": "Политика",
    "titleAccent": "конфиденциальности",
    "lastUpdated": "Последнее обновление: 30 ноября 2026",
    "keyLabel": "VKify и ваши данные.",
    "keyText": "Расширение обрабатывает данные страниц и аккаунта VK для выбранных функций и хранит рабочие данные в браузере. Отдельные функции передают данные VK и другим указанным ниже сервисам.",
    "sections": [
      {
        "title": "Область действия и разработчик",
        "content": "Эта политика описывает браузерное расширение VKify и его взаимодействие с сайтом vkify.ru. Разработчик — команда VKify. Политика относится к обработке данных самим продуктом, включая локальную обработку на вашем устройстве. Она не заменяет политики VK, браузера и внешних сервисов."
      },
      {
        "title": "Какие данные обрабатывает расширение",
        "content": "В зависимости от используемых функций VKify читает содержимое страниц VK и VK Видео: идентификаторы, имена и фотографии профилей, списки друзей и сообществ, посты, комментарии, сообщения и вложения, сведения об аудио, видео, фотографиях и документах. Основной способ вызова API со страницы — нативный vkApi.api в вашей открытой сессии VK. В текущей реализации также предусмотрены резервные и фоновые запросы с токеном доступа VK, который может извлекаться из сессии и сохраняться локально вместе с идентификатором аккаунта. Команда VKify не получает этот токен на свой сервер. Расширение сохраняет настройки, пользовательские стили и фоны, заметки, списки скрытых диалогов, фильтры, локальные журналы и статистику, снимки профилей и статусов выбранных пользователей, резервные копии и кэш. При настройке Telegram сохраняются токен вашего бота и данные получателя; для шифрования сообщений — заданные вами параметры и ключевой материал."
      },
      {
        "title": "Для чего используются данные",
        "content": "Данные нужны для изменения оформления и интерфейса VK, фильтрации контента, работы с перепиской и медиа, загрузки и скачивания файлов, заметок, автоматизаций, резервного копирования, статистики и отслеживания выбранных профилей и событий. Токен используется для выполнения запросов к VK от вашего аккаунта. Содержимое сообщений обрабатывается для включённых функций переписки, включая шифрование, сохранение и уведомления. VKify не продаёт пользовательские данные и не использует их для рекламного таргетинга или оценки кредитоспособности. В расширении нет сторонней рекламной аналитики."
      },
      {
        "title": "Передача VK и сайту VKify",
        "content": "Нативные вызовы vkApi.api выполняются в контексте сессии VK; запросы с токеном передают его только VK вместе с параметрами соответствующей операции; загрузка файлов передаёт выбранные файлы VK, скачивание обращается к серверам VK и его CDN. По команде сохранения настроек в документы VK туда загружается файл настроек без исключённых из экспорта учётных данных. На vkify.ru расширение сообщает странице свою версию и разрешённую часть настроек оформления для предпросмотра и применения тем и обоев; токен VK и журналы отслеживания через этот мост не передаются. Это обмен со страницей в браузере, а не резервная копия всех данных на сервере VKify."
      },
      {
        "title": "Другие получатели данных",
        "content": "Поиск текстов песен отправляет исполнителя и название композиции в LRCLIB и Genius. При включённых Telegram-уведомлениях расширение обращается к Telegram Bot API с токеном вашего бота и идентификатором получателя и передаёт выбранные категории событий, которые могут включать имена, идентификаторы, текст сообщений и сведения о вложениях; сохранение настроек в Telegram отправляет файл резервной копии. Пересказ поста передаёт текст и инструкцию выбранному сервису: Google, Яндекс, Perplexity, ChatGPT, Claude или Qwen; в зависимости от способа открытия текст может находиться в URL и истории браузера либо копироваться в буфер обмена для вставки. Поиск по изображению передаёт ссылку на изображение выбранному поисковику (Яндекс, Google Lens, Bing, TinEye, SauceNAO или IQDB). Проверка обновлений обращается к GitHub. Внешние фоны, шрифты и видеоплееры загружаются с выбранных адресов и могут обращаться к Google Fonts, YouTube, Vimeo, Coub, Rutube и VK Видео. Получатели сетевых запросов видят IP-адрес и технические сведения соединения. Их собственные сроки хранения и правила обработки определяются их политиками."
      },
      {
        "title": "Хранение и защита",
        "content": "Рабочие данные хранятся в локальном хранилище расширения (chrome.storage.local), IndexedDB и памяти браузера. Постоянные данные сохраняются до их очистки, замены или удаления расширения; отдельные журналы и кэши могут очищаться или ограничиваться соответствующей функцией. Выгруженные файлы остаются в выбранной папке или внешнем сервисе независимо от удаления расширения. Сетевые обращения к API выполняются по HTTPS. Доступ ограничивается механизмами браузера и разрешениями расширения. Шифрование сообщений защищает только сообщения, к которым оно применено, а не всё хранилище."
      },
      {
        "title": "Управление данными и удаление",
        "content": "Вы можете выключить отдельные функции, удалить заметки, журналы или другие записи там, где доступны соответствующие элементы управления, а также удалить расширение для очистки его локального хранилища. Для просмотра и изменения настроек используйте интерфейс VKify. Для прекращения Telegram-передач отключите уведомления и при необходимости отзовите токен бота; доступ к VK можно отозвать средствами VK. Скачанные файлы и копии в документах VK или Telegram удаляются отдельно пользователем в соответствующем месте. Отключение функции само по себе не удаляет ранее переданные данные у получателя. По вопросам доступа и удаления данных, которые вы сами отправили команде VKify, обращайтесь по контактам ниже."
      },
      {
        "title": "Сайт и обращения в поддержку",
        "content": "При посещении vkify.ru сервер сайта получает IP-адрес и технические параметры HTTP-запроса. На сайте предусмотрены Google Analytics и Яндекс.Метрика: они обрабатывают посещённые страницы, сведения о браузере, идентификаторы cookies и действия на сайте, включая запись взаимодействий Метрикой. Это отдельная обработка посещений сайта, не аналитика переписки в расширении. Форма обратной связи после удаления добровольно отправляет выбранные ответы и введённый текст в Google Forms / Google Sheets для улучшения продукта. Если вы обращаетесь к нам через VK, Telegram или GitHub, команда получает содержание обращения и сведения профиля в этом сервисе для ответа. Не отправляйте пароли и токены. Срок хранения серверных журналов, ответов формы и обращений можно уточнить у команды; точный срок этой политикой не установлен."
      },
      {
        "title": "Контакты и изменения",
        "content": "Вопросы об обработке данных, доступе и удалении направляйте команде VKify: Telegram — https://t.me/VKify; ВКонтакте — https://vk.ru/vkify. При изменении обработки данных мы обновляем эту страницу и дату редакции. Перед использованием внешней функции ознакомьтесь с её раскрытием в интерфейсе и политикой выбранного сервиса."
      }
    ]
  },
  "en": {
    "seoTitle": "Privacy Policy",
    "seoDescription": "What data VKify processes, why it is used, where it is stored and which services receive it.",
    "titleTop": "Privacy",
    "titleAccent": "Policy",
    "lastUpdated": "Last updated: November 30, 2026",
    "keyLabel": "VKify and your data.",
    "keyText": "The extension processes VK page and account data for selected features and stores working data in your browser. Some features transmit data to VK and the other services described below.",
    "sections": [
      {
        "title": "Scope and developer",
        "content": "This policy covers the VKify browser extension and its interaction with vkify.ru. The developer is the VKify team. It covers processing by the product, including processing locally on your device. It does not replace the policies of VK, your browser or external services."
      },
      {
        "title": "Data processed by the extension",
        "content": "Depending on the features used, VKify reads VK and VK Video page content: profile IDs, names and photos, friends and communities, posts, comments, messages and attachments, and audio, video, photo and document information. The primary API path from the page uses native vkApi.api in your open VK session. The current implementation also supports fallback and background requests using a VK access token that may be obtained from the session and stored locally with your account ID. The VKify team does not receive this token on its server. The extension stores settings, custom styles and backgrounds, notes, hidden conversation lists, filters, local logs and statistics, snapshots of selected profiles and online statuses, backups and caches. Telegram configuration includes your bot token and recipient details; message encryption uses the parameters and key material you provide."
      },
      {
        "title": "Purposes of processing",
        "content": "Data enables appearance and interface changes, content filtering, messaging and media features, file uploads and downloads, notes, automation, backups, statistics and monitoring of selected profiles and events. The access token authorizes VK API operations on your account. Message content is processed for enabled messaging features, including encryption, preservation and notifications. VKify does not sell user data or use it for targeted advertising or creditworthiness assessment. The extension contains no third-party advertising analytics."
      },
      {
        "title": "Transfers to VK and the VKify website",
        "content": "Native vkApi.api calls run in the VK session context; token-based requests send the token only to VK along with operation parameters. Uploads send selected files to VK; downloads contact VK and its CDNs. Saving settings to VK documents uploads a settings file with credentials excluded by the export filter. On vkify.ru the extension shares its version and an allowed subset of appearance settings with the page to preview and apply themes and wallpapers; the bridge does not share your VK token or monitoring logs. This is communication with the browser page, not a server backup of all extension data."
      },
      {
        "title": "Other data recipients",
        "content": "Lyrics lookup sends the artist and song title to LRCLIB and Genius. When Telegram notifications are enabled, requests to Telegram Bot API use your bot token and recipient ID and transmit selected event categories, which may include names, IDs, message text and attachment details; saving settings to Telegram sends a backup file. Post summaries transfer post text and instructions to your selected provider: Google, Yandex, Perplexity, ChatGPT, Claude or Qwen. Depending on the opening method, text may appear in a URL and browser history or be copied to the clipboard for pasting. Image search sends the image URL to the selected provider (Yandex, Google Lens, Bing, TinEye, SauceNAO or IQDB). Update checks contact GitHub. External backgrounds, fonts and video players load from selected URLs and may contact Google Fonts, YouTube, Vimeo, Coub, Rutube and VK Video. Network recipients receive your IP address and connection metadata. Their own retention and processing are governed by their respective policies."
      },
      {
        "title": "Storage and security",
        "content": "Working data is stored in extension local storage (chrome.storage.local), IndexedDB and browser memory. Persistent data remains until cleared, replaced or the extension is removed; individual features may limit or clear their logs and caches. Exported files remain in the selected folder or external service independently of uninstalling the extension. API requests use HTTPS. Browser isolation and extension permissions restrict access. Message encryption protects the messages to which it is applied, not the entire storage."
      },
      {
        "title": "Your controls and deletion",
        "content": "You can disable features, remove notes, logs and other records where their controls are available, or uninstall the extension to clear its local storage. Use the VKify interface to view and change settings. Disable Telegram notifications to stop transfers and revoke your bot token if needed; revoke VK access using VK controls. Downloaded files and copies in VK documents or Telegram must be deleted separately in their respective locations. Disabling a feature does not delete data previously sent to a recipient. For access or deletion requests concerning information you sent to the VKify team, use the contacts below."
      },
      {
        "title": "Website and support",
        "content": "When you visit vkify.ru, the website server receives your IP address and technical HTTP request details. The website supports Google Analytics and Yandex Metrica: they process visited pages, browser information, cookie identifiers and website interactions, including Metrica session replay. This is website visit processing, separate from extension messaging. The optional uninstall feedback form sends your selected answers and entered text to Google Forms / Google Sheets to improve the product. If you contact us through VK, Telegram or GitHub, the team receives your message and profile details in that service to respond. Do not send passwords or tokens. Contact the team about retention of server logs, form answers and support correspondence; this policy does not specify an exact period."
      },
      {
        "title": "Contact and changes",
        "content": "Contact the VKify team about data processing, access and deletion: Telegram — https://t.me/VKify; VK — https://vk.ru/vkify. When processing changes, we update this page and its revision date. Before using an external feature, read its disclosure in the interface and the selected provider’s privacy policy."
      }
    ]
  }
}
