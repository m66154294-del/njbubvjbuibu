import type { ModelMode, UiLang } from '../types/chat';

export interface PromptStarter {
  title: string;
  subtitle: string;
  prompt: string;
}

export interface TranslationDict {
  brand: string;
  newChat: string;
  searchPlaceholder: string;
  noConversations: string;
  noSearchResults: string;
  pinned: string;
  today: string;
  yesterday: string;
  earlier: string;
  pin: string;
  unpin: string;
  rename: string;
  delete: string;
  clearAll: string;
  confirmClearAll: string;
  cancel: string;
  exportChats: string;
  customInstructions: string;
  customInstructionsDesc: string;
  customInstructionsPlaceholder: string;
  save: string;
  lightMode: string;
  darkMode: string;
  switchLangLabel: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  composerPlaceholder: string;
  composerHint: string;
  webSearch: string;
  attachFile: string;
  voiceInput: string;
  listening: string;
  send: string;
  stop: string;
  copy: string;
  copied: string;
  copyCode: string;
  regenerate: string;
  edit: string;
  saveAndSend: string;
  speak: string;
  stopSpeaking: string;
  sourcesTitle: string;
  thinkingLabel: string;
  writingLabel: string;
  untitledChat: string;
  retry: string;
  fileTooLarge: string;
  modes: Record<ModelMode, { label: string; desc: string }>;
  presets: Array<{ label: string; value: string }>;
  starters: PromptStarter[];
}

