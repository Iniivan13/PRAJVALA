/**
 * Terjemahan manual untuk istilah inti yang dipakai komponen React.
 *
 * Kamus DOM hasil terjemahan mesin tidak dipakai untuk label pendek karena
 * konteksnya mudah salah (mis. "Lanjut" diterjemahkan "Carry on"). Entri di
 * sini selalu menang atas kamus mesin.
 */
type Translation = {
  en: string;
  ko: string;
  ru: string;
};

export const MANUAL_TRANSLATIONS: Record<string, Translation> = {
  // Navigasi dan kerangka halaman
  "Menyinari Setiap {highlight} Anggaran Publik.": {
    en: "Shining a light on every {highlight} of the public budget.",
    ko: "모든 공공 예산의 {highlight}를 비춥니다.",
    ru: "Проливаем свет на каждую {highlight} публичного бюджета.",
  },
  Beranda: { en: "Home", ko: "홈", ru: "Главная" },
  Anggaran: { en: "Budget", ko: "예산", ru: "Бюджет" },
  Proyek: { en: "Projects", ko: "프로젝트", ru: "Проекты" },
  Laporan: { en: "Reports", ko: "제보", ru: "Отчёты" },
  Informasi: { en: "Information", ko: "정보", ru: "Информация" },
  Lainnya: { en: "More", ko: "더보기", ru: "Ещё" },
  Masuk: { en: "Sign in", ko: "로그인", ru: "Войти" },
  Daftar: { en: "Sign up", ko: "회원가입", ru: "Регистрация" },
  "Akun saya": { en: "My account", ko: "내 계정", ru: "Мой аккаунт" },
  "Laporan saya": { en: "My reports", ko: "내 제보", ru: "Мои отчёты" },
  "Tur fitur": { en: "Feature tour", ko: "기능 둘러보기", ru: "Обзор функций" },
  Tur: { en: "Tour", ko: "투어", ru: "Тур" },
  "Tur fitur interaktif": {
    en: "Interactive feature tour",
    ko: "대화형 기능 둘러보기",
    ru: "Интерактивный обзор функций",
  },
  "Keluar dari akun": {
    en: "Sign out",
    ko: "로그아웃",
    ru: "Выйти из аккаунта",
  },
  "Panel admin": {
    en: "Admin panel",
    ko: "관리자 패널",
    ru: "Панель администратора",
  },
  "Panel daerah": {
    en: "Regional panel",
    ko: "지역 패널",
    ru: "Региональная панель",
  },
  "Menu akun": { en: "Account menu", ko: "계정 메뉴", ru: "Меню аккаунта" },
  "Menu akun warga": {
    en: "Citizen account menu",
    ko: "시민 계정 메뉴",
    ru: "Меню аккаунта гражданина",
  },
  "Menu lainnya": { en: "More menu", ko: "더보기 메뉴", ru: "Меню «Ещё»" },
  "Navigasi utama": {
    en: "Main navigation",
    ko: "기본 내비게이션",
    ru: "Основная навигация",
  },
  "Navigasi bawah": {
    en: "Bottom navigation",
    ko: "하단 내비게이션",
    ru: "Нижняя навигация",
  },
  "Jelajahi PRAJVALA": {
    en: "Explore PRAJVALA",
    ko: "PRAJVALA 둘러보기",
    ru: "Исследуйте PRAJVALA",
  },
  Wilayah: { en: "Region", ko: "지역", ru: "Регион" },
  "Wilayah pantau": {
    en: "Monitored region",
    ko: "모니터링 지역",
    ru: "Отслеживаемый регион",
  },
  "Tutup menu": { en: "Close menu", ko: "메뉴 닫기", ru: "Закрыть меню" },
  "Tutup menu lainnya": {
    en: "Close more menu",
    ko: "더보기 메뉴 닫기",
    ru: "Закрыть меню «Ещё»",
  },
  "PRAJVALA — kembali ke beranda": {
    en: "PRAJVALA — back to home",
    ko: "PRAJVALA — 홈으로 돌아가기",
    ru: "PRAJVALA — вернуться на главную",
  },
  "Lewati ke konten utama": {
    en: "Skip to main content",
    ko: "본문으로 건너뛰기",
    ru: "Перейти к основному содержимому",
  },
  // Asisten PRAJVALA
  "Tanya PRAJVALA": {
    en: "Ask PRAJVALA",
    ko: "PRAJVALA에게 묻기",
    ru: "Спросить PRAJVALA",
  },
  "Asisten PRAJVALA": {
    en: "PRAJVALA assistant",
    ko: "PRAJVALA 도우미",
    ru: "Помощник PRAJVALA",
  },
  "Buka asisten PRAJVALA": {
    en: "Open the PRAJVALA assistant",
    ko: "PRAJVALA 도우미 열기",
    ru: "Открыть помощника PRAJVALA",
  },
  "Tutup asisten PRAJVALA": {
    en: "Close the PRAJVALA assistant",
    ko: "PRAJVALA 도우미 닫기",
    ru: "Закрыть помощника PRAJVALA",
  },
  "Hapus percakapan": {
    en: "Clear conversation",
    ko: "대화 지우기",
    ru: "Очистить переписку",
  },
  "Percakapan dengan asisten": {
    en: "Conversation with the assistant",
    ko: "도우미와의 대화",
    ru: "Беседа с помощником",
  },
  "Tanya apa saja tentang PRAJVALA.": {
    en: "Ask anything about PRAJVALA.",
    ko: "PRAJVALA에 대해 무엇이든 물어보세요.",
    ru: "Спросите что угодно о PRAJVALA.",
  },
  "Asisten ini menjelaskan fitur, mode data, wilayah, anggaran demo, proyek, laporan warga, fiskal, dan privasi.":
    {
      en: "This assistant explains features, data modes, regions, demonstration budgets, projects, citizen reports, fiscal data, and privacy.",
      ko: "이 도우미는 기능, 데이터 모드, 지역, 데모 예산, 프로젝트, 시민 제보, 재정 데이터, 개인정보를 설명합니다.",
      ru: "Этот помощник объясняет функции, режимы данных, регионы, демонстрационные бюджеты, проекты, отчёты жителей, фискальные данные и конфиденциальность.",
    },
  "Coba tanyakan": {
    en: "Try asking",
    ko: "이렇게 물어보세요",
    ru: "Попробуйте спросить",
  },
  "Asisten sedang menulis…": {
    en: "The assistant is writing…",
    ko: "도우미가 작성 중입니다…",
    ru: "Помощник печатает…",
  },
  Anda: { en: "You", ko: "나", ru: "Вы" },
  Asisten: { en: "Assistant", ko: "도우미", ru: "Помощник" },
  "Tulis pertanyaan tentang PRAJVALA": {
    en: "Write a question about PRAJVALA",
    ko: "PRAJVALA에 대해 질문을 작성하세요",
    ru: "Напишите вопрос о PRAJVALA",
  },
  "Tulis pertanyaan tentang PRAJVALA…": {
    en: "Write a question about PRAJVALA…",
    ko: "PRAJVALA에 대해 질문을 작성하세요…",
    ru: "Напишите вопрос о PRAJVALA…",
  },
  "Kirim pesan": {
    en: "Send message",
    ko: "메시지 보내기",
    ru: "Отправить сообщение",
  },
  "Jawaban AI dapat keliru. Data demo bukan temuan resmi. Jangan kirim data pribadi.":
    {
      en: "AI answers can be wrong. Demo data is not an official finding. Do not send personal data.",
      ko: "AI 답변은 틀릴 수 있습니다. 데모 데이터는 공식 조사 결과가 아닙니다. 개인정보를 보내지 마세요.",
      ru: "Ответы ИИ могут ошибаться. Демонстрационные данные не являются официальным выводом. Не отправляйте личные данные.",
    },
  "Cara data diproses": {
    en: "How data is processed",
    ko: "데이터 처리 방식",
    ru: "Как обрабатываются данные",
  },
  "Apa itu PRAJVALA?": {
    en: "What is PRAJVALA?",
    ko: "PRAJVALA란 무엇인가요?",
    ru: "Что такое PRAJVALA?",
  },
  "Mode Resmi vs Demo": {
    en: "Official vs Demo mode",
    ko: "공식 모드와 데모 모드 비교",
    ru: "Официальный режим и демо",
  },
  "Cara mengirim laporan": {
    en: "How to submit a report",
    ko: "제보 보내는 방법",
    ru: "Как отправить отчёт",
  },
  "Siapa pembuat PRAJVALA?": {
    en: "Who created PRAJVALA?",
    ko: "PRAJVALA는 누가 만들었나요?",
    ru: "Кто создал PRAJVALA?",
  },
  "Apa bedanya mode Resmi dan Demo?": {
    en: "What is the difference between Official and Demo mode?",
    ko: "공식 모드와 데모 모드는 어떻게 다른가요?",
    ru: "Чем отличаются режимы «Официальный» и «Демо»?",
  },
  "Bagaimana cara mengirim laporan?": {
    en: "How do I submit a report?",
    ko: "제보는 어떻게 보내나요?",
    ru: "Как отправить отчёт?",
  },
  "Bagaimana cara membaca status proyek?": {
    en: "How do I read project status?",
    ko: "프로젝트 상태는 어떻게 읽나요?",
    ru: "Как читать статус проекта?",
  },
  "Mode Demonstrasi": {
    en: "Demonstration mode",
    ko: "데모 모드",
    ru: "Демонстрационный режим",
  },
  "Mode Resmi": {
    en: "Official mode",
    ko: "공식 모드",
    ru: "Официальный режим",
  },
  "Semua Wilayah": {
    en: "All regions",
    ko: "전체 지역",
    ru: "Все регионы",
  },
  "Monitor fiskal": {
    en: "Fiscal monitor",
    ko: "재정 모니터",
    ru: "Фискальный монитор",
  },
  "Dokumen publik": {
    en: "Public documents",
    ko: "공개 문서",
    ru: "Публичные документы",
  },
  "Write Up": { en: "Write-ups", ko: "라이트업", ru: "Статьи" },
  "Jurnal & panduan": {
    en: "Journal & guides",
    ko: "저널 및 가이드",
    ru: "Журнал и руководства",
  },
  "Pertanyaan umum": {
    en: "Common questions",
    ko: "자주 묻는 질문",
    ru: "Частые вопросы",
  },
  "6 jawaban singkat": {
    en: "6 quick answers",
    ko: "6개의 간단한 답변",
    ru: "6 коротких ответов",
  },
  Glosarium: { en: "Glossary", ko: "용어집", ru: "Глоссарий" },
  "Istilah anggaran": {
    en: "Budget terms",
    ko: "예산 용어",
    ru: "Бюджетные термины",
  },
  "Profil & kontribusi": {
    en: "Profile & contributions",
    ko: "프로필 및 기여",
    ru: "Профиль и вклад",
  },
  "Moderasi, pengguna & bukti": {
    en: "Moderation, users & evidence",
    ko: "검토, 사용자 및 증거",
    ru: "Модерация, пользователи и доказательства",
  },
  "Moderasi wilayah tugas": {
    en: "Assigned-region moderation",
    ko: "담당 지역 검토",
    ru: "Модерация закреплённого региона",
  },

  // Mode data
  "Mode tampilan data": {
    en: "Data display mode",
    ko: "데이터 표시 모드",
    ru: "Режим отображения данных",
  },
  Resmi: { en: "Official", ko: "공식", ru: "Официальный" },
  Demo: { en: "Demo", ko: "데모", ru: "Демо" },
  "Mode Demonstrasi aktif — proyek, RAB, dan dokumen di halaman ini adalah contoh, bukan temuan resmi.":
    {
      en: "Demo Mode is active — the projects, budgets, and documents on this page are examples, not official findings.",
      ko: "데모 모드가 활성화되어 있습니다. 이 페이지의 프로젝트, 예산 및 문서는 예시이며 공식 결과가 아닙니다.",
      ru: "Активен демонстрационный режим — проекты, сметы и документы на этой странице являются примерами, а не официальными выводами.",
    },
  "Kembali ke Mode Resmi": {
    en: "Back to Official Mode",
    ko: "공식 모드로 돌아가기",
    ru: "Вернуться в официальный режим",
  },
  "Lihat Mode Demonstrasi": {
    en: "View Demo Mode",
    ko: "데모 모드 보기",
    ru: "Открыть демонстрационный режим",
  },
  "Data ini hanya tersedia dalam Mode Demonstrasi": {
    en: "This data is only available in Demo Mode",
    ko: "이 데이터는 데모 모드에서만 제공됩니다",
    ru: "Эти данные доступны только в демонстрационном режиме",
  },
  "Mode Resmi hanya menampilkan data resmi dan laporan warga. Aktifkan mode demonstrasi untuk melihat contoh proyek, RAB, dan dokumen.":
    {
      en: "Official Mode only shows official data and citizen reports. Enable demo mode to view sample projects, budgets, and documents.",
      ko: "공식 모드에는 공식 데이터와 시민 제보만 표시됩니다. 데모 모드를 활성화하면 예시 프로젝트, 예산 및 문서를 볼 수 있습니다.",
      ru: "Официальный режим показывает только официальные данные и отчёты граждан. Включите демонстрационный режим, чтобы увидеть примеры проектов, смет и документов.",
    },

  // Tur fitur
  "Buka tur fitur PRAJVALA": {
    en: "Open the PRAJVALA feature tour",
    ko: "PRAJVALA 기능 둘러보기 열기",
    ru: "Открыть обзор функций PRAJVALA",
  },
  "Tutup tur fitur": {
    en: "Close feature tour",
    ko: "기능 둘러보기 닫기",
    ru: "Закрыть обзор функций",
  },
  "Mulai tur dari awal": {
    en: "Restart the feature tour",
    ko: "기능 둘러보기 다시 시작",
    ru: "Начать обзор заново",
  },
  "Mulai dari awal": {
    en: "Start over",
    ko: "처음부터",
    ru: "Начать сначала",
  },
  "Sembunyikan ikon tur fitur": {
    en: "Hide the feature tour icon",
    ko: "기능 둘러보기 아이콘 숨기기",
    ru: "Скрыть значок обзора функций",
  },
  "Sembunyikan ikon tur": {
    en: "Hide tour icon",
    ko: "투어 아이콘 숨기기",
    ru: "Скрыть значок тура",
  },
  "Tampilkan ikon TUR setiap membuka situs": {
    en: "Show the TOUR icon every time you open the site",
    ko: "사이트를 열 때마다 TOUR 아이콘 표시",
    ru: "Показывать значок ТУРА при каждом открытии сайта",
  },
  "Jangan tampilkan ikon TUR setiap membuka situs": {
    en: "Don't show the TOUR icon when I open the site",
    ko: "사이트를 열 때 TOUR 아이콘을 표시하지 않음",
    ru: "Не показывать значок ТУРА при открытии сайта",
  },
  "Centang jika tidak ingin ikon mengambang muncul. Tur tetap bisa dibuka dari menu akun, menu Lainnya, atau tautan footer.":
    {
      en: "Check this if you don't want the floating icon to appear. You can still open the tour from the account menu, the More menu, or the footer link.",
      ko: "떠 있는 아이콘이 표시되지 않기를 원하면 선택하세요. 투어는 계정 메뉴, 더보기 메뉴 또는 바닥글 링크에서 계속 열 수 있습니다.",
      ru: "Отметьте, если не хотите, чтобы плавающий значок отображался. Тур по-прежнему можно открыть из меню аккаунта, меню «Ещё» или по ссылке в нижнем колонтитуле.",
    },
  "Mulai ulang tur": {
    en: "Restart tour",
    ko: "투어 다시 시작",
    ru: "Начать тур заново",
  },
  "Panduan bisa dibuka lagi kapan saja": {
    en: "Guide can be reopened anytime",
    ko: "가이드는 언제든지 다시 열 수 있습니다",
    ru: "Руководство можно открыть снова в любое время",
  },
  "Langkah sebelumnya": {
    en: "Previous step",
    ko: "이전 단계",
    ru: "Предыдущий шаг",
  },
  Kembali: { en: "Back", ko: "이전", ru: "Назад" },
  Lanjut: { en: "Next", ko: "다음", ru: "Далее" },
  Selesai: { en: "Finish", ko: "완료", ru: "Готово" },
  Langkah: { en: "Step", ko: "단계", ru: "Шаг" },
  Mulai: { en: "Start", ko: "시작", ru: "Начало" },
  Navigasi: { en: "Navigation", ko: "탐색", ru: "Навигация" },
  "Sumber data": {
    en: "Data source",
    ko: "데이터 출처",
    ru: "Источник данных",
  },
  "Akun warga": {
    en: "Citizen account",
    ko: "시민 계정",
    ru: "Аккаунт гражданина",
  },
  "Laporan warga": {
    en: "Citizen reports",
    ko: "시민 제보",
    ru: "Отчёты граждан",
  },
  "Tur selesai — atur ikon TUR": {
    en: "Tour complete — set the TOUR icon",
    ko: "투어 완료 — TOUR 아이콘 설정",
    ru: "Тур завершён — настройте значок ТУРА",
  },

  // Form autentikasi
  "Lupa kata sandi?": {
    en: "Forgot password?",
    ko: "비밀번호를 잊으셨나요?",
    ru: "Забыли пароль?",
  },
  "Atur ulang kata sandi": {
    en: "Reset password",
    ko: "비밀번호 재설정",
    ru: "Сброс пароля",
  },
  "Masukkan email akun Anda. Kami akan mengirim tautan untuk membuat kata sandi baru.": {
    en: "Enter your account email. We will send a link to create a new password.",
    ko: "계정 이메일을 입력하세요. 새 비밀번호를 만들 수 있는 링크를 보내드립니다.",
    ru: "Введите email аккаунта. Мы отправим ссылку для создания нового пароля.",
  },
  "Kirim tautan atur ulang": {
    en: "Send reset link",
    ko: "재설정 링크 보내기",
    ru: "Отправить ссылку для сброса",
  },
  "Mengirim tautan…": {
    en: "Sending link…",
    ko: "링크 보내는 중…",
    ru: "Отправка ссылки…",
  },
  "Kembali ke masuk": {
    en: "Back to sign in",
    ko: "로그인으로 돌아가기",
    ru: "Вернуться ко входу",
  },
  "Tautan atur ulang belum dapat dikirim.": {
    en: "The reset link could not be sent.",
    ko: "재설정 링크를 보낼 수 없습니다.",
    ru: "Не удалось отправить ссылку для сброса.",
  },
  "Tautan atur ulang sudah dikirim. Periksa email Anda.": {
    en: "The reset link has been sent. Check your email.",
    ko: "재설정 링크를 보냈습니다. 이메일을 확인하세요.",
    ru: "Ссылка для сброса отправлена. Проверьте почту.",
  },
  "Alamat email": {
    en: "Email address",
    ko: "이메일 주소",
    ru: "Адрес электронной почты",
  },
  "Kata sandi": { en: "Password", ko: "비밀번호", ru: "Пароль" },
  "Verifikasi kata sandi": {
    en: "Confirm password",
    ko: "비밀번호 확인",
    ru: "Подтвердите пароль",
  },
  "Nama lengkap atau inisial": {
    en: "Full name or initials",
    ko: "이름 또는 이니셜",
    ru: "Полное имя или инициалы",
  },
  "Masuk ke akun": {
    en: "Sign in to account",
    ko: "계정에 로그인",
    ru: "Войти в аккаунт",
  },
  "Buat akun warga": {
    en: "Create citizen account",
    ko: "시민 계정 만들기",
    ru: "Создать аккаунт гражданина",
  },
  "Membuat akun…": {
    en: "Creating account…",
    ko: "계정 생성 중…",
    ru: "Создание аккаунта…",
  },
  "Memeriksa akun…": {
    en: "Checking account…",
    ko: "계정 확인 중…",
    ru: "Проверка аккаунта…",
  },
  "Sembunyikan kata sandi": {
    en: "Hide password",
    ko: "비밀번호 숨기기",
    ru: "Скрыть пароль",
  },
  "Tampilkan kata sandi": {
    en: "Show password",
    ko: "비밀번호 표시",
    ru: "Показать пароль",
  },
  "Masukkan kata sandi": {
    en: "Enter your password",
    ko: "비밀번호를 입력하세요",
    ru: "Введите пароль",
  },
  "Minimal 8 karakter, huruf & angka": {
    en: "At least 8 characters, letters & numbers",
    ko: "8자 이상, 문자와 숫자",
    ru: "Минимум 8 символов, буквы и цифры",
  },
  "Ulangi kata sandi": {
    en: "Repeat password",
    ko: "비밀번호 다시 입력",
    ru: "Повторите пароль",
  },
  "Contoh: Rina Kusuma": {
    en: "Example: Rina Kusuma",
    ko: "예: Rina Kusuma",
    ru: "Например: Rina Kusuma",
  },
  "Ditampilkan sebagai “Rina K.” pada laporan publik.": {
    en: "Shown as “Rina K.” in public reports.",
    ko: "공개 제보에서는 “Rina K.”로 표시됩니다.",
    ru: "В публичных отчётах отображается как «Rina K.».",
  },
  "Wilayah pantau utama": {
    en: "Primary monitoring region",
    ko: "주요 모니터링 지역",
    ru: "Основной регион мониторинга",
  },
  "Data di beranda dan dashboard akan mengikuti pilihan ini.": {
    en: "Data on the home page and dashboard will follow this choice.",
    ko: "홈과 대시보드의 데이터가 이 선택을 따릅니다.",
    ru: "Данные на главной странице и панели будут соответствовать этому выбору.",
  },
  "Kekuatan kata sandi": {
    en: "Password strength",
    ko: "비밀번호 강도",
    ru: "Надёжность пароля",
  },
  Kuat: { en: "Strong", ko: "강함", ru: "Надёжный" },
  Cukup: { en: "Fair", ko: "보통", ru: "Средний" },
  Lemah: { en: "Weak", ko: "약함", ru: "Слабый" },
  "Kata sandi sudah cocok.": {
    en: "Passwords match.",
    ko: "비밀번호가 일치합니다.",
    ru: "Пароли совпадают.",
  },
  "Kata sandi belum sama.": {
    en: "Passwords don't match.",
    ko: "비밀번호가 일치하지 않습니다.",
    ru: "Пароли не совпадают.",
  },
  "Belum punya akun?": {
    en: "Don't have an account?",
    ko: "계정이 없으신가요?",
    ru: "Нет аккаунта?",
  },
  "Sudah punya akun?": {
    en: "Already have an account?",
    ko: "이미 계정이 있으신가요?",
    ru: "Уже есть аккаунт?",
  },
  "Daftar gratis": {
    en: "Sign up free",
    ko: "무료로 가입",
    ru: "Зарегистрироваться бесплатно",
  },
  "Masuk di sini": {
    en: "Sign in here",
    ko: "여기에서 로그인",
    ru: "Войти здесь",
  },
  "Centang persetujuan agar kami dapat menyimpan akun Anda.": {
    en: "Check the consent box so we can save your account.",
    ko: "계정을 저장할 수 있도록 동의란을 선택하세요.",
    ru: "Отметьте согласие, чтобы мы могли сохранить ваш аккаунт.",
  },
  "Kata sandi dan verifikasi kata sandi belum sama.": {
    en: "Password and confirmation do not match.",
    ko: "비밀번호와 비밀번호 확인이 일치하지 않습니다.",
    ru: "Пароль и подтверждение не совпадают.",
  },

  // Captcha matematika
  "Verifikasi matematika": {
    en: "Math check",
    ko: "수학 확인",
    ru: "Математическая проверка",
  },
  Jawaban: { en: "Answer", ko: "답", ru: "Ответ" },
  "Tulis hasilnya di sini": {
    en: "Type the result here",
    ko: "결과를 입력하세요",
    ru: "Введите результат",
  },
  "Isi jawaban matematika dulu, ya.": {
    en: "Please answer the math question first.",
    ko: "먼저 수학 문제의 답을 입력하세요.",
    ru: "Сначала ответьте на математический вопрос.",
  },
  "Jawaban belum tepat. Soal baru sudah disiapkan.": {
    en: "That isn't right. A new question is ready.",
    ko: "답이 맞지 않습니다. 새 문제가 준비되었습니다.",
    ru: "Неверно. Новый вопрос готов.",
  },
  "Berapa {a} + {b}?": {
    en: "What is {a} + {b}?",
    ko: "{a} + {b}는 얼마인가요?",
    ru: "Сколько будет {a} + {b}?",
  },
  "Berapa {a} − {b}?": {
    en: "What is {a} − {b}?",
    ko: "{a} − {b}는 얼마인가요?",
    ru: "Сколько будет {a} − {b}?",
  },

  // Notifikasi login/logout
  "Anda berhasil login": {
    en: "You're signed in",
    ko: "로그인되었습니다",
    ru: "Вы вошли в аккаунт",
  },
  "Selamat datang kembali di PRAJVALA.": {
    en: "Welcome back to PRAJVALA.",
    ko: "PRAJVALA에 다시 오신 것을 환영합니다.",
    ru: "С возвращением в PRAJVALA.",
  },
  "Anda telah logout": {
    en: "You've been signed out",
    ko: "로그아웃되었습니다",
    ru: "Вы вышли из аккаунта",
  },
  "Sesi Anda sudah diakhiri dengan aman.": {
    en: "Your session has ended safely.",
    ko: "세션이 안전하게 종료되었습니다.",
    ru: "Сессия безопасно завершена.",
  },
  "Akun berhasil dibuat": {
    en: "Account created",
    ko: "계정이 생성되었습니다",
    ru: "Аккаунт создан",
  },
  "Akun Anda siap digunakan.": {
    en: "Your account is ready to use.",
    ko: "계정을 사용할 준비가 되었습니다.",
    ru: "Ваш аккаунт готов к использованию.",
  },

  // Pengalih bahasa
  Bahasa: { en: "Language", ko: "언어", ru: "Язык" },
  "Ganti bahasa": {
    en: "Change language",
    ko: "언어 변경",
    ru: "Сменить язык",
  },
  "Pilih bahasa": {
    en: "Choose language",
    ko: "언어 선택",
    ru: "Выберите язык",
  },
  "Pilih bahasa antarmuka": {
    en: "Choose interface language",
    ko: "인터페이스 언어 선택",
    ru: "Выберите язык интерфейса",
  },
  "Apakah kamu yakin untuk merubah bahasa?": {
    en: "Are you sure you want to change the language?",
    ko: "언어를 변경하시겠습니까?",
    ru: "Вы уверены, что хотите сменить язык?",
  },
  "Seluruh antarmuka akan berubah ke {language}. Pilihan ini tersimpan di peramban Anda.":
    {
      en: "The entire interface will switch to {language}. This choice is saved in your browser.",
      ko: "전체 인터페이스가 {language}(으)로 변경됩니다. 이 선택은 브라우저에 저장됩니다.",
      ru: "Весь интерфейс переключится на {language}. Выбор сохранится в браузере.",
    },
  "Ya, ganti bahasa": {
    en: "Yes, change language",
    ko: "예, 변경합니다",
    ru: "Да, сменить язык",
  },
  Batal: { en: "Cancel", ko: "취소", ru: "Отмена" },
  "Bahasa berhasil diubah ke {language}.": {
    en: "Language changed to {language}.",
    ko: "언어가 {language}(으)로 변경되었습니다.",
    ru: "Язык изменён на {language}.",
  },
  "Bahasa Indonesia": {
    en: "Indonesian",
    ko: "인도네시아어",
    ru: "Индонезийский",
  },
  English: { en: "English", ko: "영어", ru: "Английский" },
  한국어: { en: "Korean", ko: "한국어", ru: "Корейский" },
  Русский: { en: "Russian", ko: "러시아어", ru: "Русский" },
  Tutup: { en: "Close", ko: "닫기", ru: "Закрыть" },
};

export function manualDictionary(locale: "en" | "ko" | "ru"): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [source, translation] of Object.entries(MANUAL_TRANSLATIONS)) {
    out[source] = translation[locale];
  }
  return out;
}