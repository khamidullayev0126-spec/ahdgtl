// Tekshir veb-ilovasi: 🆘 «Aldandim», ✈️ Telegram himoyasi, 🎓 «Firibgarni tani».
// Matnlar Android ilovadagi bilan AYNAN bir xil (tekshir-android/.../engine/Help.kt) — tests/yordam.test.js tekshiradi.
window.YORDAM = {
  rescue: {
    uz: [
      { id: "code", icon: "💳", title: "Karta ma'lumoti, SMS kod yoki parolni aytdim", steps: [
        "Darhol bank ilovasida kartani bloklang yoki kartaning orqasidagi bank raqamiga qo'ng'iroq qiling.",
        "Bankka ayting: «Firibgarlarga kod berdim» — shubhali to'lovlarni to'xtatishni so'rang.",
        "Bank ilovasi, Click va Payme parollarini almashtiring.",
        "Yozishmalar, firibgar raqami va yechilgan pullarni skrinshot qiling — bular dalil.",
        "102 ga qo'ng'iroq qiling yoki yaqin ichki ishlar bo'limiga ariza bering.",
        "Yana qo'ng'iroq qilib «pulingizni qaytaramiz» deyishsa — ishonmang. Bu ikkinchi firibgarlik."] },
      { id: "money", icon: "💸", title: "Firibgarga pul o'tkazib yubordim", steps: [
        "Darhol bankingizga (yoki Click/Payme qo'llab-quvvatlash xizmatiga) qo'ng'iroq qilib, o'tkazmani to'xtatishni so'rang. Qancha tez bo'lsa, imkoniyat shuncha katta.",
        "Chekni saqlang: vaqt, summa va qabul qiluvchi karta raqami.",
        "102 ga qo'ng'iroq qiling yoki ichki ishlar bo'limiga chek va skrinshotlar bilan ariza bering.",
        "«Komissiya to'lasangiz, pulingizni qaytaramiz» deganlarga pul bermang — bu yana firibgarlar.",
        "Firibgar raqamini @tekshirbot_bot ga shikoyat sifatida yuboring — boshqalarni ogohlantiradi."] },
      { id: "voice", icon: "🎙", title: "Yaqinim ovozida pul so'rashdi (ovozli xabar yoki qo'ng'iroq)", steps: [
        "Shoshilmang. Firibgarlar AI yordamida yaqiningizning ovozini soxtalashtira oladi — tanish ovoz hali dalil emas.",
        "Pul o'tkazmang. Avval o'sha odamga o'zingiz bilgan eski raqamiga qo'ng'iroq qiling yoki boshqa oila a'zosidan so'rang.",
        "Faqat ikkingiz biladigan savol bering yoki oilaviy «maxfiy so'z»ni so'rang — firibgar javob bera olmaydi.",
        "Oilangiz bilan oldindan maxfiy so'z kelishib oling — aynan shunday holatlar uchun.",
        "Pul o'tkazib yuborgan bo'lsangiz — darhol bankka qo'ng'iroq qiling va 102 ga murojaat qiling."] },
      { id: "apk", icon: "📲", title: "Shubhali ilova (APK) o'rnatdim", steps: [
        "Telefon internetini o'chiring (Wi-Fi va mobil internet).",
        "Ilovani o'chiring: Tekshir → «Yangi ilovalar» uni topib beradi. O'chmasa — Sozlamalar → Xavfsizlik → Qurilma administratorlari → ruxsatni olib tashlang, keyin o'chiring.",
        "Boshqa (toza) telefondan bank, Click va Payme parollarini almashtiring. Bankka qo'ng'iroq qilib, kartalarni vaqtincha bloklang.",
        "Telegram → Sozlamalar → Qurilmalar → «Boshqa barcha seanslarni yakunlash».",
        "Ilova o'chmasa — rasmlarni saqlab, telefonni zavod sozlamalariga qaytaring yoki ustaga murojaat qiling.",
        "Pul yechilgan bo'lsa — 102 ga qo'ng'iroq qiling."] },
      { id: "telegram", icon: "✈️", title: "Telegram akkauntim o'g'irlandi", steps: [
        "Hali kira olsangiz: Sozlamalar → Qurilmalar → «Boshqa barcha seanslarni yakunlash».",
        "Bulutli parolni (ikki bosqichli tasdiqlash) yoqing va tiklash uchun email qo'shing.",
        "Kira olmasangiz — o'z raqamingiz bilan qayta kiring: SMS kod sizga keladi. Parol ham almashtirilgan bo'lsa — rasmiy yordam xizmatiga yozing: telegram.org/support",
        "Yaqinlaringizni ogohlantiring: «Mening nomimdan pul yoki ovoz so'rashsa — ishonmang».",
        "Telegram kodini hech kimga bermang. Telegram xodimlari hech qachon kod so'ramaydi."] }
    ],
    ru: [
      { id: "code", icon: "💳", title: "Сообщил данные карты, SMS-код или пароль", steps: [
        "Сразу заблокируйте карту в приложении банка или позвоните по номеру на обороте карты.",
        "Скажите банку: «Я сообщил код мошенникам» — попросите остановить подозрительные платежи.",
        "Смените пароли от приложения банка, Click и Payme.",
        "Сделайте скриншоты переписки, номера мошенника и списаний — это доказательства.",
        "Позвоните 102 или подайте заявление в ближайший отдел внутренних дел.",
        "Если снова звонят и обещают «вернуть деньги» — не верьте. Это вторая волна мошенничества."] },
      { id: "money", icon: "💸", title: "Перевёл деньги мошеннику", steps: [
        "Немедленно позвоните в свой банк (или в поддержку Click/Payme) и попросите остановить перевод. Чем быстрее — тем больше шансов.",
        "Сохраните чек: время, сумму и номер карты получателя.",
        "Позвоните 102 или подайте заявление в отдел внутренних дел — с чеком и скриншотами.",
        "Не платите тем, кто обещает «вернуть деньги за комиссию» — это снова мошенники.",
        "Отправьте номер мошенника боту @tekshirbot_bot как жалобу — это предупредит других."] },
      { id: "voice", icon: "🎙", title: "Голосом близкого человека просят деньги (голосовое или звонок)", steps: [
        "Не спешите. С помощью ИИ мошенники могут подделать голос близкого — знакомый голос ещё не доказательство.",
        "Не переводите деньги. Сначала позвоните этому человеку на его старый номер или спросите у другого члена семьи.",
        "Задайте вопрос, ответ на который знаете только вы двое, или спросите семейное «секретное слово» — мошенник не ответит.",
        "Заранее договоритесь с семьёй о секретном слове — именно для таких случаев.",
        "Если уже перевели деньги — сразу позвоните в банк и обратитесь в 102."] },
      { id: "apk", icon: "📲", title: "Установил подозрительное приложение (APK)", steps: [
        "Отключите интернет на телефоне (Wi-Fi и мобильные данные).",
        "Удалите приложение: Tekshir → «Новые приложения» поможет его найти. Не удаляется — Настройки → Безопасность → Администраторы устройства → снимите права, затем удалите.",
        "С другого (чистого) телефона смените пароли банка, Click и Payme. Позвоните в банк и временно заблокируйте карты.",
        "Telegram → Настройки → Устройства → «Завершить все другие сеансы».",
        "Если приложение не удаляется — сохраните фото и сбросьте телефон до заводских настроек или обратитесь к мастеру.",
        "Если пропали деньги — звоните 102."] },
      { id: "telegram", icon: "✈️", title: "Украли аккаунт Telegram", steps: [
        "Если ещё можете войти: Настройки → Устройства → «Завершить все другие сеансы».",
        "Включите облачный пароль (двухэтапная аутентификация) и добавьте почту для восстановления.",
        "Если не можете войти — войдите заново по своему номеру: код придёт вам по SMS. Если пароль тоже сменили — напишите в официальную поддержку: telegram.org/support",
        "Предупредите близких: «Если от моего имени просят деньги или голос — не верьте».",
        "Никому не сообщайте код Telegram. Сотрудники Telegram никогда не просят код."] }
    ],
    en: [
      {
        "id": "code",
        "icon": "💳",
        "title": "I gave away my card details, SMS code or password",
        "steps": [
          "Block the card right away in your bank app or call the bank number on the back of the card.",
          "Tell the bank: \"I gave a code to scammers\" — ask them to stop suspicious payments.",
          "Change the passwords of your bank app, Click and Payme.",
          "Take screenshots of the chat, the scammer's number and the charges — this is evidence.",
          "Call 102 or file a report at the nearest police department.",
          "If they call again and promise to \"return your money\" — don't believe them. That's a second scam."
        ]
      },
      {
        "id": "money",
        "icon": "💸",
        "title": "I sent money to a scammer",
        "steps": [
          "Call your bank (or Click/Payme support) immediately and ask them to stop the transfer. The faster, the better the chance.",
          "Keep the receipt: time, amount and the recipient's card number.",
          "Call 102 or file a report at the police department with the receipt and screenshots.",
          "Don't pay anyone who says \"pay a fee and we'll return your money\" — those are scammers again.",
          "Send the scammer's number to @tekshirbot_bot as a report — it will warn others."
        ]
      },
      {
        "id": "voice",
        "icon": "🎙",
        "title": "Someone asked for money in a loved one's voice (voice message or call)",
        "steps": [
          "Don't rush. Scammers can fake a loved one's voice with AI — a familiar voice is not proof.",
          "Don't send money. First call that person on the old number you know, or ask another family member.",
          "Ask a question only the two of you know, or ask for the family \"secret word\" — a scammer can't answer.",
          "Agree on a secret word with your family in advance — exactly for situations like this.",
          "If you already sent money — call the bank right away and contact 102."
        ]
      },
      {
        "id": "apk",
        "icon": "📲",
        "title": "I installed a suspicious app (APK)",
        "steps": [
          "Turn off the phone's internet (Wi-Fi and mobile data).",
          "Delete the app: Tekshir → \"New apps\" will help you find it. If it won't delete — Settings → Security → Device admin apps → remove the permission, then delete it.",
          "From another (clean) phone, change your bank, Click and Payme passwords. Call the bank and block your cards temporarily.",
          "Telegram → Settings → Devices → \"Terminate all other sessions\".",
          "If the app won't delete — save your photos and reset the phone to factory settings, or go to a repair shop.",
          "If money was taken — call 102."
        ]
      },
      {
        "id": "telegram",
        "icon": "✈️",
        "title": "My Telegram account was stolen",
        "steps": [
          "If you can still log in: Settings → Devices → \"Terminate all other sessions\".",
          "Turn on the cloud password (two-step verification) and add a recovery email.",
          "If you can't log in — log in again with your number: the SMS code will come to you. If the password was changed too — write to official support: telegram.org/support",
          "Warn your loved ones: \"If someone asks for money or votes in my name — don't believe it\".",
          "Never give your Telegram code to anyone. Telegram staff never ask for the code."
        ]
      }
    ],
    footer: {
      uz: "Uyalmang — bu har kimning boshiga tushishi mumkin. Yaqinlaringizga ayting: birga harakat qilish osonroq.",
      ru: "Не стыдитесь — такое может случиться с каждым. Расскажите близким: вместе действовать легче.",
      en: "Don't be ashamed — this can happen to anyone. Tell your loved ones: it's easier to act together."
    }
  },

  tg: {
    uz: [
      { id: "tg_2fa", title: "Bulutli parol (ikki bosqichli tasdiqlash) yoqilgan", how: "Sozlamalar → Maxfiylik va xavfsizlik → Ikki bosqichli tasdiqlash. SMS kodni bilib olishsa ham, parolsiz kira olmaydi." },
      { id: "tg_email", title: "Tiklash uchun email qo'shilgan", how: "Bulutli parol bo'limida — «Tiklash emaili». Parolni unutsangiz, shu yordam beradi." },
      { id: "tg_sessions", title: "«Qurilmalar»da begona seans yo'q", how: "Sozlamalar → Qurilmalar. Tanimagan qurilmangiz bo'lsa — «Seansni yakunlash»." },
      { id: "tg_phone", title: "Telefon raqamim begonalarga ko'rinmaydi", how: "Maxfiylik → Telefon raqami → «Kontaktlarim» yoki «Hech kim»." },
      { id: "tg_passcode", title: "Ilovaga kod-parol qo'yilgan", how: "Maxfiylik → Kod-parol. Telefon begona qo'lga tushsa, yozishmalar yopiq qoladi." },
      { id: "tg_code", title: "Telegram kodini hech kimga bermayman", how: "Kod rasmiy «Telegram» akkauntidan keladi. Uni faqat firibgarlar so'raydi — hatto «do'stingiz» yozsa ham." },
      { id: "tg_vote", title: "«Ovoz bering», «Premium sovg'a» saytlariga raqam kiritmayman", how: "Bunday havolalar raqam va kodni so'raydi — va akkauntni o'g'irlaydi. Avval havolani Tekshir'da tekshiring." }
    ],
    ru: [
      { id: "tg_2fa", title: "Облачный пароль включён", how: "Настройки → Конфиденциальность → Двухэтапная аутентификация. Даже если узнают SMS-код, без пароля не войдут." },
      { id: "tg_email", title: "Добавлена почта для восстановления", how: "В разделе облачного пароля — «Почта для восстановления». Поможет, если забудете пароль." },
      { id: "tg_sessions", title: "В «Устройствах» нет чужих сеансов", how: "Настройки → Устройства. Не узнаёте устройство — «Завершить сеанс»." },
      { id: "tg_phone", title: "Номер телефона скрыт от чужих", how: "Конфиденциальность → Номер телефона → «Мои контакты» или «Никто»." },
      { id: "tg_passcode", title: "Код-пароль на приложение", how: "Конфиденциальность → Код-пароль. Если телефон попадёт в чужие руки, переписка закрыта." },
      { id: "tg_code", title: "Никому не сообщаю код Telegram", how: "Код приходит от официального аккаунта «Telegram». Его просят только мошенники — даже если пишет «друг»." },
      { id: "tg_vote", title: "Не ввожу номер на «голосованиях» и «подарках»", how: "Такие ссылки просят номер и код — и забирают аккаунт. Сначала проверьте ссылку в Tekshir." }
    ],
    en: [
      {
        "id": "tg_2fa",
        "title": "Cloud password (two-step verification) is on",
        "how": "Settings → Privacy and Security → Two-Step Verification. Even if they learn the SMS code, they can't log in without the password."
      },
      {
        "id": "tg_email",
        "title": "A recovery email is added",
        "how": "In the cloud password section — \"Recovery email\". It helps if you forget the password."
      },
      {
        "id": "tg_sessions",
        "title": "No unknown sessions in \"Devices\"",
        "how": "Settings → Devices. If you don't recognise a device — \"Terminate session\"."
      },
      {
        "id": "tg_phone",
        "title": "My phone number is hidden from strangers",
        "how": "Privacy → Phone Number → \"My Contacts\" or \"Nobody\"."
      },
      {
        "id": "tg_passcode",
        "title": "The app has a passcode",
        "how": "Privacy → Passcode Lock. If the phone falls into someone else's hands, your chats stay closed."
      },
      {
        "id": "tg_code",
        "title": "I never give my Telegram code to anyone",
        "how": "The code comes from the official \"Telegram\" account. Only scammers ask for it — even if a \"friend\" writes."
      },
      {
        "id": "tg_vote",
        "title": "I don't enter my number on \"vote\" or \"free Premium\" sites",
        "how": "These links ask for your number and code — and steal the account. Check the link in Tekshir first."
      }
    ]
  },

  // 🔳 QR kod eslatmalari (Android HelpTexts bilan bir xil)
  qrNotes: {
    uz: {
      qr_wifi: "📶 Bu Wi-Fi tarmog'i QR kodi. Notanish joydagi tarmoqda bank ilovasiga kirmang.",
      qr_wifi_open: "📶 Parolsiz (ochiq) Wi-Fi tarmog'i. Bunday tarmoqda bank, Click va Payme'ga kirmang — ma'lumotlarni boshqalar ko'rishi mumkin.",
      qr_tel: "📞 QR kod telefon raqamini ochadi. Qo'ng'iroqda bank xodimi deb kod so'rashsa — ishonmang.",
      qr_sms: "✉️ QR kod tayyor SMS yuboradi. Pullik raqamga SMS ketishi mumkin — yuborishdan oldin raqamni tekshiring.",
      qr_geo: "📍 Bu xaritadagi joylashuv. O'zi xavfli emas.",
      qr_http: "🔓 Havola himoyalanmagan (https emas). Bunday saytga karta ma'lumotini kiritmang.",
      qr_wifi_name: "Tarmoq nomi"
    },
    ru: {
      qr_wifi: "📶 Это QR-код сети Wi-Fi. В незнакомом месте не заходите в приложение банка через такую сеть.",
      qr_wifi_open: "📶 Открытая сеть Wi-Fi без пароля. Не заходите в банк, Click и Payme — данные могут увидеть другие.",
      qr_tel: "📞 QR-код открывает номер телефона. Если при звонке «сотрудник банка» просит код — не верьте.",
      qr_sms: "✉️ QR-код отправляет готовое SMS. Оно может уйти на платный номер — проверьте номер перед отправкой.",
      qr_geo: "📍 Это место на карте. Само по себе не опасно.",
      qr_http: "🔓 Ссылка без защиты (не https). Не вводите на таком сайте данные карты.",
      qr_wifi_name: "Название сети"
    },
    en: {
      "qr_wifi": "📶 This is a Wi-Fi network QR code. Don't open your bank app on a network in an unfamiliar place.",
      "qr_wifi_open": "📶 An open Wi-Fi network without a password. Don't log in to your bank, Click or Payme here — others may see your data.",
      "qr_tel": "📞 The QR code opens a phone number. If a \"bank employee\" asks for a code on the call — don't believe them.",
      "qr_sms": "✉️ The QR code sends a ready-made SMS. It may go to a paid number — check the number before sending.",
      "qr_geo": "📍 This is a location on the map. It's not dangerous by itself.",
      "qr_http": "🔓 The link is not protected (not https). Don't enter card details on such a site.",
      "qr_wifi_name": "Network name"
    }
  },

  // scam: true — firibgarlik, false — oddiy xabar. Inglizcha (en, whyEn) — faqat veb-ilovada.
  quiz: [
    { scam: true,
      uz: "Hurmatli mijoz, kartangiz bloklandi. Blokdan chiqarish uchun SMS kodni ayting.",
      ru: "Уважаемый клиент, ваша карта заблокирована. Для разблокировки назовите код из SMS.",
      whyUz: "Bank hech qachon SMS kodni so'ramaydi. Kodni so'rash — eng aniq firibgarlik belgisi.",
      whyRu: "Банк никогда не просит код из SMS. Просьба назвать код — главный признак мошенничества.",
      en: "Dear customer, your card has been blocked. To unblock it, tell us the SMS code.",
      whyEn: "Banks never ask for the SMS code. Asking for the code is the clearest sign of a scam." },
    { scam: false,
      uz: "Ertaga soat 9:00 da ota-onalar majlisi bo'ladi. Sinf rahbari.",
      ru: "Завтра в 9:00 родительское собрание. Классный руководитель.",
      whyUz: "Oddiy xabar: havola yo'q, pul yoki kod so'ralmayapti.",
      whyRu: "Обычное сообщение: нет ссылки, не просят денег или код.",
      en: "Parents' meeting tomorrow at 9:00. Class teacher.",
      whyEn: "A normal message: no link, no request for money or a code." },
    { scam: true,
      uz: "Tabriklaymiz! Siz iPhone 16 yutdingiz. Sovg'ani olish uchun karta raqamingizni yozing: https://yutuq-uz.click",
      ru: "Поздравляем! Вы выиграли iPhone 16. Чтобы получить приз, напишите номер карты: https://yutuq-uz.click",
      whyUz: "Siz qatnashmagan tanlovdagi «yutuq», karta raqami so'rash va notanish sayt — firibgarlik.",
      whyRu: "«Выигрыш» в конкурсе, где вы не участвовали, просьба номера карты и незнакомый сайт — мошенничество.",
      en: "Congratulations! You won an iPhone 16. To get the prize, write your card number: https://yutuq-uz.click",
      whyEn: "A \"prize\" in a contest you never entered, a request for your card number and an unknown site — it's a scam." },
    { scam: true,
      uz: "Salom, bu rasmlarni ko'r 😂 Rasmlar.apk",
      ru: "Привет, посмотри фотки 😂 Foto.apk",
      whyUz: "Rasm hech qachon .apk bo'lmaydi. Bu telefoningizni egallab oladigan zararli ilova.",
      whyRu: "Фото не бывает в формате .apk. Это вредоносное приложение, которое захватит телефон.",
      en: "Hi, look at these photos 😂 Photos.apk",
      whyEn: "Photos are never .apk files. This is a malicious app that takes over your phone." },
    { scam: false,
      uz: "Oyi, darsdan keyin Alining uyiga boraman, soat 6 da qaytaman.",
      ru: "Мама, после уроков зайду к Али, вернусь в 6.",
      whyUz: "Tanish odamdan oddiy xabar — havola, pul yoki kod yo'q.",
      whyRu: "Обычное сообщение от знакомого — без ссылок, денег и кодов.",
      en: "Mom, after school I'm going to Ali's house, I'll be back at 6.",
      whyEn: "A normal message from someone you know — no link, money or code." },
    { scam: true,
      uz: "Iltimos, menga ovoz berib yuboring, tanlovda qatnashyapman: https://ovoz-berish.top",
      ru: "Пожалуйста, проголосуй за меня, я участвую в конкурсе: https://golosovanie.top",
      whyUz: "«Ovoz bering» havolalari Telegram raqam va kodingizni so'rab, akkauntni o'g'irlaydi.",
      whyRu: "Ссылки «проголосуй» просят номер и код Telegram — и крадут аккаунт.",
      en: "Please vote for me, I'm in a contest: https://ovoz-berish.top",
      whyEn: "\"Vote for me\" links ask for your Telegram number and code and steal the account." },
    { scam: true,
      uz: "Pochta: posilkangiz omborda qoldi. Yetkazish uchun 9 900 so'm to'lang: https://uzpost-delivery.com",
      ru: "Почта: ваша посылка на складе. Оплатите доставку 9 900 сум: https://uzpost-delivery.com",
      whyUz: "Soxta pochta sayti — kichik to'lov so'rab, karta ma'lumotingizni o'g'irlaydi.",
      whyRu: "Поддельный сайт почты — просит небольшую оплату и крадёт данные карты.",
      en: "Post office: your parcel is stuck at the warehouse. Pay 9,900 UZS for delivery: https://uzpost-delivery.com",
      whyEn: "A fake post office site — it asks for a small payment and steals your card details." },
    { scam: false,
      uz: "Bugun kechki ovqatga palov qilamiz, non olib kel.",
      ru: "Сегодня на ужин плов, купи хлеба.",
      whyUz: "Oddiy oilaviy xabar.", whyRu: "Обычное семейное сообщение.",
      en: "We're making plov for dinner tonight, bring some bread.",
      whyEn: "A normal family message." },
    { scam: true,
      uz: "Click: hisobingizga 2 500 000 so'm qaytarildi. Pulni olish uchun karta raqamingiz va SMS kodni yuboring.",
      ru: "Click: вам возвращено 2 500 000 сум. Чтобы получить деньги, отправьте номер карты и код из SMS.",
      whyUz: "Pul olish uchun kod kerak emas. Karta raqami va kod so'ralsa — bu firibgar.",
      whyRu: "Чтобы получить деньги, код не нужен. Просят номер карты и код — это мошенник.",
      en: "Click: 2,500,000 UZS has been refunded to your account. To get the money, send your card number and SMS code.",
      whyEn: "You don't need a code to receive money. If they ask for your card number and code — it's a scammer." },
    { scam: false,
      uz: "Futbol mashg'uloti shanba kuni soat 10 da, stadionda.",
      ru: "Тренировка по футболу в субботу в 10:00 на стадионе.",
      whyUz: "Oddiy e'lon — hech narsa so'ralmayapti.", whyRu: "Обычное объявление — ничего не просят.",
      en: "Football practice on Saturday at 10:00 at the stadium.",
      whyEn: "A normal announcement — nothing is being asked." }
  ]
};