export const TRANSLATIONS: Record<UiLang, TranslationDict> = {
  ar: {
    brand: 'بيان',
    newChat: 'محادثة جديدة',
    searchPlaceholder: 'ابحث في المحادثات...',
    noConversations: 'لا توجد محادثات محفوظة بعد',
    noSearchResults: 'لا توجد نتائج مطابقة للبحث',
    pinned: 'مثبّتة',
    today: 'اليوم',
    yesterday: 'الأمس',
    earlier: 'سابقاً',
    pin: 'تثبيت',
    unpin: 'إلغاء التثبيت',
    rename: 'إعادة تسمية',
    delete: 'حذف',
    clearAll: 'مسح السجل',
    confirmClearAll: 'تأكيد المسح؟',
    cancel: 'إلغاء',
    exportChats: 'تصدير المحادثات',
    customInstructions: 'تخصيص المساعد',
    customInstructionsDesc:
      'أضف تعليمات دائمة تحدد أسلوب الرد، المجال، أو اللغة المفضلة في جميع محادثاتك الجديدة.',
    customInstructionsPlaceholder:
      'مثال: اشرح المفاهيم التقنية بأسلوب مبسط مع أمثلة عملية باللغة العربية الفصحى...',
    save: 'حفظ',
    lightMode: 'الوضع الفاتح',
    darkMode: 'الوضع الداكن',
    switchLangLabel: 'English',
    welcomeTitle: 'كيف يمكنني مساعدتك اليوم؟',
    welcomeSubtitle:
      'اسألني في البرمجة، الكتابة، الترجمة، تحليل الصور والملفات، أو البحث المباشر على الويب.',
    composerPlaceholder: 'اكتب رسالتك هنا... (Enter للإرسال، Shift+Enter لسطر جديد)',
    composerHint: 'بيان قد يرتكب أخطاءً أحياناً، راجع المعلومات المهمة.',
    webSearch: 'بحث الويب',
    attachFile: 'إرفاق صورة أو ملف',
    voiceInput: 'إملاء صوتي',
    listening: 'جارٍ الاستماع...',
    send: 'إرسال',
    stop: 'إيقاف',
    copy: 'نسخ',
    copied: 'تم النسخ',
    copyCode: 'نسخ الكود',
    regenerate: 'إعادة التوليد',
    edit: 'تعديل',
    saveAndSend: 'حفظ وإرسال',
    speak: 'استماع',
    stopSpeaking: 'إيقاف الصوت',
    sourcesTitle: 'المصادر',
    thinkingLabel: 'جارٍ التفكير...',
    writingLabel: 'يكتب الرد...',
    untitledChat: 'محادثة جديدة',
    retry: 'إعادة المحاولة',
    fileTooLarge: 'حجم الملف كبير جداً (الحد الأقصى 8 ميجابايت).',
    modes: {
      fast: { label: 'سريع', desc: 'إجابات فورية للأسئلة اليومية' },
      balanced: { label: 'متوازن', desc: 'توازن ممتاز بين الدقة والسرعة' },
      deep: { label: 'تفكير عميق', desc: 'تحليل أعمق للبرمجة والمسائل المعقدة' },
    },
    presets: [
      {
        label: 'مهندس برمجيات',
        value: 'أجب بصفتك مهندس برمجيات أول. قدّم حلولاً نظيفة وقابلة للتطوير مع شرح مختصر لأهم القرارات الهندسية.',
      },
      {
        label: 'محرر عربي محترف',
        value: 'التزم باللغة العربية الفصحى السليمة والبليغة الخالية من الأخطاء الإملائية والنحوية، مع تنسيق فقرات مريح للعين.',
      },
      {
        label: 'شرح مبسّط',
        value: 'اشرح أي مفهوم معقد بطريقة تعليمية مبسطة تناسب المبتدئين مع ضرب أمثلة من الحياة اليومية.',
      },
      {
        label: 'ملخّص تنفيذي',
        value: 'اجعل ردودك مركزة ومختصرة في نقاط واضحة وقابلة للتنفيذ مباشرة دون إطالة.',
      },
    ],
    starters: [
      {
        title: 'كتابة وتصحيح الأكواد',
        subtitle: 'بناء دالة أو مراجعة كود TypeScript و Python',
        prompt: 'اكتب لي دالة TypeScript ذكية للتحقق من صحة البريد الإلكتروني وكلمة المرور القوية مع شرح كل قاعدة.',
      },
      {
        title: 'صياغة وتحرير احترافي',
        subtitle: 'بريد إلكتروني رسمي أو محتوى تسويقي جذاب',
        prompt: 'ساعدني في صياغة بريد إلكتروني احترافي لتقديم عرض تعاون تقني لشركة ناشئة، بأسلوب مقنع ومختصر.',
      },
      {
        title: 'تلخيص وتنظيم الأفكار',
        subtitle: 'تحويل موضوع معقد إلى خطة عمل واضحة',
        prompt: 'أريد خطة عملية من 5 خطوات لتعلم تطوير تطبيقات الويب الحديثة من الصفر خلال 3 أشهر.',
      },
      {
        title: 'عصف ذهني ومقارنات',
        subtitle: 'مقارنة تقنيات أو ابتكار أفكار مشاريع',
        prompt: 'قارن في جدول واضح بين React و Next.js من حيث الأداء، SEO، وسهولة التعلم لمشروع متجر إلكتروني.',
      },
    ],
  },
  en: {
    brand: 'Bayan',
    newChat: 'New Chat',
    searchPlaceholder: 'Search conversations...',
    noConversations: 'No saved conversations yet',
    noSearchResults: 'No matching conversations found',
    pinned: 'Pinned',
    today: 'Today',
    yesterday: 'Yesterday',
    earlier: 'Earlier',
    pin: 'Pin',
    unpin: 'Unpin',
    rename: 'Rename',
    delete: 'Delete',
    clearAll: 'Clear History',
    confirmClearAll: 'Confirm Clear?',
    cancel: 'Cancel',
    exportChats: 'Export Chats',
    customInstructions: 'Custom Instructions',
    customInstructionsDesc:
      'Set persistent instructions for tone, expertise, or preferred format across your conversations.',
    customInstructionsPlaceholder:
      'Example: Explain technical concepts concisely with practical TypeScript examples...',
    save: 'Save',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    switchLangLabel: 'العربية',
    welcomeTitle: 'How can I help you today?',
    welcomeSubtitle:
      'Ask about coding, writing, translation, analyzing images & files, or searching the live web.',
    composerPlaceholder: 'Message Bayan... (Enter to send, Shift+Enter for new line)',
    composerHint: 'AI responses may occasionally contain inaccuracies. Verify important facts.',
    webSearch: 'Web Search',
    attachFile: 'Attach image or file',
    voiceInput: 'Voice dictate',
    listening: 'Listening...',
    send: 'Send',
    stop: 'Stop',
    copy: 'Copy',
    copied: 'Copied',
    copyCode: 'Copy code',
    regenerate: 'Regenerate',
    edit: 'Edit',
    saveAndSend: 'Save & Send',
    speak: 'Read aloud',
    stopSpeaking: 'Stop audio',
    sourcesTitle: 'Sources',
    thinkingLabel: 'Thinking...',
    writingLabel: 'Writing...',
    untitledChat: 'New Chat',
    retry: 'Retry',
    fileTooLarge: 'File is too large (max 8 MB).',
    modes: {
      fast: { label: 'Fast', desc: 'Instant responses for everyday tasks' },
      balanced: { label: 'Balanced', desc: 'Best mix of speed and accuracy' },
      deep: { label: 'Deep Think', desc: 'Thorough reasoning for code & logic' },
    },
    presets: [
      {
        label: 'Software Architect',
        value: 'Respond as a senior software engineer. Provide clean, maintainable code and concise architectural trade-offs.',
      },
      {
        label: 'Clear Editor',
        value: 'Write with crisp, natural prose, clear structure, and zero filler.',
      },
      {
        label: 'Patient Tutor',
        value: 'Break down complex ideas step by step using intuitive everyday analogies.',
      },
      {
        label: 'Executive Brief',
        value: 'Keep answers concise, structured in bullet points, and directly actionable.',
      },
    ],
    starters: [
      {
        title: 'Write & Debug Code',
        subtitle: 'Clean TypeScript, Python, or SQL solutions',
        prompt: 'Write a clean TypeScript utility for debouncing async search requests with cancellation support.',
      },
      {
        title: 'Draft & Polish Writing',
        subtitle: 'Professional emails, proposals, or copy',
        prompt: 'Help me draft a concise, persuasive partnership outreach email for a SaaS product launch.',
      },
      {
        title: 'Structured Study Plan',
        subtitle: 'Break big goals into actionable steps',
        prompt: 'Create a practical 4-week roadmap to master modern SQL indexing and query optimization.',
      },
      {
        title: 'Compare Options',
        subtitle: 'Side-by-side technical or product analysis',
        prompt: 'Compare PostgreSQL and MongoDB in a structured table for a real-time analytics dashboard.',
      },
    ],
  },
};
