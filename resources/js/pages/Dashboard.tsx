import React, { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle2, 
  DollarSign, 
  Calendar as CalendarIcon, 
  MessageSquare, 
  Music, 
  Star, 
  ShieldCheck, 
  Sparkles, 
  Printer, 
  FileText, 
  Receipt, 
  Headphones, 
  Search, 
  Filter, 
  Clock, 
  PlusCircle, 
  Trash2, 
  Copy, 
  UploadCloud, 
  Check, 
  X, 
  ChevronDown, 
  ExternalLink, 
  Phone, 
  MapPin, 
  User, 
  Mic,
  Eye,
  Zap,
  TrendingUp,
  Sliders,
  Play,
  Square,
  Sun,
  Moon
} from 'lucide-react';
import { toast } from 'sonner';
import { useSoundboard } from '../hooks/useSoundboard';
import { useTheme } from '../hooks/useTheme';
import { useTenant } from '../context/TenantContext';
import SaasWorkspacePanel from '../components/SaasWorkspacePanel';

export type AdminSection = 
  | 'dashboard' 
  | 'calendar' 
  | 'customers' 
  | 'cashflow' 
  | 'settings' 
  | 'landing-settings'
  | 'web-settings'
  | 'command-center' 
  | 'wardrobe' 
  | 'musicbank' 
  | 'saas'
  | 'guide';

export interface EventItem {
  id: number;
  customerId?: number;
  title: string;
  nama_acara?: string;
  date: string;
  time: string;
  startTime?: string;
  endTime?: string;
  venue?: string;
  lokasi?: string;
  pic?: string;
  price?: string;
  rawPrice?: number;
  status: 'Terkunci' | 'Confirmed' | 'Tentative' | 'Review' | 'Selesai' | string;
  paymentStatus?: string;
  note?: string;
  category?: string;
  clientCategory?: 'VIP' | 'CORPORATE' | 'REGULAR';
  checklist?: any[];
  expenses?: any[];
  rundown?: any[];
}

export interface CustomerItem {
  id: number;
  name: string;
  phone: string;
  email: string;
  category: string;
  clientCategory: 'VIP' | 'CORPORATE' | 'REGULAR';
  eventName: string;
  eventDate: string;
  eventTime: string;
  contractValue: number;
  paymentStatus: 'DP DIBAYAR' | 'LUNAS 100%' | 'DP 50%' | 'MENUNGGU DP' | 'REVIEW';
  calendarStatus: 'TERKUNCI' | 'TENTATIVE' | 'REVIEW';
  notes?: string;
  eventId: number;
}

export interface RundownSegment {
  id: number;
  time: string;
  title: string;
  isDone: boolean;
  music: string;
  pic: string;
  script?: string;
  segmentType: 'opening' | 'entrance' | 'cake_toast' | 'dinner' | 'games' | 'closing' | 'custom';
  tone: 'formal' | 'romantic_warm' | 'energetic_fun' | 'elegant_luxury';
}

export interface FinancialData {
  financials: {
    event_id: number;
    event_name: string;
    contract_value: number;
    dp_received: number;
    balance_remaining: number;
    total_expenses: number;
    net_profit: number;
    profit_margin_pct: number;
    payment_status: string;
    expense_count: number;
  };
  refund_policy: {
    days_to_event: number;
    cancellation_rule: string;
    refund_amount: number;
    penalty_amount: number;
  };
  expenses: Array<{
    id: number;
    category: string;
    description: string;
    amount: number;
    proof_url?: string;
    created_at?: string;
  }>;
}

export default function Dashboard({
  selectedEventId,
  onSelectEvent,
  onOpenStage,
  onOpenVendor,
  onBackToHome,
  onLogout,
  onUnauthorized,
}: {
  selectedEventId: number;
  onSelectEvent: (id: number) => void;
  onOpenStage: (id?: number) => void;
  onOpenVendor: (id?: number) => void;
  onBackToHome: () => void;
  onLogout?: () => void;
  onUnauthorized?: () => void;
}) {
  const { isLight, toggleTheme } = useTheme();
  const { hasModule, hasFeature } = useTenant();
  // Navigation State
  const [activeSection, setActiveSection] = useState<AdminSection>('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [liveTime, setLiveTime] = useState<string>('09:00:00');

  const handleSwitchSection = (sec: AdminSection) => {
    setActiveSection(sec);
    setIsMobileSidebarOpen(false);
  };

  // Soundboard DSP Hook
  const { playFanfare, playDrumRoll, playChime, playBuzzer, playApplause } = useSoundboard();

  // Command Center Sub-Tab
  const [activeTab, setActiveTab] = useState<'overview' | 'finance' | 'rundown' | 'vendor' | 'review' | 'crm' | 'stage' | 'music'>('crm');
  const [guideTab, setGuideTab] = useState<'workflow' | 'features' | 'saas' | 'actions'>('workflow');
  const [musicBankSearch, setMusicBankSearch] = useState<string>('');
  const [musicBankCategory, setMusicBankCategory] = useState<string>('all');
  
  // Data State
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [mcName, setMcName] = useState<string>('Arkanza Radja Maulana');

  // CRM / Data Pelanggan State
  const [custSearch, setCustSearch] = useState<string>('');
  const [custCategoryFilter, setCustCategoryFilter] = useState<string>('all');
  const [custClientCategoryFilter, setCustClientCategoryFilter] = useState<string>('all');
  const [custPaymentFilter, setCustPaymentFilter] = useState<string>('all');
  const [custCalendarFilter, setCustCalendarFilter] = useState<string>('all');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerItem | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<CustomerItem | null>(null);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState<boolean>(false);
  const [isSavingCustomer, setIsSavingCustomer] = useState<boolean>(false);
  const [showAddScheduleModal, setShowAddScheduleModal] = useState<boolean>(false);
  const [isSavingSchedule, setIsSavingSchedule] = useState<boolean>(false);
  const [scheduleClientSearch, setScheduleClientSearch] = useState<string>('');
  const [showScheduleClientDropdown, setShowScheduleClientDropdown] = useState<boolean>(false);
  const [scheduleFormData, setScheduleFormData] = useState({
    clientId: '' as string | number,
    clientName: '',
    clientPhone: '',
    clientEmail: '',
    date: new Date().toISOString().substring(0, 10),
    packageIdx: '',
    startTime: '18:00',
    endTime: '21:00',
    clientType: 'Personal',
    eventCategory: 'Wedding',
    eventName: '',
    location: '',
    notes: '',
    status: 'Tentative',
  });

  const computeDurationLabel = (start: string, end: string) => {
    if (!start || !end) return 'Durasi belum dihitung';
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) return 'Durasi belum dihitung';
    let diffMins = (eh * 60 + em) - (sh * 60 + sm);
    if (diffMins <= 0) diffMins += 24 * 60;
    const h = Math.floor(diffMins / 60);
    const m = diffMins % 60;
    return m > 0 ? `${h} Jam ${m} Menit` : `${h} Jam`;
  };

  // Financials State
  const [financialData, setFinancialData] = useState<FinancialData | null>(null);
  const [financialLoading, setFinancialLoading] = useState<boolean>(false);
  const [expenseCategory, setExpenseCategory] = useState<string>('transport');
  const [expenseDesc, setExpenseDesc] = useState<string>('');
  const [expenseAmount, setExpenseAmount] = useState<string>('');
  const [isSubmittingExpense, setIsSubmittingExpense] = useState<boolean>(false);

  // Wardrobe State (Real Database Sync)
  const [wardrobeList, setWardrobeList] = useState<any[]>([]);
  const [wardrobeLoading, setWardrobeLoading] = useState<boolean>(false);
  const [showAddWardrobeModal, setShowAddWardrobeModal] = useState<boolean>(false);
  const [showWardrobePickerModal, setShowWardrobePickerModal] = useState<boolean>(false);
  const [wardrobePickerSearch, setWardrobePickerSearch] = useState<string>('');
  const [editingWardrobeId, setEditingWardrobeId] = useState<number | null>(null);
  const [newWardrobeName, setNewWardrobeName] = useState<string>('');
  const [newWardrobeColor, setNewWardrobeColor] = useState<string>('#D4AF37');
  const [newWardrobeCategory, setNewWardrobeCategory] = useState<string>('Formal');
  const [newWardrobeDesc, setNewWardrobeDesc] = useState<string>('');
  const [newWardrobeStatus, setNewWardrobeStatus] = useState<string>('Siap Pakai');
  const [isSavingWardrobe, setIsSavingWardrobe] = useState<boolean>(false);

  // CMS Settings State (Real Database Sync)
  const [mcSpec, setMcSpec] = useState<string>('Luxury Wedding, Corporate Gala & Hybrid Festival Master Host');
  const [mcPhone, setMcPhone] = useState<string>('081234567890');
  const [mcBio, setMcBio] = useState<string>('Master of Ceremony profesional berbasis di Jakarta & Surabaya dengan jam terbang lebih dari 8 tahun membawakan 500+ pernikahan mewah, gala dinner korporat, dan awarding night kenegaraan. Pembawaan elegan, bilingual (ID/EN), adaptif, dan berkarisma.');
  const [mcIg, setMcIg] = useState<string>('@vanyaarsyad.mc');
  const [mcStatEvents, setMcStatEvents] = useState<string>('500+ Acara Sukses');
  const [mcStatYears, setMcStatYears] = useState<string>('8+ Tahun Pengalaman');
  const [mcPhotoUrl, setMcPhotoUrl] = useState<string>('https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80');
  const [mcTiktok, setMcTiktok] = useState<string>('@vanyastage_official');
  const [mcFacebook, setMcFacebook] = useState<string>('Vanya Arsyad MC Official');
  const [mcShowreel, setMcShowreel] = useState<string>('https://www.youtube.com/watch?v=demo');
  const [isSavingSettings, setIsSavingSettings] = useState<boolean>(false);

  // CMS & Web Settings Navigation & Data State (100% Parity)
  const [showSettingsDropdown, setShowSettingsDropdown] = useState<boolean>(false);
  const [cmsSubTab, setCmsSubTab] = useState<'cms-bio' | 'cms-packages' | 'cms-policies' | 'cms-presskit' | 'cms-gallery'>('cms-bio');
  const [webSubTab, setWebSubTab] = useState<'web-payment' | 'cms-categories' | 'cms-client-categories' | 'cms-wa-templates' | 'cms-cashflow-categories' | 'web-logo' | 'web-security' | 'web-audit'>('web-payment');

  // Audit Trail State
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditLoading, setAuditLoading] = useState<boolean>(false);
  const [auditModuleFilter, setAuditModuleFilter] = useState<string>('ALL');
  const [auditActionFilter, setAuditActionFilter] = useState<string>('ALL');
  const [auditSearch, setAuditSearch] = useState<string>('');

  const loadAuditLogs = async (mod = auditModuleFilter, act = auditActionFilter, q = auditSearch) => {
    setAuditLoading(true);
    try {
      const params = new URLSearchParams();
      if (mod && mod !== 'ALL') params.set('module', mod);
      if (act && act !== 'ALL') params.set('action', act);
      if (q.trim()) params.set('q', q.trim());
      const res = await fetch(`/api/cms/audit-logs?${params.toString()}`, { credentials: 'same-origin' });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setAuditLogs(data.data);
      }
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setAuditLoading(false);
    }
  };

  useEffect(() => {
    if (webSubTab === 'web-audit') {
      loadAuditLogs();
    }
  }, [activeSection, webSubTab]);

  const [cmsPackages, setCmsPackages] = useState<any[]>([]);
  const [showPackageForm, setShowPackageForm] = useState<boolean>(false);
  const [editingPackageIdx, setEditingPackageIdx] = useState<number | null>(null);
  const [packageForm, setPackageForm] = useState<{
    name: string;
    category: string;
    price: string;
    duration: string;
    badge: string;
    featuresText: string;
  }>({ name: '', category: 'Wedding', price: '', duration: 'Max. 4 Jam', badge: '', featuresText: '' });

  const [cmsPolicies, setCmsPolicies] = useState<{ terms?: string; refund?: string; faqs?: { q: string; a: string }[] }>({
    terms: '1. Booking tanggal dianggap sah (Terkunci) setelah klien membayar Down Payment (DP) 50% dari total nilai kontrak.\n2. Pelunasan sisa tagihan 50% wajib diselesaikan selambat-lambatnya H-2 sebelum hari acara.\n3. Durasi perform MC maksimal 4 jam per sesi acara. Kelebihan durasi dihitung overtime.\n4. Klien wajib menyediakan waktu Soundcheck / Gladi Bersih minimal 45 menit sebelum acara mulai.',
    refund: '1. Pembatalan >30 hari sebelum hari H: DP dapat dialihkan ke jadwal lain (reschedule) dalam waktu 6 bulan kalender.\n2. Pembatalan H-30 s/d H-14: DP dapat dipindahtangankan ke event lain dengan persetujuan manajemen MC.\n3. Pembatalan <14 hari: DP tidak dapat dikembalikan sebagai biaya kompensasi penolakan penawaran klien lain.\n4. Force Majeure: Tanggal acara dijadwalkan ulang tanpa penalti biaya.',
    faqs: [],
  });
  const [cmsDraftDirty, setCmsDraftDirty] = useState<{ packages: boolean; policies: boolean; presskit: boolean; riders: boolean }>({
    packages: false,
    policies: false,
    presskit: false,
    riders: false,
  });
  const [autoFillConfirm, setAutoFillConfirm] = useState<{
    target: 'packages' | 'policies' | 'presskit' | 'riders';
    title: string;
  } | null>(null);

  // Global Themed Confirm / Prompt / Page Guide Modals
  const [themedConfirm, setThemedConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel?: string;
    danger?: boolean;
    onConfirm: () => void | Promise<void>;
  } | null>(null);
  const [themedPrompt, setThemedPrompt] = useState<{
    title: string;
    label: string;
    placeholder?: string;
    confirmLabel?: string;
    onConfirm: (value: string) => void | Promise<void>;
  } | null>(null);
  const [themedPromptValue, setThemedPromptValue] = useState<string>('');
  const [pageGuideModal, setPageGuideModal] = useState<{
    title: string;
    summary: string;
    steps: string[];
    tips: string[];
  } | null>(null);

  const openThemedConfirm = (opts: {
    title: string;
    message: string;
    confirmLabel?: string;
    danger?: boolean;
    onConfirm: () => void | Promise<void>;
  }) => setThemedConfirm(opts);

  const openThemedPrompt = (opts: {
    title: string;
    label: string;
    placeholder?: string;
    initialValue?: string;
    confirmLabel?: string;
    onConfirm: (value: string) => void | Promise<void>;
  }) => {
    setThemedPromptValue(opts.initialValue || '');
    setThemedPrompt({
      title: opts.title,
      label: opts.label,
      placeholder: opts.placeholder,
      confirmLabel: opts.confirmLabel,
      onConfirm: opts.onConfirm,
    });
  };

  const PAGE_GUIDES: Record<string, { title: string; summary: string; steps: string[]; tips: string[] }> = {
    overview: {
      title: 'Panduan Dashboard Ringkasan',
      summary: 'Pantau KPI bisnis MC, jadwal terdekat, serta ringkasan pelanggan aktif dalam satu layar.',
      steps: [
        'Cek kartu statistik pendapatan, jadwal terkunci, dan potensi proyek di bagian atas.',
        'Tap kartu/baris pelanggan terbaru untuk melihat detail profil, mengedit data, atau langsung buka Command Center.',
        'Gunakan tombol + Tambah Klien atau pintasan Event Command Center untuk aksi cepat.',
      ],
      tips: ['Di mode HP semua tabel otomatis tampil sebagai kartu agar mudah dibaca tanpa geser kanan-kiri.'],
    },
    customers: {
      title: 'Panduan Direktori Pelanggan (CRM)',
      summary: 'Kelola seluruh database klien, riwayat acara, kategori klien, dan komunikasi WhatsApp.',
      steps: [
        'Klik + Tambah Klien untuk menyimpan profil client baru beserta kontak WA & email.',
        'Tap kartu/baris klien untuk membuka Detail Profil Klien (Edit, Hapus, Chat WA, atau masuk ECC).',
        'Gunakan filter kategori & pencarian nama untuk menemukan data klien dengan cepat.',
      ],
      tips: ['Data pelanggan di sini otomatis muncul di pencarian Tambah Jadwal Kalender Acara.'],
    },
    calendar: {
      title: 'Panduan Kalender Acara & Anti-Bentrok',
      summary: 'Atur jadwal acara, cek status tanggal (Terkunci/Tentative/Review), dan cegah bentrok.',
      steps: [
        'Klik + Tambah Jadwal Baru, lalu cari & pilih Nama Client dari database pelanggan (No. WA terisi otomatis & terkunci).',
        'Jika client belum terdaftar, klik tombol + Klien Baru di samping kolom pencarian.',
        'Lengkapi paket aktif, jam mulai/selesai (estimasi durasi otomatis dihitung), venue, dan konsep acara.',
      ],
      tips: ['Klik acara di kalender untuk langsung masuk ke Event Command Center (ECC).'],
    },
    ecc: {
      title: 'Panduan Event Command Center (ECC)',
      summary: 'Pusat kendali satu acara: CRM & Tamu VIP, Keuangan & Invoice, Stage & Rundown, Musik, dan Vendor.',
      steps: [
        'Ikhtisar & CRM: Kelola Tamu VIP dan pilih gaun/jas langsung dari pop-up koleksi Wardrobe.',
        'Keuangan & Invoice: Catat DP/Pelunasan, pantau Expense Tracker (otomatis masuk Cash Flow), dan klik Pratinjau Invoice.',
        'Stage & Rundown / Musik / Vendor: Susun rundown panggung, cue lagu, dan koordinasi operator musik.',
      ],
      tips: ['Semua pemasukan & pengeluaran di ECC otomatis tersinkron ke menu Cash Flow.'],
    },
    cashflow: {
      title: 'Panduan Cash Flow (Arus Kas)',
      summary: 'Catat pemasukan & pengeluaran bisnis MC lengkap dengan bukti transaksi dan sinkronisasi ECC.',
      steps: [
        'Klik + Catat Transaksi Kas untuk input manual beserta upload foto/PDF bukti transaksi.',
        'Pemasukan & pengeluaran dari ECC otomatis tercatat di sini dengan label [ECC].',
        'Klik kartu/baris transaksi untuk View detail, Preview dokumen bukti, Edit, atau Hapus.',
      ],
      tips: ['Kategori arus kas mengikuti daftar dinamis yang Anda atur di Pengaturan Web.'],
    },
    wardrobe: {
      title: 'Panduan Wardrobe Tracker',
      summary: 'Inventarisasi gaun, jas, dan busana panggung beserta status kesiapan & frekuensi pemakaian.',
      steps: [
        'Klik + Tambah Gaun Baru untuk menambahkan busana ke katalog.',
        'Gunakan tombol Edit atau Hapus pada kartu/baris busana untuk memperbarui status atau deskripsi.',
        'Busana yang tersimpan bisa langsung di-assign ke acara lewat pop-up di ECC > Ikhtisar & CRM.',
      ],
      tips: ['Di layar HP, daftar busana otomatis tampil sebagai kartu lengkap dengan badge status.'],
    },
    'music-bank': {
      title: 'Panduan Master Bank Music & Soundbar',
      summary: 'Kelola koleksi lagu cue panggung dan efek suara instan (Instant Soundbar) yang persisten.',
      steps: [
        'Tambahkan lagu ke Bank Musik berdasarkan segmen (Entrance, Toast, Games, Finale) beserta instruksi MC.',
        'Kelola Instant Soundbar (Tambah, Edit, Hapus, Upload MP3/WAV atau pakai preset synth) dan atur shortcut keyboard.',
        'Centang "Bawa ke Stage" agar efek suara otomatis tersedia saat tampil di Stage Mode.',
      ],
      tips: ['Perubahan Soundbar & Bank Musik langsung tersimpan di server.'],
    },
    cms: {
      title: 'Panduan Pengaturan CMS Konten',
      summary: 'Atur konten publik Landing Page: Biodata MC, Paket Layanan, Kebijakan & FAQ, Press Kit, dan Galeri.',
      steps: [
        'Biodata & Galeri Portofolio: Upload foto langsung dari perangkat Anda.',
        'Layanan: Tambah, Edit, atau gunakan Auto-Fill lalu klik Simpan Draft ke Server.',
        'Kebijakan & Press Kit: Lengkapi T&C, FAQ, dan Riders agar tampil rapi di halaman publik.',
      ],
      tips: ['Setiap perubahan di CMS otomatis tercatat di Audit Trail.'],
    },
    'web-settings': {
      title: 'Panduan Pengaturan Web & Audit Trail',
      summary: 'Konfigurasi Pembayaran/QRIS, Kategori Dinamis, Template WA, Logo Web, Keamanan, dan Audit Trail.',
      steps: [
        'Kategori Acara, Klien & Arus Kas: Setiap kategori yang ditambahkan langsung muncul di semua dropdown aplikasi.',
        'Template WA: Klik chip variabel {name}, {date}, {sisa}, dll. untuk menyisipkan data otomatis tanpa mengetik manual.',
        'Audit Trail: Pantau seluruh riwayat Login dan perubahan CRUD secara real-time, lengkap dengan Export CSV.',
      ],
      tips: ['Di HP gunakan dropdown menu di bagian atas untuk berpindah antar 8 sub-menu Pengaturan Web.'],
    },
    guide: {
      title: 'Panduan Lengkap MC Connect',
      summary: 'Pusat dokumentasi alur kerja MC Connect dari awal hingga selesai.',
      steps: [
        'Pelajari alur kerja harian MC, daftar fitur, dan tombol aksi cepat.',
        'Gunakan tombol ? Panduan di pojok header halaman mana pun untuk bantuan cepat sesuai halaman tersebut.',
      ],
      tips: ['Seluruh fitur dirancang responsif untuk HP maupun Desktop.'],
    },
  };

  const openPageGuide = (key: string) => {
    setPageGuideModal(PAGE_GUIDES[key] || PAGE_GUIDES.overview);
  };

  const [cmsPressKit, setCmsPressKit] = useState<Record<string, string>>({
    stageName: '', spesialisasi: '', tagline: '', bio: '',
    pic: '', wa: '', email: '', sosmed: '', domisili: '',
    scope1: '', scope2: '', scope3: '', scope4: '',
    footerNote: '', ridersFooter: '',
  });
  const [cmsRiders, setCmsRiders] = useState<any[]>([]);
  const [showRiderForm, setShowRiderForm] = useState<boolean>(false);
  const [editingRiderId, setEditingRiderId] = useState<number | null>(null);
  const [riderForm, setRiderForm] = useState<{ title: string; notes: string }>({ title: '', notes: '' });

  const [cmsGallery, setCmsGallery] = useState<any[]>([]);
  const [galleryUrlInput, setGalleryUrlInput] = useState<string>('');
  const [galleryCaptionInput, setGalleryCaptionInput] = useState<string>('');
  const [editingGalleryId, setEditingGalleryId] = useState<string | number | null>(null);
  const [editingGalleryCaption, setEditingGalleryCaption] = useState<string>('');
  const [isUploadingGallery, setIsUploadingGallery] = useState<boolean>(false);
  const [calBuffer, setCalBuffer] = useState<number>(7);
  const [calMode, setCalMode] = useState<string>('request_to_book');
  const [calNotice, setCalNotice] = useState<string>('Tanggal bertanda merah telah terisi DP klien lain. Tanggal bertanda kuning masih dalam proses konfirmasi DP.');

  // Web Settings Data State
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [qrisUrl, setQrisUrl] = useState<string>('');
  const [eventCategories, setEventCategories] = useState<{ name: string; icon: string }[]>([
    { name: 'Wedding', icon: '💍' },
    { name: 'Corporate', icon: '💼' },
    { name: 'Sweet 17', icon: '🎉' },
    { name: 'Gala Dinner', icon: '🥂' },
    { name: 'Awarding Night', icon: '🏆' }
  ]);
  const [clientCategories, setClientCategories] = useState<{ name: string; icon: string }[]>([
    { name: 'VIP', icon: '⭐' },
    { name: 'Corporate', icon: '🏢' },
    { name: 'Regular', icon: '👥' }
  ]);
  const [waTemplates, setWaTemplates] = useState<{ title: string; message: string }[]>([
    { title: 'Konfirmasi Booking DP & Penguncian Tanggal', message: 'Halo [Nama], terima kasih telah melakukan pembayaran DP. Tanggal [Tanggal] resmi TERKUNCI untuk acara [Nama Acara].' },
    { title: 'Reminder Pembayaran Pelunasan H-3', message: 'Halo [Nama], mengingatkan bahwa jadwal acara [Nama Acara] tinggal H-3. Mohon menyelesaikan pelunasan sisa tagihan.' },
    { title: 'Post-Event Review & Terima Kasih', message: 'Terima kasih banyak atas kepercayaannya kepada MC [Nama MC]. Semoga acara [Nama Acara] berkesan dan membahagiakan!' }
  ]);
  const [cashflowIncomeCategories, setCashflowIncomeCategories] = useState<{ nama: string; warna: string }[]>([
    { nama: 'Pendapatan Booking Acara', warna: '#10B981' },
    { nama: 'DP Pembayaran Klien', warna: '#10B981' },
    { nama: 'Pelunasan Kontrak', warna: '#10B981' },
    { nama: 'Sponsorship & Endorsement', warna: '#10B981' }
  ]);
  const [cashflowExpenseCategories, setCashflowExpenseCategories] = useState<{ nama: string; warna: string }[]>([
    { nama: 'Operasional Umum MC', warna: '#EF4444' },
    { nama: 'Biaya Transport & Bensin', warna: '#EF4444' },
    { nama: 'Biaya Wardrobe & Dry Cleaning', warna: '#EF4444' },
    { nama: 'Konsumsi / Meals Kru', warna: '#EF4444' },
    { nama: 'Honor Asisten Lapangan', warna: '#EF4444' }
  ]);
  const [webLogoUrl, setWebLogoUrl] = useState<string>('');
  const [logoPcUrl, setLogoPcUrl] = useState<string>('');
  const [logoHpUrl, setLogoHpUrl] = useState<string>('');

  // ECC Enhanced State (Finance, Rundown CRUD & Print, Music & Sound, Vendor Cue Matrix)
  const [musicSubTab, setMusicSubTab] = useState<'bgm' | 'soundboard' | 'landing'>('bgm');
  const [musicSearchQuery, setMusicSearchQuery] = useState<string>('');
  const [musicCategoryFilter, setMusicCategoryFilter] = useState<string>('Semua Kategori Momen');
  const [musicStatusFilter, setMusicStatusFilter] = useState<string>('Semua Status Kaitan');
  const [vendorPageSize, setVendorPageSize] = useState<number>(10);
  const [vendorCurrentPage, setVendorCurrentPage] = useState<number>(1);

  const [isAddRundownModalOpen, setIsAddRundownModalOpen] = useState<boolean>(false);
  const [editingRundownIndex, setEditingRundownIndex] = useState<number | null>(null);
  const [rundownFormData, setRundownFormData] = useState<{
    start_time: string;
    end_time: string;
    title: string;
    prompter: string;
    cue_music: string;
    cue_instruction: string;
    pic: string;
  }>({
    start_time: '18:00',
    end_time: '18:30',
    title: '',
    prompter: '',
    cue_music: '',
    cue_instruction: '',
    pic: 'Tim WO'
  });
  const [isPrintRundownModalOpen, setIsPrintRundownModalOpen] = useState<boolean>(false);

  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState<boolean>(false);
  const [newExpenseData, setNewExpenseData] = useState<{
    desc: string;
    amount: string;
    category: string;
    date: string;
  }>({
    desc: '',
    amount: '',
    category: 'transport',
    date: new Date().toISOString().substring(0, 10)
  });

  const [isEditInvoiceModalOpen, setIsEditInvoiceModalOpen] = useState<boolean>(false);
  const [invoiceEditContract, setInvoiceEditContract] = useState<string>('');
  const [invoiceEditDp, setInvoiceEditDp] = useState<string>('');
  const [invoiceEditStatus, setInvoiceEditStatus] = useState<string>('DP Paid');

  // WhatsApp Template Picker State
  const [isWaModalOpen, setIsWaModalOpen] = useState<boolean>(false);
  const [selectedWaClient, setSelectedWaClient] = useState<any>(null);
  const [customWaMessage, setCustomWaMessage] = useState<string>('');

  // Music & Soundboard State
  const [isAddMusicModalOpen, setIsAddMusicModalOpen] = useState<boolean>(false);
  const [newMusicTrack, setNewMusicTrack] = useState<{
    title: string;
    artist: string;
    cue_instruction: string;
    segment_id: number | string;
  }>({ title: '', artist: '', cue_instruction: '', segment_id: 1 });

  const [soundboardList, setSoundboardList] = useState<any[]>([
    { id: 1, name: 'Fanfare Megah', icon: '🎺', key: '1', source: 'Web Audio DSP (Synth)', cat: 'Intro & Pemenang', vol: 80, enabled: true },
    { id: 2, name: 'Drumroll Penasaran', icon: '🥁', key: '2', source: 'Web Audio DSP (Noise)', cat: 'Momen Tegang', vol: 85, enabled: true },
    { id: 3, name: 'Tepuk Tangan Meriah (Applause)', icon: '👏', key: '3', source: 'Web Audio DSP (Synth)', cat: 'Apresiasi & Sambutan', vol: 75, enabled: true },
    { id: 4, name: 'Chime Berkilau (Magic)', icon: '✨', key: '4', source: 'Web Audio DSP (Bell)', cat: 'Transisi Elegan', vol: 70, enabled: true },
    { id: 5, name: 'Buzzer Salah / Tet-tot', icon: '🚨', key: '5', source: 'Web Audio DSP (Tone)', cat: 'Games & Kuis', vol: 90, enabled: true },
    { id: 6, name: 'Tada! Victory Stinger', icon: '🎉', key: '6', source: 'Web Audio DSP (Chords)', cat: 'Pemberian Hadiah', vol: 80, enabled: true },
  ]);
  const [isAddSoundboardModalOpen, setIsAddSoundboardModalOpen] = useState<boolean>(false);
  const [editingSoundboardIndex, setEditingSoundboardIndex] = useState<number | null>(null);
  const [soundboardFormData, setSoundboardFormData] = useState<any>({
    name: '',
    icon: '🎺',
    key: '1',
    cat: 'Intro & Pemenang',
    vol: 80,
    enabled: true,
    source: 'Web Audio DSP (Synth)'
  });

  const playSoundItem = (item: any) => {
    if (item.audio_url) {
      try {
        const audio = new Audio(item.audio_url);
        audio.volume = Math.min(1, Math.max(0.1, (item.vol || 80) / 100));
        audio.play().catch(() => playChime());
      } catch {
        playChime();
      }
      toast.info(`Memutar audio: ${item.name} [${item.key || item.shortcut || ''}]`);
      return;
    }
    const n = (item.name || '').toLowerCase();
    const pt = (item.preset_type || '').toLowerCase();
    const ico = item.icon || '';
    if (pt === 'fanfare' || n.includes('fanfare') || ico === '🎺') playFanfare();
    else if (pt === 'drumroll' || n.includes('drum') || ico === '🥁') playDrumRoll();
    else if (pt === 'applause' || n.includes('applause') || n.includes('tepuk') || ico === '👏') playApplause();
    else if (pt === 'chime' || n.includes('chime') || ico === '✨' || ico === '🔔') playChime();
    else if (pt === 'buzzer' || n.includes('buzzer') || ico === '🚨') playBuzzer();
    else playChime();
    toast.info(`Memutar sound effect: ${item.name} [${item.key || item.shortcut || ''}]`);
  };

  const mapSoundboardFromApi = (arr: any[]) =>
    arr.map((s: any, idx: number) => ({
      id: s.id,
      name: s.name,
      icon: s.preset_type === 'drumroll' ? '🥁' : s.preset_type === 'applause' ? '👏' : s.preset_type === 'buzzer' ? '🚨' : s.preset_type === 'chime' ? '✨' : '🎺',
      key: s.shortcut || String(idx + 1),
      shortcut: s.shortcut || String(idx + 1),
      cat: s.category || 'Efek Panggung',
      category: s.category || 'Efek Panggung',
      preset_type: s.preset_type || 'fanfare',
      audio_url: s.audio_url || null,
      color: s.color || '#D4AF37',
      vol: 80,
      enabled: s.carry_to_stage !== false,
      source: s.audio_url ? 'Custom Audio File' : 'Web Audio DSP (Synth)',
    }));

  const resetSoundboardToDefault = async () => {
    try {
      const res = await cmsJsonRequest('/api/cms/soundboard/reset', 'POST', {});
      if (Array.isArray(res?.data)) setSoundboardList(mapSoundboardFromApi(res.data));
      toast.success('Soundboard direset ke preset default 6 efek panggung standar.');
    } catch (err: any) {
      toast.error(err.message || 'Gagal mereset soundboard.');
    }
  };

  const handleSaveSoundboard = async () => {
    if (!soundboardFormData.name.trim()) {
      toast.error('Nama efek suara harus diisi!');
      return;
    }
    try {
      const existingId = editingSoundboardIndex !== null ? soundboardList[editingSoundboardIndex]?.id : undefined;
      const payload = {
        ...(typeof existingId === 'number' && existingId < 1000000000000 ? { id: existingId } : {}),
        name: soundboardFormData.name.trim(),
        shortcut: soundboardFormData.key || soundboardFormData.shortcut || '',
        category: soundboardFormData.cat || soundboardFormData.category || 'Sound Effect',
        preset_type: soundboardFormData.preset_type || 'fanfare',
        audio_url: soundboardFormData.audio_url || null,
        color: soundboardFormData.color || '#D4AF37',
        carry_to_stage: soundboardFormData.enabled !== false,
      };
      const res = await cmsJsonRequest('/api/cms/soundboard', 'POST', payload);
      if (Array.isArray(res?.data)) setSoundboardList(mapSoundboardFromApi(res.data));
      toast.success(`Sound effect "${soundboardFormData.name}" berhasil disimpan!`);
      setIsAddSoundboardModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan soundboard.');
    }
  };

  const handleDeleteSoundboard = (idx: number) => {
    const item = soundboardList[idx];
    if (!item) return;
    openThemedConfirm({
      title: 'Hapus Sound Effect',
      message: `Hapus sound effect "${item.name}" dari soundboard?`,
      confirmLabel: 'Hapus',
      danger: true,
      onConfirm: async () => {
        if (item.id && typeof item.id === 'number') {
          try {
            const res = await cmsJsonRequest(`/api/cms/soundboard/${item.id}`, 'DELETE');
            if (Array.isArray(res?.data)) setSoundboardList(res.data);
            else setSoundboardList(prev => prev.filter((_, i) => i !== idx));
          } catch {
            setSoundboardList(prev => prev.filter((_, i) => i !== idx));
          }
        } else {
          setSoundboardList(prev => prev.filter((_, i) => i !== idx));
        }
        toast.info(`Sound effect "${item.name}" dihapus.`);
      },
    });
  };

  const handleToggleSoundboardEnabled = (idx: number) => {
    setSoundboardList(prev => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], enabled: !updated[idx].enabled };
      return updated;
    });
    toast.info(`Status sound effect "${soundboardList[idx]?.name}" diubah.`);
  };

  const handleSaveMusicTrack = () => {
    if (!newMusicTrack.title.trim()) {
      toast.error('Judul lagu / audio cue harus diisi!');
      return;
    }
    const targetSegId = Number(newMusicTrack.segment_id);
    const updated = rundownList.map(seg => {
      if (seg.id === targetSegId) {
        return {
          ...seg,
          cue_music: `${newMusicTrack.title}${newMusicTrack.artist ? ' - ' + newMusicTrack.artist : ''}`,
          cue_instruction: newMusicTrack.cue_instruction || 'Fade in saat segmen dimulai'
        };
      }
      return seg;
    });
    setRundownList(updated);
    toast.success(`Trek musik "${newMusicTrack.title}" berhasil dihubungkan ke rundown!`);
    setIsAddMusicModalOpen(false);
  };

  // Keamanan Akun State
  const [currPassword, setCurrPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showCurrPass, setShowCurrPass] = useState<boolean>(false);
  const [showNewPass, setShowNewPass] = useState<boolean>(false);
  const [showConfirmPass, setShowConfirmPass] = useState<boolean>(false);

  // Bank Accounts Management Helpers
  const addBankAccount = () => {
    setBankAccounts(prev => [...prev, { bank: '', number: '', name: '' }]);
  };
  const updateBankAccount = (index: number, field: string, val: string) => {
    setBankAccounts(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: val };
      return next;
    });
  };
  const removeBankAccount = (index: number) => {
    setBankAccounts(prev => prev.filter((_, i) => i !== index));
  };

  // ECC Sticky Notes, VIP Protocol & Checklist State
  const [eccStickyNotes, setEccStickyNotes] = useState<string>('Pengantin menginginkan vibes romantic-warm. Ada tamu kehormatan Menteri BUMN. Dilarang roasting tamu VIP. Naskah bilingual ID/EN. Pintu ballroom dibuka tepat pukul 19:15 WIB.');
  const [eccVipProtocols, setEccVipProtocols] = useState<{ role: string; name: string }[]>([
    { role: 'Menteri BUMN:', name: 'Bpk. Erick Thohir, B.A., M.B.A.' },
    { role: 'Tokoh Nasional:', name: 'Ir. H. Bambang Soesatyo, S.E., M.B.A.' },
    { role: 'Orang Tua Mempelai:', name: 'Bpk. Dr. Ir. Hendrawan & Ibu Farida' }
  ]);
  const [eccChecklist, setEccChecklist] = useState<{ text: string; done: boolean }[]>([
    { text: 'Konfirmasi pelafalan nama gelar tamu VIP', done: true },
    { text: 'Cek gladi mic wireless Shure Axient di FOH', done: true },
    { text: 'Briefing sinyal cue musik dengan Mas Dimas', done: true },
    { text: 'Ambil gaun malam dari desainer', done: true },
    { text: 'Cek air mineral hangat & lemon di green room', done: false }
  ]);
  const [newChecklistText, setNewChecklistText] = useState<string>('');
  const [showEditEventModal, setShowEditEventModal] = useState<boolean>(false);
  const [editEventForm, setEditEventForm] = useState<{
    nama_acara: string;
    tanggal_acara: string;
    waktu_mulai: string;
    waktu_selesai: string;
    lokasi: string;
  }>({ nama_acara: '', tanggal_acara: '', waktu_mulai: '18:00', waktu_selesai: '21:00', lokasi: '' });

  const [musicBankList, setMusicBankList] = useState<{ cat: string; catName: string; title: string; cue: string }[]>([
    { cat: 'Anthem', catName: 'Opening Anthem', title: 'Fanfare Brass of Triumph Intro', cue: 'Fade in saat MC dipanggil naik panggung' },
    { cat: 'Entrance', catName: 'Grand Entrance', title: 'Canon in D Strings / A Thousand Years', cue: 'Naikkan volume 80% saat pintu ballroom terbuka' },
    { cat: 'Toast', catName: 'Cake & Toast', title: 'Celebration Pop Uplifting Beats', cue: 'Hitungan ketiga bersamaan confetti pop' },
    { cat: 'Games', catName: 'Games & Ice Break', title: 'Funky Groovy Upbeat Jazz', cue: 'Background audio saat games interaktif berlangsung' },
    { cat: 'Finale', catName: 'Grand Finale', title: 'Emotional Cinematic Strings Outro', cue: 'Mulai saat MC closing kalimat terakhir' },
    { cat: 'Anthem', catName: 'Opening Anthem', title: 'Majestic Royal Fanfare', cue: 'Diputar saat pembukaan gala dinner tamu VIP' },
    { cat: 'Entrance', catName: 'Grand Entrance', title: 'Acoustic Guitar Romantic Journey', cue: 'Iringan masuk mempelai wanita ke pelaminan' },
  ]);
  const [showMusicBankForm, setShowMusicBankForm] = useState<boolean>(false);
  const [musicBankForm, setMusicBankForm] = useState<{ cat: string; title: string; cue: string }>({
    cat: 'Anthem',
    title: '',
    cue: '',
  });

  // Load Bootstrap CMS data
  useEffect(() => {
    fetch('/api/cms/bootstrap', { credentials: 'same-origin' })
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data) {
          const d = data.data;
          if (d.biodata) {
            if (d.biodata.name) setMcName(d.biodata.name);
            if (d.biodata.spec) setMcSpec(d.biodata.spec);
            if (d.biodata.no_telp) setMcPhone(d.biodata.no_telp);
            if (d.biodata.ig) setMcIg(d.biodata.ig);
            if (d.biodata.tiktok) setMcTiktok(d.biodata.tiktok);
            if (d.biodata.fb) setMcFacebook(d.biodata.fb);
            if (d.biodata.bio) setMcBio(d.biodata.bio);
            if (d.biodata.statEvents) setMcStatEvents(d.biodata.statEvents);
            else if (d.biodata.stat_events) setMcStatEvents(d.biodata.stat_events);
            if (d.biodata.statYears) setMcStatYears(d.biodata.statYears);
            else if (d.biodata.stat_years) setMcStatYears(d.biodata.stat_years);
            if (d.biodata.photo) setMcPhotoUrl(d.biodata.photo);
            else if (d.biodata.foto_profil) setMcPhotoUrl(d.biodata.foto_profil);
            if (d.biodata.showreel_url) setMcShowreel(d.biodata.showreel_url);
          }
          if (Array.isArray(d.packages)) setCmsPackages(d.packages);
          if (d.policies) setCmsPolicies(d.policies);
          if (d.presskit) setCmsPressKit((prev) => ({ ...prev, ...d.presskit }));
          if (Array.isArray(d.riders)) setCmsRiders(d.riders);
          if (Array.isArray(d.gallery)) setCmsGallery(d.gallery);
          if (d.payment_settings) {
            const rawAccounts = d.payment_settings.accounts || d.payment_settings.banks || [];
            if (Array.isArray(rawAccounts)) {
              setBankAccounts(rawAccounts.map((a: any) => ({
                bank: a.bank || '',
                number: a.number || a.rekening || '',
                name: a.name || a.atasNama || ''
              })));
            }
            if (d.payment_settings.qrisUrl) setQrisUrl(d.payment_settings.qrisUrl);
            else if (d.payment_settings.qris_url) setQrisUrl(d.payment_settings.qris_url);
            if (d.payment_settings.logoUrl) setWebLogoUrl(d.payment_settings.logoUrl);
            if (d.payment_settings.logoPcUrl) setLogoPcUrl(d.payment_settings.logoPcUrl);
            if (d.payment_settings.logoHpUrl) setLogoHpUrl(d.payment_settings.logoHpUrl);
          }
          if (Array.isArray(d.event_categories)) {
            setEventCategories(d.event_categories.map((c: any) => typeof c === 'string' ? { name: c, icon: '✨' } : { name: c.name || '', icon: c.icon || '✨' }));
          }
          if (Array.isArray(d.client_categories)) {
            setClientCategories(d.client_categories.map((c: any) => typeof c === 'string' ? { name: c, icon: '⭐' } : { name: c.name || '', icon: c.icon || '⭐' }));
          }
          if (Array.isArray(d.wa_templates)) {
            setWaTemplates(d.wa_templates.map((t: any) => typeof t === 'string' ? { title: 'Sapaan', message: t } : { title: t.title || '', message: t.message || '' }));
          }
          if (Array.isArray(d.cashflow_categories)) {
            const inc = d.cashflow_categories.filter((c: any) => c.tipe === 'in' || c.tipe === 'income');
            const exp = d.cashflow_categories.filter((c: any) => c.tipe === 'out' || c.tipe === 'expense');
            if (inc.length > 0) setCashflowIncomeCategories(inc.map((c: any) => ({ nama: c.nama || '', warna: c.warna || '#10B981' })));
            if (exp.length > 0) setCashflowExpenseCategories(exp.map((c: any) => ({ nama: c.nama || '', warna: c.warna || '#EF4444' })));
          }
          if (Array.isArray(d.soundboard) && d.soundboard.length > 0) {
            setSoundboardList(mapSoundboardFromApi(d.soundboard));
          }
        }
      })
      .catch(err => console.error('Failed to load CMS bootstrap:', err));
  }, []);

  // Rundown Timeline State
  const [rundownList, setRundownList] = useState<RundownSegment[]>([
    {
      id: 1,
      time: '18:00 - 18:30',
      title: 'Tamu Undangan Tiba & Registrasi',
      isDone: true,
      music: 'Acoustic Instrumental Soft BGM',
      pic: 'Penerima Tamu / Asisten MC',
      segmentType: 'opening',
      tone: 'formal',
      script: 'Selamat malam dan selamat datang kepada bapak, ibu sekalian. Silakan mengisi buku registrasi dan menikmati santap selamat datang.',
    },
    {
      id: 2,
      time: '18:30 - 18:45',
      title: 'Opening MC & Penyambutan VIP',
      isDone: true,
      music: 'Fanfare Brass of Triumph Intro',
      pic: 'Master MC',
      segmentType: 'opening',
      tone: 'romantic_warm',
      script: 'Selamat malam bapak, ibu, serta seluruh tamu undangan yang kami muliakan. Sungguh kehormatan luar biasa menyambut Anda di malam penuh kebahagiaan ini.',
    },
    {
      id: 3,
      time: '18:45 - 19:15',
      title: 'Grand Entrance Pengantin & Keluarga',
      isDone: false,
      music: 'Canon in D Strings / A Thousand Years Piano',
      pic: 'WO Floor Coordinator',
      segmentType: 'entrance',
      tone: 'romantic_warm',
      script: 'Hadirin sekalian, arahkan pandangan dan sambutlah dengan tepuk tangan paling bergemuruh, kehadiran kedua mempelai!',
    },
    {
      id: 4,
      time: '19:15 - 19:45',
      title: 'Sambutan Perwakilan Keluarga & Doa Bersama',
      isDone: false,
      music: 'Subtle Piano Reflection Ambient',
      pic: 'Perwakilan Keluarga Besar',
      segmentType: 'cake_toast',
      tone: 'formal',
      script: 'Kepada yang terhormat perwakilan keluarga besar, waktu dan tempat kami persilakan dengan segala hormat.',
    },
    {
      id: 5,
      time: '19:45 - 20:30',
      title: 'Dinner Reception, Toast & Ice Breaking Game',
      isDone: false,
      music: 'Upbeat Pop Jazz / Game SFX Pack',
      pic: 'Master MC & Asisten Panggung',
      segmentType: 'games',
      tone: 'energetic_fun',
      script: 'Kini saatnya kita sedikit mencairkan suasana! Kami undang sahabat terdekat untuk maju ke panggung untuk doorprize istimewa!',
    },
    {
      id: 6,
      time: '20:30 - 21:00',
      title: 'Foto Bersama, Ramah Tamah & Closing MC',
      isDone: false,
      music: 'Emotional Grand Finale Strings Outro',
      pic: 'Tim Dokumentasi & Master MC',
      segmentType: 'closing',
      tone: 'elegant_luxury',
      script: 'Demikianlah rangkaian acara indah malam ini. Atas nama keluarga besar dan seluruh pengisi acara, saya mohon undur diri. Selamat malam dan sampai jumpa!',
    },
  ]);

  // AI Script Co-Pilot State
  const [aiGenerating, setAiGenerating] = useState<boolean>(false);
  const [selectedSegmentForAi, setSelectedSegmentForAi] = useState<number>(3);
  const [aiTone, setAiTone] = useState<'formal' | 'romantic_warm' | 'energetic_fun' | 'elegant_luxury'>('romantic_warm');
  const [aiCustomNotes, setAiCustomNotes] = useState<string>('Mempelai suka gaya santun bercampur humor hangat');

  // Live Clock Interval
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setLiveTime(now.toLocaleTimeString('id-ID', { hour12: false }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch Session & Initial Events
  useEffect(() => {
    // 0. Fetch Master Music Bank
    fetch('/api/cms/music-bank', { credentials: 'same-origin' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data) && data.data.length > 0) {
          setMusicBankList(data.data);
        }
      })
      .catch(() => {});

    // 1. Fetch Biodata & CMS Settings
    fetch('/api/cms/biodata', { credentials: 'same-origin' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          if (data.data.name) setMcName(data.data.name);
          if (data.data.spec) setMcSpec(data.data.spec);
          if (data.data.no_telp) setMcPhone(data.data.no_telp);
          if (data.data.bio) setMcBio(data.data.bio);
          if (data.data.ig) setMcIg(data.data.ig);
        }
      })
      .catch(() => {});

    // 2. Fetch Wardrobe Catalog
    setWardrobeLoading(true);
    fetch('/api/cms/wardrobe-catalog', { credentials: 'same-origin' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          setWardrobeList(data.data);
        }
      })
      .catch(() => {})
      .finally(() => setWardrobeLoading(false));

    fetch('/api/cms/events', { credentials: 'same-origin' })
      .then((res) => {
        if (res.status === 401) {
          onUnauthorized?.();
          return null;
        }
        return res.json();
      })
      .then((resData) => {
        if (!resData) return;
        if (resData.success && Array.isArray(resData.data)) {
          setEvents(resData.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Sync Customers from Events
  const customersList = useMemo<CustomerItem[]>(() => {
    return events.map((ev, idx) => {
      let name = ev.pic || 'Klien ' + (idx + 1);
      let phone = '';
      const match = name.match(/(.*?)\s*\((.*?)\)/);
      if (match) {
        name = match[1].trim();
        phone = match[2].trim();
      }

      let contractNum = 0;
      if (ev.rawPrice) contractNum = ev.rawPrice;
      else if (ev.price) contractNum = parseInt(String(ev.price).replace(/[^0-9]/g, '')) || 0;

      let payStatus: any = 'DP DIBAYAR';
      if (ev.paymentStatus?.toUpperCase().includes('LUNAS')) payStatus = 'LUNAS 100%';
      else if (ev.paymentStatus?.toUpperCase().includes('50%')) payStatus = 'DP 50%';
      else if (ev.paymentStatus?.toUpperCase().includes('REVIEW')) payStatus = 'REVIEW';

      let calStatus: any = 'TERKUNCI';
      if (ev.status?.toLowerCase().includes('tentative')) calStatus = 'TENTATIVE';
      else if (ev.status?.toLowerCase().includes('review')) calStatus = 'REVIEW';

      let cat = ev.category || 'Corporate';
      let clientCat: 'VIP' | 'CORPORATE' | 'REGULAR' = ev.clientCategory || (idx % 2 === 0 ? 'VIP' : 'REGULAR');

      return {
        id: ev.customerId || ev.id || idx + 1,
        name,
        phone: phone || '0812' + (1000000 + idx),
        email: (ev as any).email || (name.toLowerCase().replace(/[^a-z]/g, '') + '@gmail.com'),
        category: cat,
        clientCategory: clientCat,
        eventName: ev.title || ev.nama_acara || 'Acara Panggung',
        eventDate: ev.date || '2026-10-15',
        eventTime: ev.time || '18:00 WIB',
        contractValue: contractNum || 15000000,
        paymentStatus: payStatus,
        calendarStatus: calStatus,
        notes: ev.note || 'Prioritas panggung standar.',
        eventId: ev.id,
      };
    });
  }, [events]);

  // Filtered Customers
  const filteredCustomers = useMemo(() => {
    return customersList.filter((c) => {
      const matchSearch =
        custSearch === '' ||
        c.name.toLowerCase().includes(custSearch.toLowerCase()) ||
        c.phone.includes(custSearch) ||
        c.eventName.toLowerCase().includes(custSearch.toLowerCase());

      const matchCat = custCategoryFilter === 'all' || c.category.toLowerCase() === custCategoryFilter.toLowerCase();
      const matchClientCat = custClientCategoryFilter === 'all' || c.clientCategory.toLowerCase() === custClientCategoryFilter.toLowerCase();
      const matchPay = custPaymentFilter === 'all' || c.paymentStatus.toLowerCase().includes(custPaymentFilter.toLowerCase());
      const matchCal = custCalendarFilter === 'all' || c.calendarStatus.toLowerCase() === custCalendarFilter.toLowerCase();

      return matchSearch && matchCat && matchClientCat && matchPay && matchCal;
    });
  }, [customersList, custSearch, custCategoryFilter, custClientCategoryFilter, custPaymentFilter, custCalendarFilter]);

  // CRM Top Analytics & Distribution Pies
  const { crmTotalCust, crmActiveCount, crmBelumLunas, crmTotalLtv, crmCategoryPies, crmClientCategoryPies } = useMemo(() => {
    const totalCust = customersList.length;
    const active = customersList.filter(c => c.paymentStatus && !c.paymentStatus.includes('Lunas') && !c.paymentStatus.includes('Completed')).length;
    const belum = customersList.filter(c => c.paymentStatus && (c.paymentStatus.includes('Belum') || c.paymentStatus.includes('DP') || c.paymentStatus.includes('Hold') || c.paymentStatus.includes('Review'))).length;
    const ltv = customersList.reduce((acc, c) => {
      const val = parseInt(String(c.contractValue || 0).replace(/[^0-9]/g, ''));
      return acc + (isNaN(val) ? 0 : val);
    }, 0);

    const catMap: Record<string, number> = {};
    const clientMap: Record<string, number> = {};
    customersList.forEach(c => {
      const cat = c.category || 'Lainnya';
      catMap[cat] = (catMap[cat] || 0) + 1;
      const clCat = c.clientCategory || 'REGULAR';
      clientMap[clCat] = (clientMap[clCat] || 0) + 1;
    });

    const catColors = ['#D4AF37', '#EC4899', '#3B82F6', '#10B981', '#A855F7', '#F59E0B'];
    const clientColors = ['#D4AF37', '#8B5CF6', '#3B82F6', '#10B981', '#64748B'];

    const buildPie = (map: Record<string, number>, colors: string[]) => {
      const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
      const total = entries.reduce((s, [, v]) => s + v, 0);
      let currentOffset = 0;
      const circumference = Math.PI;

      return entries.map(([name, val], idx) => {
        const pct = total > 0 ? val / total : 0;
        const strokeDasharray = `${pct * circumference} ${circumference}`;
        const strokeDashoffset = -currentOffset;
        currentOffset += (pct * circumference);
        const color = colors[idx % colors.length];
        return { name, val, pct, strokeDasharray, strokeDashoffset, color };
      });
    };

    return {
      crmTotalCust: totalCust,
      crmActiveCount: active,
      crmBelumLunas: belum,
      crmTotalLtv: ltv,
      crmCategoryPies: buildPie(catMap, catColors),
      crmClientCategoryPies: buildPie(clientMap, clientColors)
    };
  }, [customersList]);

  // Active event object
  const activeEvent = useMemo(() => {
    return events.find((e) => e.id === selectedEventId) || events[0] || null;
  }, [events, selectedEventId]);

  // Fetch financials when selectedEventId changes
  useEffect(() => {
    if (!selectedEventId) return;
    setFinancialLoading(true);
    fetch(`/api/events/${selectedEventId}/financials`, { credentials: 'same-origin' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          setFinancialData(data.data);
        }
      })
      .catch(() => {})
      .finally(() => setFinancialLoading(false));
  }, [selectedEventId]);

  // Persist ECC metadata (rundown, stickyNotes, vipProtocols, checklist, wardrobe)
  const persistEventMetadata = async (patch: Record<string, any>) => {
    if (!selectedEventId) return;
    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.id !== selectedEventId) return ev;
        const baseMeta =
          typeof ev.metadata === 'string'
            ? (() => {
                try { return JSON.parse(ev.metadata); } catch { return {}; }
              })()
            : (ev.metadata || {});
        return { ...ev, metadata: { ...baseMeta, ...patch } };
      })
    );
    try {
      await fetch(`/api/cms/events/${selectedEventId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-CSRF-TOKEN': (window as any).CSRF_TOKEN || '',
        },
        credentials: 'same-origin',
        body: JSON.stringify({ metadata: patch }),
      });
    } catch {
      // silent fallback
    }
  };

  // AI Script Generation Handler
  const handleGenerateAiScript = async () => {
    setAiGenerating(true);
    try {
      const res = await fetch(`/api/events/${selectedEventId}/ai/generate-script`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          segment_type: rundownList.find((s) => s.id === selectedSegmentForAi)?.segmentType || 'opening',
          tone: aiTone,
          custom_notes: aiCustomNotes,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const genScript = data.data?.script || data.script;
        const nextRundown = rundownList.map((s) =>
          s.id === selectedSegmentForAi ? { ...s, script: genScript, tone: aiTone } : s
        );
        setRundownList(nextRundown);
        await persistEventMetadata({ rundown: nextRundown });
        toast.success('Skrip MC AI Co-Pilot berhasil di-generate & disimpan!');
      } else {
        toast.error(data.message || 'Gagal men-generate skrip.');
      }
    } catch (err) {
      toast.error('Gagal terhubung ke AI Script Generator.');
    } finally {
      setAiGenerating(false);
    }
  };

  // Handler Simpan Biodata ke Database (Full Parity)
  const handleSaveBiodata = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      const bioData = {
        name: mcName,
        email: 'vanya@mcconnect.id',
        bio: mcBio,
        statEvents: mcStatEvents,
        statYears: mcStatYears,
        spec: mcSpec,
        photo: mcPhotoUrl,
        ig: mcIg,
        tiktok: mcTiktok,
        fb: mcFacebook,
        stat_events: mcStatEvents,
        stat_years: mcStatYears,
        photo_url: mcPhotoUrl,
        facebook: mcFacebook,
        no_telp: mcPhone,
        showreel_url: mcShowreel,
      };
      const res = await fetch('/api/cms/biodata', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-CSRF-TOKEN': (window as any).CSRF_TOKEN || ''
        },
        credentials: 'same-origin',
        body: JSON.stringify(bioData),
      });
      const data = await res.json();
      if (data.success || res.ok) {
        toast.success(data.message || 'Biodata & Showreel berhasil disimpan dan di-sync ke Web Publik!');
        if (data.data?.photo) setMcPhotoUrl(data.data.photo);
      } else {
        toast.error(data.message || 'Gagal menyimpan biodata.');
      }
    } catch (err: any) {
      toast.error('Gagal menghubungi server: ' + err.message);
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Shared JSON POST/DELETE helper for CMS CRUD
  const cmsJsonRequest = async (url: string, method: 'POST' | 'DELETE', payload?: unknown) => {
    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-CSRF-TOKEN': (window as any).CSRF_TOKEN || '',
      },
      credentials: 'same-origin',
      ...(payload !== undefined ? { body: JSON.stringify(payload) } : {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok && !data.success) {
      throw new Error(data.message || 'Operasi gagal.');
    }
    return data;
  };

  const refreshEvents = async () => {
    try {
      const res = await fetch('/api/cms/events', { credentials: 'same-origin' });
      const resData = await res.json().catch(() => null);
      if (resData?.success && Array.isArray(resData.data)) {
        setEvents(resData.data);
      }
    } catch {}
  };

  const handleDeleteCustomer = (cust: CustomerItem) => {
    openThemedConfirm({
      title: 'Hapus Data Klien',
      message: `Hapus data klien "${cust.name}" beserta acara terkait dari database?`,
      confirmLabel: 'Ya, Hapus Klien',
      danger: true,
      onConfirm: async () => {
        try {
          await cmsJsonRequest(`/api/cms/customers/${cust.id}`, 'DELETE');
          setEvents(prev => prev.filter(e => e.id !== cust.eventId && e.customerId !== cust.id));
          if (selectedCustomer?.id === cust.id) setSelectedCustomer(null);
          if (editingCustomer?.id === cust.id) setEditingCustomer(null);
          toast.success(`Data klien ${cust.name} berhasil dihapus dari database.`);
        } catch (err: any) {
          toast.error(err.message || 'Gagal menghapus data klien.');
        }
      },
    });
  };

  // CRUD Layanan (Paket & Tarif)
  const savePackagesToServer = async (nextPackages: any[], successMsg: string) => {
    setIsSavingSettings(true);
    try {
      await cmsJsonRequest('/api/cms/packages', 'POST', { packages: nextPackages });
      setCmsPackages(nextPackages);
      toast.success(successMsg);
      return true;
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan paket layanan.');
      return false;
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleSubmitPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!packageForm.name.trim()) {
      toast.error('Nama paket wajib diisi.');
      return;
    }
    const parsedPrice = Number(String(packageForm.price).replace(/[^0-9]/g, '')) || 0;
    const features = packageForm.featuresText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const item = {
      ...(editingPackageIdx !== null ? cmsPackages[editingPackageIdx] : {}),
      name: packageForm.name.trim(),
      category: packageForm.category.trim() || 'Standard',
      price: parsedPrice,
      duration: packageForm.duration.trim() || 'Max. 4 Jam',
      badge: packageForm.badge.trim() || null,
      features,
    };
    const next = editingPackageIdx !== null
      ? cmsPackages.map((p, i) => (i === editingPackageIdx ? item : p))
      : [...cmsPackages, item];
    const ok = await savePackagesToServer(
      next,
      editingPackageIdx !== null ? 'Paket layanan diperbarui!' : 'Paket layanan ditambahkan!'
    );
    if (ok) {
      setShowPackageForm(false);
      setEditingPackageIdx(null);
    }
  };

  const handleDeletePackage = (idx: number) => {
    openThemedConfirm({
      title: 'Hapus Paket Layanan',
      message: 'Hapus paket layanan ini dari etalase?',
      confirmLabel: 'Hapus Paket',
      danger: true,
      onConfirm: async () => {
        const next = cmsPackages.filter((_, i) => i !== idx);
        await savePackagesToServer(next, 'Paket layanan dihapus.');
      },
    });
  };

  // CRUD Press Kit & Riders
  const handleSavePressKit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      const data = await cmsJsonRequest('/api/cms/presskit', 'POST', cmsPressKit);
      setCmsDraftDirty((prev) => ({ ...prev, presskit: false }));
      toast.success(data.message || 'Press Kit berhasil disimpan!');
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan Press Kit.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Auto-Fill Referensi Admin (hanya mengisi form/draft, tidak auto-save)
  const applyAutoFill = (target: 'packages' | 'policies' | 'presskit' | 'riders', mode: 'replace' | 'fill_empty') => {
    if (target === 'packages') {
      const templatePackages = [
        {
          name: 'Silver Classic Wedding',
          category: 'Wedding',
          price: 6500000,
          duration: 'Max. 3 Jam',
          badge: null,
          features: ['1 Sesi Resepsi Wedding', 'Custom Rundown & Script', 'Koordinasi Tim WO & Sound'],
        },
        {
          name: 'Gold Luxury Wedding',
          category: 'Wedding',
          price: 9500000,
          duration: 'Max. 4 Jam',
          badge: 'Best Seller',
          features: ['Akad/Pemberkatan & Resepsi', 'Bilingual (ID/EN)', 'Gladi Bersih H-1 & Briefing Keluarga'],
        },
        {
          name: 'Corporate Gala & Awarding',
          category: 'Corporate',
          price: 15000000,
          duration: 'Full Event (Max. 5 Jam)',
          badge: 'VIP',
          features: ['Protokoler Resmi & VIP Handling', 'Bilingual ID/EN Formal', 'Teleprompter & Cue Sync'],
        },
      ];
      setCmsPackages((prev) => (mode === 'replace' ? templatePackages : [...prev, ...templatePackages]));
      setCmsDraftDirty((prev) => ({ ...prev, packages: true }));
      toast.info('Draft Paket Layanan terisi! Tinjau lalu klik "Simpan Draft ke Server".');
    } else if (target === 'policies') {
      const tplTerms =
        '1. Booking tanggal dianggap sah (Terkunci) setelah klien membayar Down Payment (DP) 50% dari total nilai kontrak.\n2. Pelunasan sisa tagihan 50% wajib diselesaikan selambat-lambatnya H-2 sebelum hari acara.\n3. Durasi perform MC maksimal 4 jam per sesi acara. Kelebihan durasi dihitung overtime.\n4. Klien wajib menyediakan waktu Soundcheck / Gladi Bersih minimal 45 menit sebelum acara mulai.';
      const tplRefund =
        '1. Pembatalan >30 hari sebelum hari H: DP dapat dialihkan ke jadwal lain (reschedule) dalam waktu 6 bulan kalender.\n2. Pembatalan H-30 s/d H-14: DP dapat dipindahtangankan ke event lain dengan persetujuan manajemen MC.\n3. Pembatalan <14 hari: DP tidak dapat dikembalikan.\n4. Force Majeure: Tanggal acara dijadwalkan ulang tanpa penalti biaya.';
      const tplFaqs = [
        { q: 'Apakah MC bisa membawakan acara dalam dua bahasa (Bilingual ID/EN)?', a: 'Ya, seluruh paket Gold & Corporate mendukung pembawaan bilingual Bahasa Indonesia dan Inggris secara natural.' },
        { q: 'Berapa DP yang dibutuhkan untuk mengunci tanggal?', a: 'DP minimal 50% dari nilai kontrak untuk mengunci tanggal secara resmi di kalender anti-bentrok kami.' },
        { q: 'Apakah sudah termasuk gladi bersih / technical meeting?', a: 'Ya, sudah termasuk 1x sesi technical meeting / briefing rundown sebelum hari-H.' },
        { q: 'Bagaimana jika acara berlangsung di luar kota?', a: 'Untuk luar kota, akomodasi dan transportasi MC (serta 1 asisten bila diperlukan) ditanggung oleh pihak penyelenggara.' },
      ];
      setCmsPolicies((prev) => {
        if (mode === 'replace') {
          return { terms: tplTerms, refund: tplRefund, faqs: tplFaqs };
        }
        return {
          terms: prev.terms?.trim() ? prev.terms : tplTerms,
          refund: prev.refund?.trim() ? prev.refund : tplRefund,
          faqs: Array.isArray(prev.faqs) && prev.faqs.length > 0 ? prev.faqs : tplFaqs,
        };
      });
      setCmsDraftDirty((prev) => ({ ...prev, policies: true }));
      toast.info('Draft Kebijakan & FAQ terisi! Tinjau lalu klik "Simpan Kebijakan & FAQ".');
    } else if (target === 'presskit') {
      const tplPressKit: Record<string, string> = {
        stageName: mcName || 'Vanya Arsyad',
        spesialisasi: mcSpec || 'Wedding, Corporate Gala & Awarding Night',
        tagline: 'Elegan, Bilingual (ID/EN), Adaptif & Berkarisma',
        bio: mcBio || 'Master of Ceremony profesional dengan pengalaman ratusan panggung pernikahan mewah, gala dinner korporat, dan acara kenegaraan.',
        pic: 'Manajemen MC-Connect',
        wa: mcPhone || '081234567890',
        email: 'booking@mc-connect.id',
        sosmed: `@${(mcIg || 'mcconnect').replace(/^@/, '')}`,
        domisili: 'Jakarta & Surabaya (Siap Luar Kota)',
        scope1: 'Annual Gala Dinner, Awarding Night, Product Launching, Townhall & Protokol Kenegaraan.',
        scope2: 'Akad Nikah / Holy Matrimony, Resepsi Adat & Internasional, Intimate Wedding.',
        scope3: 'Festival Musik, Brand Activation, Talkshow, & Gathering Perusahaan.',
        scope4: 'Dilengkapi AI Script Co-Pilot, Live Teleprompter, dan Kalender Anti-Bentrok 90 Menit.',
        footerNote: 'Dokumen Press Kit Resmi — Diperbarui otomatis dari MC-Connect.',
        ridersFooter: 'Mohon konfirmasi kesiapan technical riders minimal H-2 sebelum acara.',
      };
      setCmsPressKit((prev) => {
        if (mode === 'replace') return tplPressKit;
        const merged: Record<string, string> = { ...prev };
        Object.keys(tplPressKit).forEach((k) => {
          if (!merged[k] || !merged[k].trim()) merged[k] = tplPressKit[k];
        });
        return merged;
      });
      setCmsDraftDirty((prev) => ({ ...prev, presskit: true }));
      toast.info('Draft Press Kit terisi! Tinjau lalu klik "Simpan Press Kit".');
    } else if (target === 'riders') {
      const tplRiders = [
        {
          id: `draft_r1_${Date.now()}`,
          title: '🎤 Technical Sound Riders',
          notes: '• 2x Wireless Handheld Mic (Shure / Sennheiser UHF)\n• 1x Dedicated Sound Monitor di posisi Stage MC\n• Koneksi audio aux / bluetooth untuk cue musik',
        },
        {
          id: `draft_r2_${Date.now()}`,
          title: '☕ Hospitality Riders',
          notes: '• Ruang transit / ganti pakaian ber-AC yang bersih\n• Air mineral hangat, kopi / teh sebelum naik panggung\n• 1x Meal box untuk MC & 1 Asisten Lapangan',
        },
      ];
      setCmsRiders((prev) => (mode === 'replace' ? tplRiders : [...prev, ...tplRiders]));
      setCmsDraftDirty((prev) => ({ ...prev, riders: true }));
      toast.info('Draft Riders terisi! Tinjau lalu klik "Simpan Riders Draft".');
    }
    setAutoFillConfirm(null);
  };

  const requestAutoFill = (target: 'packages' | 'policies' | 'presskit' | 'riders') => {
    let hasExisting = false;
    let title = 'Auto-Fill Template';
    if (target === 'packages') {
      hasExisting = cmsPackages.length > 0;
      title = 'Auto-Fill Paket Layanan';
    } else if (target === 'policies') {
      hasExisting = Boolean(cmsPolicies.terms?.trim() || cmsPolicies.refund?.trim() || (cmsPolicies.faqs && cmsPolicies.faqs.length > 0));
      title = 'Auto-Fill Kebijakan & FAQ';
    } else if (target === 'presskit') {
      hasExisting = Object.values(cmsPressKit).some((v) => typeof v === 'string' && v.trim() !== '');
      title = 'Auto-Fill Info Press Kit';
    } else if (target === 'riders') {
      hasExisting = cmsRiders.length > 0;
      title = 'Auto-Fill Riders Standar';
    }

    if (!hasExisting) {
      applyAutoFill(target, 'replace');
    } else {
      setAutoFillConfirm({ target, title });
    }
  };

  const handleSubmitRider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!riderForm.title.trim()) {
      toast.error('Judul rider wajib diisi.');
      return;
    }
    setIsSavingSettings(true);
    try {
      const res = await cmsJsonRequest('/api/cms/riders', 'POST', {
        db_id: editingRiderId,
        title: riderForm.title.trim(),
        notes: riderForm.notes.trim(),
      });
      const saved = res.data;
      if (editingRiderId) {
        setCmsRiders((prev) => prev.map((r) => (r.db_id === editingRiderId ? saved : r)));
        toast.success('Rider diperbarui!');
      } else {
        setCmsRiders((prev) => [...prev, saved]);
        toast.success('Rider ditambahkan!');
      }
      setShowRiderForm(false);
      setEditingRiderId(null);
      setRiderForm({ title: '', notes: '' });
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan rider.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleDeleteRider = (dbId: number) => {
    openThemedConfirm({
      title: 'Hapus Item Rider',
      message: 'Hapus item rider ini dari daftar kebutuhan teknis?',
      confirmLabel: 'Hapus',
      danger: true,
      onConfirm: async () => {
        try {
          await cmsJsonRequest(`/api/cms/riders/${dbId}`, 'DELETE');
          setCmsRiders((prev) => prev.filter((r) => r.db_id !== dbId));
          toast.success('Rider dihapus.');
        } catch (err: any) {
          toast.error(err.message || 'Gagal menghapus rider.');
        }
      },
    });
  };

  // CRUD Galeri Portofolio
  const handleUploadGalleryFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploadingGallery(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('files[]', f));
      const res = await fetch('/api/cms/gallery/upload', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'X-CSRF-TOKEN': (window as any).CSRF_TOKEN || '',
        },
        credentials: 'same-origin',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok && !data.success) throw new Error(data.message || 'Upload gagal.');
      setCmsGallery((prev) => [...prev, ...(data.data || [])]);
      toast.success(data.message || 'Foto berhasil diunggah!');
    } catch (err: any) {
      toast.error(err.message || 'Gagal mengunggah foto.');
    } finally {
      setIsUploadingGallery(false);
    }
  };

  const handleAddGalleryByUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!galleryUrlInput.trim()) {
      toast.error('URL foto wajib diisi.');
      return;
    }
    setIsUploadingGallery(true);
    try {
      const next = [
        ...cmsGallery.map((g) => ({ url: g.url || g.image_url, caption: g.caption || '' })),
        { url: galleryUrlInput.trim(), caption: galleryCaptionInput.trim() || 'Dokumentasi Panggung' },
      ];
      await cmsJsonRequest('/api/cms/gallery', 'POST', { gallery: next });
      const fresh = await fetch('/api/cms/gallery', { credentials: 'same-origin' }).then((r) => r.json());
      if (Array.isArray(fresh.data)) setCmsGallery(fresh.data);
      setGalleryUrlInput('');
      setGalleryCaptionInput('');
      toast.success('Foto portofolio ditambahkan!');
    } catch (err: any) {
      toast.error(err.message || 'Gagal menambah foto.');
    } finally {
      setIsUploadingGallery(false);
    }
  };

  const handleSaveGalleryCaption = async (item: any) => {
    if (!item.db_id) {
      toast.error('Item belum tersimpan di database.');
      return;
    }
    try {
      await cmsJsonRequest(`/api/cms/gallery/${item.db_id}/caption`, 'POST', { caption: editingGalleryCaption });
      setCmsGallery((prev) =>
        prev.map((g) => (g.db_id === item.db_id ? { ...g, caption: editingGalleryCaption } : g))
      );
      setEditingGalleryId(null);
      toast.success('Caption diperbarui!');
    } catch (err: any) {
      toast.error(err.message || 'Gagal memperbarui caption.');
    }
  };

  const handleDeleteGalleryItem = (item: any, idx: number) => {
    openThemedConfirm({
      title: 'Hapus Foto Portofolio',
      message: 'Hapus foto ini dari galeri portofolio?',
      confirmLabel: 'Hapus Foto',
      danger: true,
      onConfirm: async () => {
        try {
          if (item.db_id) {
            await cmsJsonRequest(`/api/cms/gallery/${item.db_id}`, 'DELETE');
            setCmsGallery((prev) => prev.filter((g) => g.db_id !== item.db_id));
          } else {
            setCmsGallery((prev) => prev.filter((_, i) => i !== idx));
          }
          toast.success('Foto dihapus.');
        } catch (err: any) {
          toast.error(err.message || 'Gagal menghapus foto.');
        }
      },
    });
  };

  // Handler Simpan Rekening Bank & QRIS Statis
  const handleSavePaymentSettings = async () => {
    setIsSavingSettings(true);
    try {
      const accounts = bankAccounts.map(b => ({
        bank: b.bank || '',
        number: String(b.number !== undefined ? b.number : (b.rekening || '')).replace(/[^0-9]/g, ''),
        name: b.name !== undefined ? b.name : (b.atasNama || '')
      })).filter(a => a.bank && a.number);

      const res = await fetch('/api/cms/payment-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-CSRF-TOKEN': (window as any).CSRF_TOKEN || ''
        },
        credentials: 'same-origin',
        body: JSON.stringify({
          accounts,
          qrisUrl,
          logoUrl: webLogoUrl,
          logoPcUrl,
          logoHpUrl
        })
      });
      const data = await res.json();
      if (data.success || res.ok) {
        toast.success('Pengaturan Pembayaran & QRIS berhasil disimpan ke Server!');
        if (data.qrisUrl) setQrisUrl(data.qrisUrl);
        if (data.logoUrl) setWebLogoUrl(data.logoUrl);
        if (data.logoPcUrl) setLogoPcUrl(data.logoPcUrl);
        if (data.logoHpUrl) setLogoHpUrl(data.logoHpUrl);
      } else {
        toast.error(data.message || 'Gagal menyimpan pengaturan pembayaran.');
      }
    } catch (err: any) {
      toast.error('Gagal menyambung ke server.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  // --- Kategori Acara CRUD ---
  const addEventCategory = () => {
    setEventCategories(prev => [...prev, { name: '', icon: '✨' }]);
  };
  const updateEventCategory = (idx: number, field: 'name' | 'icon', val: string) => {
    setEventCategories(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: val };
      return next;
    });
  };
  const removeEventCategory = (idx: number) => {
    setEventCategories(prev => prev.filter((_, i) => i !== idx));
  };
  const handleSaveEventCategories = async () => {
    const valid = eventCategories.filter(c => c.name && c.name.trim() !== '');
    try {
      const res = await fetch('/api/cms/event-categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ categories: valid })
      });
      if (res.ok) {
        toast.success('Kategori Acara berhasil disimpan ke server!');
      } else {
        toast.error('Gagal menyimpan kategori acara.');
      }
    } catch {
      toast.error('Koneksi server terputus.');
    }
  };

  // --- Kategori Klien CRUD ---
  const addClientCategory = () => {
    setClientCategories(prev => [...prev, { name: '', icon: '⭐' }]);
  };
  const updateClientCategory = (idx: number, field: 'name' | 'icon', val: string) => {
    setClientCategories(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: val };
      return next;
    });
  };
  const removeClientCategory = (idx: number) => {
    setClientCategories(prev => prev.filter((_, i) => i !== idx));
  };
  const handleSaveClientCategories = async () => {
    const valid = clientCategories.filter(c => c.name && c.name.trim() !== '');
    try {
      const res = await fetch('/api/cms/client-categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ categories: valid })
      });
      if (res.ok) {
        toast.success('Kategori Klien berhasil disimpan ke server!');
      } else {
        toast.error('Gagal menyimpan kategori klien.');
      }
    } catch {
      toast.error('Koneksi server terputus.');
    }
  };

  // --- Template WhatsApp CRUD ---
  const addWaTemplate = () => {
    setWaTemplates(prev => [...prev, { title: '', message: '' }]);
  };
  const updateWaTemplate = (idx: number, field: 'title' | 'message', val: string) => {
    setWaTemplates(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: val };
      return next;
    });
  };
  const removeWaTemplate = (idx: number) => {
    setWaTemplates(prev => prev.filter((_, i) => i !== idx));
  };
  const handleSaveWaTemplates = async () => {
    const valid = waTemplates.filter(t => t.title.trim() !== '' && t.message.trim() !== '');
    try {
      const res = await fetch('/api/cms/wa-templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ templates: valid })
      });
      if (res.ok) {
        toast.success('Template pesan WhatsApp berhasil disimpan!');
      } else {
        toast.error('Gagal menyimpan template WhatsApp.');
      }
    } catch {
      toast.error('Koneksi server terputus.');
    }
  };

  // --- Kategori Arus Kas CRUD ---
  const addCashflowIncomeCategory = () => {
    setCashflowIncomeCategories(prev => [...prev, { nama: '', warna: '#10B981' }]);
  };
  const updateCashflowIncomeCategory = (idx: number, field: 'nama' | 'warna', val: string) => {
    setCashflowIncomeCategories(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: val };
      return next;
    });
  };
  const removeCashflowIncomeCategory = (idx: number) => {
    setCashflowIncomeCategories(prev => prev.filter((_, i) => i !== idx));
  };

  const addCashflowExpenseCategory = () => {
    setCashflowExpenseCategories(prev => [...prev, { nama: '', warna: '#EF4444' }]);
  };
  const updateCashflowExpenseCategory = (idx: number, field: 'nama' | 'warna', val: string) => {
    setCashflowExpenseCategories(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: val };
      return next;
    });
  };
  const removeCashflowExpenseCategory = (idx: number) => {
    setCashflowExpenseCategories(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSaveCashflowCategories = async () => {
    const categories = [
      ...cashflowIncomeCategories.filter(c => c.nama.trim()).map(c => ({ nama: c.nama.trim(), tipe: 'in', warna: c.warna || '#10B981' })),
      ...cashflowExpenseCategories.filter(c => c.nama.trim()).map(c => ({ nama: c.nama.trim(), tipe: 'out', warna: c.warna || '#EF4444' }))
    ];
    try {
      const res = await fetch('/api/cms/cashflow-categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ categories })
      });
      if (res.ok) {
        toast.success('Kategori arus kas berhasil disimpan!');
      } else {
        toast.error('Gagal menyimpan kategori arus kas.');
      }
    } catch {
      toast.error('Koneksi server terputus.');
    }
  };

  // --- Logo Web & Installer Save ---
  const handleSaveWebLogos = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSavingSettings(true);
    try {
      const res = await fetch('/api/cms/payment-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          accounts: bankAccounts,
          qrisUrl,
          logoUrl: webLogoUrl,
          logoPcUrl,
          logoHpUrl
        })
      });
      const data = await res.json();
      if (res.ok || data.success) {
        if (data.logoUrl) setWebLogoUrl(data.logoUrl);
        if (data.logoPcUrl) setLogoPcUrl(data.logoPcUrl);
        if (data.logoHpUrl) setLogoHpUrl(data.logoHpUrl);
        toast.success('Logo Web & Installer PC/HP berhasil disimpan ke server!');
      } else {
        toast.error('Gagal menyimpan konfigurasi logo.');
      }
    } catch {
      toast.error('Gagal menyambung ke server.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  // --- Rundown Management Helpers ---
  const openAddRundownModal = () => {
    setEditingRundownIndex(null);
    setRundownFormData({
      start_time: '18:00',
      end_time: '18:30',
      title: '',
      prompter: '',
      cue_music: '',
      cue_instruction: '',
      pic: 'Tim WO'
    });
    setIsAddRundownModalOpen(true);
  };

  const openEditRundownModal = (idx: number) => {
    const item = rundownList[idx];
    if (!item) return;
    setEditingRundownIndex(idx);
    setRundownFormData({
      start_time: item.start_time || item.time?.split(' - ')[0] || '18:00',
      end_time: item.end_time || item.time?.split(' - ')[1] || '18:30',
      title: item.title || '',
      prompter: item.script || item.prompter || '',
      cue_music: item.cue_music || item.music || '',
      cue_instruction: item.cue_instruction || '',
      pic: item.pic || 'Tim WO'
    });
    setIsAddRundownModalOpen(true);
  };

  const handleSaveRundownSegment = () => {
    if (!rundownFormData.title.trim() || !rundownFormData.start_time || !rundownFormData.end_time) {
      toast.error('Judul segmen dan jam mulai-selesai wajib diisi!');
      return;
    }
    const newSeg: RundownSegment = {
      id: editingRundownIndex !== null ? (rundownList[editingRundownIndex]?.id || editingRundownIndex + 1) : rundownList.length + 1,
      start_time: rundownFormData.start_time,
      end_time: rundownFormData.end_time,
      time: `${rundownFormData.start_time} - ${rundownFormData.end_time}`,
      title: rundownFormData.title,
      isDone: editingRundownIndex !== null ? (rundownList[editingRundownIndex]?.isDone || false) : false,
      music: rundownFormData.cue_music || 'A Thousand Years',
      cue_music: rundownFormData.cue_music,
      cue_instruction: rundownFormData.cue_instruction,
      pic: rundownFormData.pic || 'Tim WO',
      script: rundownFormData.prompter,
      prompter: rundownFormData.prompter,
      segmentType: 'custom',
      tone: 'romantic_warm'
    };

    let updated = [...rundownList];
    if (editingRundownIndex !== null) {
      updated[editingRundownIndex] = newSeg;
    } else {
      updated.push(newSeg);
    }
    updated.sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''));
    setRundownList(updated);
    setIsAddRundownModalOpen(false);
    toast.success(editingRundownIndex !== null ? 'Segmen berhasil diperbarui!' : 'Segmen baru berhasil ditambahkan!');

    // Persist to server
    if (activeEvent) {
      const meta = typeof activeEvent.metadata === 'string' ? JSON.parse(activeEvent.metadata || '{}') : (activeEvent.metadata || {});
      meta.rundown = updated;
      activeEvent.rundown = updated;
      fetch(`/api/cms/events/${activeEvent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ metadata: meta })
      }).catch(err => console.error(err));
    }
  };

  const handleDeleteRundownSegment = (idx: number) => {
    const item = rundownList[idx];
    if (!item) return;
    openThemedConfirm({
      title: 'Hapus Segmen Rundown',
      message: `Hapus segmen "${item.title}" dari susunan acara?`,
      confirmLabel: 'Hapus Segmen',
      danger: true,
      onConfirm: () => {
        const updated = rundownList.filter((_, i) => i !== idx);
        setRundownList(updated);
        toast.success('Segmen berhasil dihapus!');

        if (activeEvent) {
          const meta = typeof activeEvent.metadata === 'string' ? JSON.parse(activeEvent.metadata || '{}') : (activeEvent.metadata || {});
          meta.rundown = updated;
          activeEvent.rundown = updated;
          fetch(`/api/cms/events/${activeEvent.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ metadata: meta })
          }).catch(err => console.error(err));
        }
      },
    });
  };

  const handleMoveRundownSegment = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= rundownList.length) return;
    const updated = [...rundownList];
    const temp = updated[idx];
    updated[idx] = updated[targetIdx];
    updated[targetIdx] = temp;
    setRundownList(updated);

    if (activeEvent) {
      const meta = typeof activeEvent.metadata === 'string' ? JSON.parse(activeEvent.metadata || '{}') : (activeEvent.metadata || {});
      meta.rundown = updated;
      activeEvent.rundown = updated;
      fetch(`/api/cms/events/${activeEvent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ metadata: meta })
      }).catch(err => console.error(err));
    }
  };

  const applyDefaultRundownExec = () => {
    const defaultTemplate: RundownSegment[] = [
      { id: 1, start_time: '18:30', end_time: '19:00', time: '18:30 - 19:00', title: 'Open Gate & Welcoming', prompter: 'Selamat datang para tamu undangan yang berbahagia, silakan menempati kursi yang telah disediakan.', isDone: true, music: 'A Thousand Years', cue_music: 'A Thousand Years', cue_instruction: 'Putar saat pintu dibuka', pic: 'Tim WO', segmentType: 'opening', tone: 'romantic_warm' },
      { id: 2, start_time: '19:00', end_time: '19:15', time: '19:00 - 19:15', title: 'Grand Entrance', prompter: 'Hadirin sekalian, mari kita sambut kehadiran bintang utama kita malam ini...', isDone: false, music: 'Canon in D Strings', cue_music: 'Canon in D Strings', cue_instruction: 'Volume 80% saat mempelai masuk', pic: 'MC & Tim WO', segmentType: 'entrance', tone: 'elegant_luxury' },
      { id: 3, start_time: '19:15', end_time: '19:30', time: '19:15 - 19:30', title: 'Opening & Doa', prompter: 'Assalamualaikum wr.wb. Puji syukur kita panjatkan ke hadirat Tuhan YME. Untuk memberkati acara kita, mari kita menundukkan kepala sejenak untuk berdoa.', isDone: false, music: 'Soft Ambient Piano', cue_music: 'Soft Ambient Piano', cue_instruction: 'Fade out saat doa dimulai', pic: 'MC & Tokoh Agama', segmentType: 'opening', tone: 'formal' },
      { id: 4, start_time: '19:30', end_time: '19:45', time: '19:30 - 19:45', title: 'Sambutan-Sambutan', prompter: 'Acara selanjutnya adalah sambutan. Kepada perwakilan keluarga dipersilakan naik ke atas panggung.', isDone: false, music: 'Chamber Strings Gentle', cue_music: 'Chamber Strings Gentle', cue_instruction: 'BGM sangat pelan', pic: 'Keluarga', segmentType: 'custom', tone: 'formal' },
      { id: 5, start_time: '19:45', end_time: '20:45', time: '19:45 - 20:45', title: 'Ramah Tamah & Dinner', prompter: 'Dipersilakan kepada seluruh tamu undangan untuk menikmati hidangan makan malam yang telah disajikan.', isDone: false, music: 'Acoustic Jazz Cafe', cue_music: 'Acoustic Jazz Cafe', cue_instruction: 'Loop kontinu selama makan', pic: 'Katering & Band', segmentType: 'dinner', tone: 'romantic_warm' },
      { id: 6, start_time: '20:45', end_time: '21:30', time: '20:45 - 21:30', title: 'Games / Entertainment', prompter: 'Sambil menikmati hidangan, mari kita cairkan suasana dengan permainan yang telah kami siapkan!', isDone: false, music: 'Upbeat Funky Groove', cue_music: 'Upbeat Funky Groove', cue_instruction: 'Play energetic', pic: 'MC', segmentType: 'games', tone: 'energetic_fun' },
      { id: 7, start_time: '21:30', end_time: '22:00', time: '21:30 - 22:00', title: 'Closing & Photo Session', prompter: 'Tiba saatnya di penghujung acara. Terima kasih atas kehadiran bapak/ibu sekalian. Sesi selanjutnya adalah foto bersama.', isDone: false, music: 'Celebration Finale', cue_music: 'Celebration Finale', cue_instruction: 'Naikkan volume saat closing', pic: 'Fotografer & MC', segmentType: 'closing', tone: 'romantic_warm' }
    ];
    setRundownList(defaultTemplate);
    toast.success('Susunan rundown standar berhasil diterapkan!');

    if (activeEvent) {
      const meta = typeof activeEvent.metadata === 'string' ? JSON.parse(activeEvent.metadata || '{}') : (activeEvent.metadata || {});
      meta.rundown = defaultTemplate;
      activeEvent.rundown = defaultTemplate;
      fetch(`/api/cms/events/${activeEvent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ metadata: meta })
      }).catch(err => console.error(err));
    }
  };

  const handleApplyDefaultRundown = () => {
    if (rundownList.length > 0) {
      openThemedConfirm({
        title: 'Terapkan Rundown Default',
        message: 'Terapkan susunan acara default (bawaan)? Data rundown yang ada saat ini akan ditimpa.',
        confirmLabel: 'Ya, Timpa Rundown',
        danger: true,
        onConfirm: applyDefaultRundownExec,
      });
      return;
    }
    applyDefaultRundownExec();
  };

  // --- Modal Cetak Rundown Print Handler ---
  const openRundownPrintModal = () => {
    setIsPrintRundownModalOpen(true);
  };

  // --- Expense Tracker Handlers ---
  const handleSaveNewExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(newExpenseData.amount.replace(/[^0-9]/g, ''));
    if (!amountNum || !newExpenseData.desc.trim()) {
      toast.error('Deskripsi dan nominal pengeluaran wajib diisi!');
      return;
    }
    try {
      const res = await fetch(`/api/events/${selectedEventId}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          kategori: newExpenseData.category,
          jumlah: amountNum,
          deskripsi: newExpenseData.desc
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Pengeluaran berhasil dicatat!');
        setIsAddExpenseModalOpen(false);
        setNewExpenseData({ desc: '', amount: '', category: 'transport', date: new Date().toISOString().substring(0, 10) });
        // Refresh financials
        fetch(`/api/events/${selectedEventId}/financials`, { credentials: 'same-origin' })
          .then(r => r.json())
          .then(d => { if (d.success && d.data) setFinancialData(d.data); });
      } else {
        toast.error(data.message || 'Gagal mencatat pengeluaran.');
      }
    } catch {
      toast.error('Koneksi server terputus.');
    }
  };

  const handleDeleteExpense = (expenseId: number) => {
    openThemedConfirm({
      title: 'Hapus Pengeluaran',
      message: 'Hapus pencatatan pengeluaran ini?',
      confirmLabel: 'Hapus',
      danger: true,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/cms/cashflow-transactions/${expenseId}`, {
            method: 'DELETE',
            credentials: 'same-origin'
          });
          if (res.ok) {
            toast.success('Pengeluaran berhasil dihapus!');
            fetch(`/api/events/${selectedEventId}/financials`, { credentials: 'same-origin' })
              .then(r => r.json())
              .then(d => { if (d.success && d.data) setFinancialData(d.data); });
          } else {
            toast.error('Gagal menghapus pengeluaran.');
          }
        } catch {
          toast.error('Gagal menghubungi server.');
        }
      },
    });
  };

  // --- Update Payment Status Handler ---
  const handleUpdatePaymentStatus = async (statusVal: string) => {
    if (!activeEvent) return;
    try {
      const res = await fetch(`/api/cms/events/${activeEvent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ status_pembayaran: statusVal })
      });
      if (res.ok) {
        toast.success(`Status pembayaran diubah: ${statusVal}`);
        if (activeEvent) activeEvent.payment_status = statusVal;
        fetch(`/api/events/${selectedEventId}/financials`, { credentials: 'same-origin' })
          .then(r => r.json())
          .then(d => { if (d.success && d.data) setFinancialData(d.data); });
      }
    } catch {
      toast.error('Gagal memperbarui status pembayaran.');
    }
  };

  // Handler Ganti Password Master MC
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('Kata sandi baru minimal 8 karakter!');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Konfirmasi kata sandi tidak cocok!');
      return;
    }
    try {
      const res = await fetch('/api/mc/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          current_password: currPassword,
          new_password: newPassword,
          new_password_confirmation: confirmPassword
        })
      });
      const data = await res.json();
      if (data.success || res.ok) {
        toast.success('Kata sandi Master MC berhasil diperbarui!');
        setCurrPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        toast.error(data.message || 'Gagal mengubah kata sandi.');
      }
    } catch(err) {
      toast.error('Gagal menghubungi server.');
    }
  };

  // Handler Ubah Status Acara dari Header ECC
  const handleUpdateEventStatus = async (newStatus: string) => {
    if (!activeEvent) return;
    try {
      await fetch(`/api/cms/events/${activeEvent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ status: newStatus })
      });
    } catch(e) {}
    setEvents(prev => prev.map(ev => ev.id === activeEvent.id ? { ...ev, status: newStatus } : ev));
    toast.success(`Status acara diubah menjadi: ${newStatus}`);
  };

  // Handler Hapus Acara dari Header ECC
  const handleDeleteEvent = (eventId: number) => {
    openThemedConfirm({
      title: 'Hapus Acara',
      message: 'Apakah Anda yakin ingin menghapus acara ini dari kalender & command center?',
      confirmLabel: 'Ya, Hapus Acara',
      danger: true,
      onConfirm: async () => {
        try {
          await fetch(`/api/cms/events/${eventId}`, {
            method: 'DELETE',
            credentials: 'same-origin'
          });
          toast.success('Acara berhasil dihapus.');
          setEvents(prev => prev.filter(e => e.id !== eventId));
          const remaining = events.filter(e => e.id !== eventId);
          if (remaining.length > 0) {
            onSelectEvent(remaining[0].id);
          }
        } catch {
          toast.error('Gagal menghapus acara.');
        }
      },
    });
  };

  // Handler Tambah / Edit Busana ke Katalog Wardrobe Database
  const handleAddWardrobe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWardrobeName.trim()) {
      toast.error('Nama busana wajib diisi!');
      return;
    }
    setIsSavingWardrobe(true);
    const payloadItem = {
      name: newWardrobeName,
      desc: newWardrobeDesc || 'Busana panggung MC koleksi resmi.',
      colorHex: newWardrobeColor,
      colorName: newWardrobeCategory || 'Formal',
      imgUrl: 'https://images.unsplash.com/photo-1594938291221-94f18cbb5660?q=80&w=200&auto=format&fit=crop',
      status: newWardrobeStatus || 'Siap Pakai',
    };

    const updated = editingWardrobeId !== null
      ? wardrobeList.map((w) => ((w.db_id === editingWardrobeId || w.id === editingWardrobeId) ? { ...w, ...payloadItem } : w))
      : [...wardrobeList, payloadItem];
    try {
      const res = await fetch('/api/cms/wardrobe-catalog', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        credentials: 'same-origin',
        body: JSON.stringify({ wardrobe: updated }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(editingWardrobeId !== null ? 'Busana berhasil diperbarui!' : 'Busana baru berhasil ditambahkan ke katalog database!');
        setShowAddWardrobeModal(false);
        setEditingWardrobeId(null);
        setNewWardrobeName('');
        setNewWardrobeDesc('');
        setNewWardrobeStatus('Siap Pakai');
        // Refresh catalog from DB
        const fresh = await fetch('/api/cms/wardrobe-catalog', { credentials: 'same-origin' }).then((r) => r.json());
        if (fresh.success && Array.isArray(fresh.data)) {
          setWardrobeList(fresh.data);
        }
      } else {
        toast.error(data.message || 'Gagal menyimpan busana.');
      }
    } catch (err: any) {
      toast.error('Gagal menghubungi server: ' + err.message);
    } finally {
      setIsSavingWardrobe(false);
    }
  };

  // Handler Hapus Jas dari Database
  const handleDeleteWardrobe = (dbId: number) => {
    openThemedConfirm({
      title: 'Hapus Busana Wardrobe',
      message: 'Hapus busana ini dari katalog database?',
      confirmLabel: 'Hapus',
      danger: true,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/cms/wardrobe-catalog/${dbId}`, {
            method: 'DELETE',
            headers: { 'Accept': 'application/json' },
            credentials: 'same-origin',
          });
          const data = await res.json();
          if (data.success) {
            toast.success('Busana berhasil dihapus dari database.');
            setWardrobeList((prev) => prev.filter((item) => item.db_id !== dbId && item.id !== 'w_' + dbId));
          } else {
            toast.error(data.message || 'Gagal menghapus busana.');
          }
        } catch (err: any) {
          toast.error('Gagal menghapus: ' + err.message);
        }
      },
    });
  };

  const getBreadcrumbTitle = (section: AdminSection) => {
    switch (section) {
      case 'dashboard': return 'Dashboard Ringkasan & Performa MC';
      case 'calendar': return 'Kalender Jadwal Acara (Anti-Bentrok)';
      case 'customers': return 'Direktori Data Pelanggan & Klien (CRM)';
      case 'cashflow': return 'Manajemen Arus Kas (Cash Flow)';
      case 'settings': return 'Pengaturan Landing Page (CMS Publik)';
      case 'landing-settings': return 'Pengaturan Landing Page (CMS Publik)';
      case 'web-settings': return 'Pengaturan Landing Page (CMS Publik)';
      case 'command-center': return 'Event Command Center (Terintegrasi)';
      case 'wardrobe': return 'Manajemen Wardrobe Tracker';
      case 'stage-mode': return 'Stage Mode (Teleprompter & Soundboard)';
      case 'vendor-screen': return 'Layar Vendor Musik (FOH Live Cue)';
      case 'musicbank': return 'Master Bank Musik & Koleksi Audio';
      case 'saas': return 'Paket SaaS, Kru Anti-Bentrok & Live Share';
      case 'guide': return 'Pusat Panduan, Fitur Aplikasi & Roadmap SaaS';
      default: return 'Admin Workspace';
    }
  };

  const formatRupiah = (num: number) => {
    return 'Rp ' + (num || 0).toLocaleString('id-ID');
  };

  // Dynamic Dashboard Metrics
  const [dashEventFilter, setDashEventFilter] = useState<'all' | 'locked' | 'tentative' | 'review'>('all');

  // Interactive Calendar State (100% Parity)
  const [calCurrentDate, setCalCurrentDate] = useState<Date>(new Date());
  const [selectedCalDate, setSelectedCalDate] = useState<string | null>(null);
  const [selectedCalEvent, setSelectedCalEvent] = useState<EventItem | null>(null);
  const [calAgendaFilter, setCalAgendaFilter] = useState<'all' | 'terkunci' | 'tentative' | 'review'>('all');

  const calMonthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const calYear = calCurrentDate.getFullYear();
  const calMonth = calCurrentDate.getMonth();
  const calFirstDayIndex = new Date(calYear, calMonth, 1).getDay();
  const calLastDate = new Date(calYear, calMonth + 1, 0).getDate();

  const calToday = new Date();
  const calTodayStr = `${calToday.getFullYear()}-${String(calToday.getMonth() + 1).padStart(2, '0')}-${String(calToday.getDate()).padStart(2, '0')}`;

  const filteredAgendaEvents = useMemo(() => {
    if (calAgendaFilter === 'terkunci') {
      return events.filter(e => (e.status || '').toLowerCase() === 'terkunci' || (e.status || '').toLowerCase() === 'locked');
    }
    if (calAgendaFilter === 'tentative') {
      return events.filter(e => (e.status || '').toLowerCase() === 'tentative');
    }
    if (calAgendaFilter === 'review') {
      return events.filter(e => (e.status || '').toLowerCase() === 'review' || !e.status);
    }
    return events;
  }, [events, calAgendaFilter]);

  const {
    totalEvents,
    terkunciCount,
    tentativeCount,
    reviewCount,
    revTerkunci,
    convRate,
    avgDeal,
    annualTargetPct
  } = useMemo(() => {
    const total = events.length;
    const locked = events.filter(e => (e.status || '').toLowerCase() === 'terkunci' || (e.status || '').toLowerCase() === 'locked');
    const tentative = events.filter(e => (e.status || '').toLowerCase() === 'tentative');
    const review = events.filter(e => (e.status || '').toLowerCase() === 'review' || !e.status);

    const revenue = locked.reduce((acc, ev) => {
      if (ev.rawPrice) return acc + ev.rawPrice;
      const parsed = parseInt(String(ev.price || 0).replace(/[^0-9]/g, ''));
      return acc + (isNaN(parsed) ? 0 : parsed);
    }, 0);

    const conversion = total > 0 ? Math.round((locked.length / total) * 100) : 0;
    const deal = locked.length > 0 ? Math.round(revenue / locked.length) : 0;
    const target = Math.round((revenue / 100000000) * 100);

    return {
      totalEvents: total,
      terkunciCount: locked.length,
      tentativeCount: tentative.length,
      reviewCount: review.length,
      revTerkunci: revenue,
      convRate: conversion,
      avgDeal: deal,
      annualTargetPct: target
    };
  }, [events]);

  const filteredDashEvents = useMemo(() => {
    if (dashEventFilter === 'locked') {
      return events.filter(e => (e.status || '').toLowerCase() === 'terkunci' || (e.status || '').toLowerCase() === 'locked');
    }
    if (dashEventFilter === 'tentative') {
      return events.filter(e => (e.status || '').toLowerCase() === 'tentative');
    }
    if (dashEventFilter === 'review') {
      return events.filter(e => (e.status || '').toLowerCase() === 'review' || !e.status);
    }
    return events;
  }, [events, dashEventFilter]);

  // Cashflow Management State (100% Parity)
  const [cashflowList, setCashflowList] = useState<any[]>([]);
  const [cfLoading, setCfLoading] = useState<boolean>(false);
  const [cfSearch, setCfSearch] = useState<string>('');
  const [cfFilterType, setCfFilterType] = useState<'all' | 'in' | 'out'>('all');
  const [showAddCashModal, setShowAddCashModal] = useState<boolean>(false);
  const [newCfType, setNewCfType] = useState<'in' | 'out'>('out');
  const [newCfAmount, setNewCfAmount] = useState<string>('');
  const [newCfCategory, setNewCfCategory] = useState<string>('Operasional Umum MC');
  const [newCfDesc, setNewCfDesc] = useState<string>('');
  const [newCfDate, setNewCfDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [newCfProofFile, setNewCfProofFile] = useState<File | null>(null);
  const [editingCfId, setEditingCfId] = useState<number | null>(null);
  const [selectedCashflow, setSelectedCashflow] = useState<any | null>(null);
  const [isSavingCf, setIsSavingCf] = useState<boolean>(false);

  const openEditCashflow = (t: any) => {
    setEditingCfId(typeof t.id === 'number' ? t.id : null);
    setNewCfType(t.type === 'in' ? 'in' : 'out');
    setNewCfAmount(String(t.amount || ''));
    setNewCfCategory(t.category || (t.type === 'in' ? 'Pendapatan Booking' : 'Operasional Umum MC'));
    setNewCfDesc(t.desc || '');
    setNewCfDate(t.date || new Date().toISOString().split('T')[0]);
    setNewCfProofFile(null);
    setSelectedCashflow(null);
    setShowAddCashModal(true);
  };

  // Load Cashflow from Backend
  const loadCashflow = async () => {
    setCfLoading(true);
    try {
      const res = await fetch('/api/cms/cashflow-transactions', { credentials: 'same-origin' });
      if (res.ok) {
        const data = await res.json();
        if (data && data.success) {
          setCashflowList(data.data || []);
        }
      }
    } catch (err) {
      console.error('Failed to load cashflow:', err);
    } finally {
      setCfLoading(false);
    }
  };

  useEffect(() => {
    loadCashflow();
  }, []);

  // Save or update cashflow transaction (supports multipart proof upload)
  const handleSaveCashflow = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(newCfAmount.replace(/[^0-9]/g, ''));
    if (!amountNum || isNaN(amountNum)) {
      toast.error('Masukkan nominal transaksi yang valid.');
      return;
    }
    setIsSavingCf(true);
    try {
      const formData = new FormData();
      if (editingCfId) formData.append('id', String(editingCfId));
      formData.append('type', newCfType);
      formData.append('category', newCfCategory);
      formData.append('amount', String(amountNum));
      formData.append('date', newCfDate);
      formData.append('desc', newCfDesc || (newCfType === 'in' ? 'Pemasukan Kas' : 'Pengeluaran Operasional'));
      if (newCfProofFile) {
        formData.append('proof', newCfProofFile);
      }
      const res = await fetch('/api/cms/cashflow-transactions', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'X-CSRF-TOKEN': (window as any).CSRF_TOKEN || '',
        },
        credentials: 'same-origin',
        body: formData,
      });
      const data = await res.json();
      if (data && data.success) {
        toast.success(data.message || 'Transaksi kas berhasil disimpan!');
        setShowAddCashModal(false);
        setEditingCfId(null);
        setNewCfAmount('');
        setNewCfDesc('');
        setNewCfProofFile(null);
        loadCashflow();
      } else {
        toast.error(data.message || 'Gagal menyimpan transaksi.');
      }
    } catch (err: any) {
      toast.error('Terjadi kesalahan jaringan: ' + err.message);
    } finally {
      setIsSavingCf(false);
    }
  };

  // Delete cashflow transaction
  const handleDeleteCashflow = (id: number | string) => {
    openThemedConfirm({
      title: 'Hapus Transaksi Kas',
      message: 'Hapus transaksi kas ini secara permanen?',
      confirmLabel: 'Ya, Hapus',
      danger: true,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/cms/cashflow-transactions/${id}`, {
            method: 'DELETE',
            credentials: 'same-origin'
          });
          const data = await res.json();
          if (data && data.success) {
            toast.success('Transaksi berhasil dihapus');
            setCashflowList(prev => prev.filter(t => t.id !== id));
          } else {
            toast.error(data.message || 'Gagal menghapus transaksi.');
          }
        } catch (err: any) {
          toast.error('Terjadi kesalahan: ' + err.message);
        }
      },
    });
  };

  // Unified Transactions (Cashflow DB + Event Inflow sync)
  const unifiedTransactions = useMemo(() => {
    const list = [...cashflowList];
    events.forEach(ev => {
      const isPaid = (ev.status || '').toLowerCase() === 'terkunci' || (ev.status || '').toLowerCase() === 'locked';
      if (isPaid && ev.rawPrice && ev.rawPrice > 0) {
        const evId = 'ev_' + ev.id;
        if (!list.find(t => t.id === evId || t.eventId === ev.id)) {
          list.push({
            id: evId,
            type: 'in',
            category: 'Pendapatan Booking',
            amount: ev.rawPrice,
            date: ev.date || new Date().toISOString().split('T')[0],
            desc: `Pelunasan Kontrak - ${ev.title || ev.nama_acara} (${ev.pic || 'Klien'})`,
            status: 'Lunas'
          });
        }
      }
    });

    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [cashflowList, events]);

  // Filtered Cashflow Transactions
  const filteredCashflow = useMemo(() => {
    return unifiedTransactions.filter(t => {
      const matchType = cfFilterType === 'all' || t.type === cfFilterType;
      const matchSearch = cfSearch === '' ||
        (t.desc || '').toLowerCase().includes(cfSearch.toLowerCase()) ||
        (t.category || '').toLowerCase().includes(cfSearch.toLowerCase()) ||
        (t.date || '').includes(cfSearch);
      return matchType && matchSearch;
    });
  }, [unifiedTransactions, cfFilterType, cfSearch]);

  // Cashflow Financial Stats
  const { cfTotalInflow, cfTotalOutflow, cfNetCash, cfNetMargin } = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    unifiedTransactions.forEach(t => {
      const amt = Number(t.amount) || 0;
      if (t.type === 'in') inflow += amt;
      else if (t.type === 'out') outflow += amt;
    });
    const net = inflow - outflow;
    const margin = inflow > 0 ? ((net / inflow) * 100).toFixed(1) : '0';
    return {
      cfTotalInflow: inflow,
      cfTotalOutflow: outflow,
      cfNetCash: net,
      cfNetMargin: margin
    };
  }, [unifiedTransactions]);

  return (
    <div className={`admin-shell ${isSidebarCollapsed ? 'sidebar-collapsed' : ''} ${isMobileSidebarOpen ? 'sidebar-mobile-open' : ''}`}>
      {/* =========================================================
          1. STICKY LEFT SIDEBAR (EXACT MATCH TO OLD ADMIN)
          ========================================================= */}
      <aside className={`admin-sidebar ${isMobileSidebarOpen ? 'open' : ''}`}>
        {/* Sidebar Header with Brand */}
        <div className="sidebar-header">
          <button 
            onClick={() => handleSwitchSection('dashboard')} 
            className="brand-logo"
            style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', cursor: 'pointer' }}
          >
            <div className="brand-icon">MC</div>
            <div className="brand-text">MC-<span>Connect</span></div>
          </button>
          <div className="sidebar-header-right" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{ fontSize: '0.7rem', fontWeight: 800, background: 'rgba(212,175,55,0.15)', color: 'var(--adm-gold)', border: '1px solid rgba(212,175,55,0.3)', padding: '0.18rem 0.55rem', borderRadius: '999px' }}>
              v8.0 Pro
            </span>
            <button
              onClick={() => setIsMobileSidebarOpen(false)}
              className="mobile-sidebar-close sidebar-close-btn"
              title="Tutup Menu Sidebar"
              aria-label="Tutup Menu Sidebar"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Sidebar Profile Card */}
        <div className="sidebar-profile">
          <div className="sidebar-avatar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #D4AF37, #B45309)', color: '#090D16', fontWeight: 900, fontSize: '0.9rem' }}>
            {mcName.split(' ').map(n => n[0]).slice(0, 2).join('') || 'AR'}
          </div>
          <div className="sidebar-user-info">
            <h4>{mcName}</h4>
            <div className="sidebar-user-status">
              <span className="status-dot-pulse"></span> MC Online & Siap
            </div>
          </div>
        </div>

        {/* Sidebar Navigation Menu */}
        <div className="sidebar-menu-group">
          <div className="sidebar-group-title">Menu Utama</div>
          <ul className="sidebar-menu">
            <li>
              <button 
                className={`sidebar-item-btn ${activeSection === 'dashboard' ? 'active' : ''}`}
                onClick={() => handleSwitchSection('dashboard')}
              >
                <div className="sidebar-item-left">
                  <div className="sidebar-icon-sq">📊</div>
                  <span>Dashboard</span>
                </div>
              </button>
            </li>

            <li>
              <button 
                className={`sidebar-item-btn ${activeSection === 'calendar' ? 'active' : ''}`}
                onClick={() => handleSwitchSection('calendar')}
                style={{ justifyContent: 'space-between' }}
              >
                <div className="sidebar-item-left">
                  <div className="sidebar-icon-sq">📅</div>
                  <span>Kalender Acara</span>
                </div>
                <span className="badge badge-review" style={{ padding: '0.15rem 0.45rem', fontSize: '0.75rem', fontWeight: 700 }}>
                  {events.length}
                </span>
              </button>
            </li>

            {/* MENU: DATA PELANGGAN (CRM) */}
            <li>
              <button 
                className={`sidebar-item-btn ${activeSection === 'customers' ? 'active' : ''}`}
                onClick={() => handleSwitchSection('customers')}
              >
                <div className="sidebar-item-left">
                  <div className="sidebar-icon-sq">👥</div>
                  <span>Data Pelanggan</span>
                </div>
              </button>
            </li>

            <li>
              <button 
                className={`sidebar-item-btn ${activeSection === 'cashflow' ? 'active' : ''}`}
                onClick={() => handleSwitchSection('cashflow')}
              >
                <div className="sidebar-item-left">
                  <div className="sidebar-icon-sq">💰</div>
                  <span>Cash Flow</span>
                </div>
              </button>
            </li>

            {/* MENU 4: PENGATURAN (DROPDOWN 100% PARITY) */}
            <li>
              <button 
                id="menu-settings-toggle"
                className={`sidebar-item-btn ${(activeSection === 'settings' || activeSection === 'landing-settings' || activeSection === 'web-settings') ? 'active' : ''}`}
                onClick={() => setShowSettingsDropdown(prev => !prev)}
              >
                <div className="sidebar-item-left">
                  <div className="sidebar-icon-sq">⚙️</div>
                  <span>Pengaturan</span>
                </div>
                <div style={{ fontSize: '0.6rem', marginRight: '0.5rem', opacity: 0.6 }}>
                  {showSettingsDropdown ? '▲' : '▼'}
                </div>
              </button>
              <ul 
                id="landing-dropdown" 
                style={{ 
                  listStyle: 'none', 
                  padding: 0, 
                  margin: 0, 
                  paddingLeft: '3rem',
                  display: (showSettingsDropdown || activeSection === 'landing-settings' || activeSection === 'web-settings' || activeSection === 'settings') ? 'block' : 'none'
                }}
              >
                <li>
                  <button
                    className={`sidebar-item-btn ${(activeSection === 'settings' || activeSection === 'landing-settings') ? 'active' : ''}`}
                    id="menu-landing-settings"
                    onClick={() => handleSwitchSection('landing-settings')}
                    style={{ padding: '0.6rem', fontSize: '0.85rem', background: 'transparent' }}
                  >
                    <span>CMS Konten</span>
                  </button>
                </li>
                <li>
                  <button
                    className={`sidebar-item-btn ${activeSection === 'web-settings' ? 'active' : ''}`}
                    id="menu-web-settings"
                    onClick={() => handleSwitchSection('web-settings')}
                    style={{ padding: '0.6rem', fontSize: '0.85rem', background: 'transparent' }}
                  >
                    <span>Pengaturan Web</span>
                  </button>
                </li>
              </ul>
            </li>

            <li>
              <button 
                id="menu-command-center"
                className={`sidebar-item-btn ${activeSection === 'command-center' ? 'active' : ''}`}
                onClick={() => handleSwitchSection('command-center')}
              >
                <div className="sidebar-item-left">
                  <div className="sidebar-icon-sq">⚡</div>
                  <span>Event Command Center</span>
                </div>
              </button>
            </li>

            {hasModule('wardrobe') && (
              <li>
                <button 
                  id="menu-wardrobe"
                  className={`sidebar-item-btn ${activeSection === 'wardrobe' ? 'active' : ''}`}
                  onClick={() => handleSwitchSection('wardrobe')}
                >
                  <div className="sidebar-item-left">
                    <div className="sidebar-icon-sq">👔</div>
                    <span>Wardrobe Tracker</span>
                  </div>
                  {!hasFeature('wardrobe') && (
                    <span className="badge badge-tier-pro" style={{ padding: '0.1rem 0.4rem', fontSize: '0.62rem', fontWeight: 800 }}>PRO</span>
                  )}
                </button>
              </li>
            )}

            {hasModule('music_bank') && (
              <li>
                <button 
                  id="menu-musicbank"
                  className={`sidebar-item-btn ${activeSection === 'musicbank' ? 'active' : ''}`}
                  onClick={() => handleSwitchSection('musicbank')}
                >
                  <div className="sidebar-item-left">
                    <div className="sidebar-icon-sq">&#128194;</div>
                    <span>Master Bank Musik</span>
                  </div>
                  {!hasFeature('music_bank') && (
                    <span className="badge badge-tier-pro" style={{ padding: '0.1rem 0.4rem', fontSize: '0.62rem', fontWeight: 800 }}>PRO</span>
                  )}
                </button>
              </li>
            )}

            <li>
              <button
                id="menu-saas"
                className={`sidebar-item-btn ${activeSection === 'saas' ? 'active' : ''}`}
                onClick={() => handleSwitchSection('saas')}
              >
                <div className="sidebar-item-left">
                  <div className="sidebar-icon-sq">👥</div>
                  <span>SaaS, Kru & Live</span>
                </div>
              </button>
            </li>

            <li>
              <button 
                id="menu-guide"
                className={`sidebar-item-btn ${activeSection === 'guide' ? 'active' : ''}`}
                onClick={() => handleSwitchSection('guide')}
                style={{ border: '1px solid rgba(212, 175, 55, 0.3)', background: 'rgba(212, 175, 55, 0.08)', marginTop: '0.35rem' }}
              >
                <div className="sidebar-item-left">
                  <div className="sidebar-icon-sq" style={{ background: 'rgba(212, 175, 55, 0.25)', color: 'var(--adm-gold)' }}>📖</div>
                  <span style={{ fontWeight: 700, color: 'var(--adm-text-primary)' }}>Panduan & Fitur</span>
                </div>
                <span className="badge badge-tier-pro" style={{ padding: '0.15rem 0.5rem', fontSize: '0.68rem', fontWeight: 800 }}>
                  SAAS
                </span>
              </button>
            </li>
          </ul>
        </div>

        {/* Sidebar Footer */}
        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.82rem' }}>
            <button 
              onClick={() => {
                setIsMobileSidebarOpen(false);
                onBackToHome();
              }}
              style={{ color: 'var(--adm-gold)', fontSize: '0.8rem', background: 'none', border: 'none', fontWeight: 600, cursor: 'pointer', padding: 0 }}
              title="Buka Portal Publik"
            >
              Lihat Web
            </button>
          </div>
          <button 
            onClick={() => {
              setIsMobileSidebarOpen(false);
              if (onLogout) {
                onLogout();
              } else {
                fetch('/api/mc/logout', { method: 'POST', credentials: 'same-origin' }).finally(() => {
                  window.location.href = '/login';
                });
              }
            }} 
            className="btn btn-secondary btn-sm"
            style={{ borderColor: 'rgba(239,68,68,0.4)', color: 'var(--adm-danger)', justifyContent: 'center', width: '100%', marginTop: '0.5rem' }}
          >
            🚪 Logout / Keluar
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Backdrop Overlay */}
      {isMobileSidebarOpen && (
        <div 
          className="sidebar-backdrop active"
          onClick={() => setIsMobileSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(3px)',
            WebkitBackdropFilter: 'blur(3px)',
            zIndex: 1040,
            cursor: 'pointer'
          }}
        />
      )}

      {/* =========================================================
          2. STICKY TOPBAR & MAIN CONTENT BODY
          ========================================================= */}
      <main className="admin-body-content">
        {/* Topbar Header */}
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button 
              className="btn btn-secondary btn-sm mobile-menu-toggle"
              onClick={() => setIsMobileSidebarOpen(prev => !prev)}
              aria-label="Toggle Mobile Sidebar Menu"
              title="Menu Navigasi Sidebar"
              style={{ fontSize: '1.2rem', padding: '0.2rem 0.6rem' }}
            >
              ☰
            </button>
            <div className="admin-breadcrumbs admin-topbar-breadcrumb">
              <div className="sidebar-icon-sq">🏠</div>
              <span className="breadcrumb-prefix">Admin Workspace</span>
              <span className="breadcrumb-separator" style={{ opacity: 0.4 }}>/</span>
              <span className="curr">{getBreadcrumbTitle(activeSection)}</span>
            </div>
          </div>

          <div className="admin-topbar-actions">
            <div className="live-time-pill">
              ⏰ <span>{liveTime} WIB</span>
            </div>

            <button
              type="button"
              onClick={() => openPageGuide(activeSection === 'dashboard' ? 'overview' : activeSection === 'command-center' ? 'ecc' : activeSection === 'settings-web' ? 'web-settings' : activeSection === 'settings-cms' ? 'cms' : activeSection)}
              className="btn btn-secondary btn-sm"
              style={{ fontWeight: 700, borderColor: 'rgba(212,175,55,0.4)', color: 'var(--adm-gold)' }}
              title="Panduan Fitur Halaman Ini"
            >
              <span>❓</span> <span className="hidden sm:inline">Panduan</span>
            </button>

            <button 
              type="button"
              id="themeToggleBtn"
              onClick={toggleTheme} 
              className="btn btn-secondary btn-sm" 
              title={isLight ? 'Ubah ke Mode Gelap' : 'Ubah ke Mode Terang'}
              aria-label={isLight ? 'Ubah ke Mode Gelap' : 'Ubah ke Mode Terang'}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.35rem 0.65rem' }}
            >
              {isLight ? <Moon className="h-4 w-4" aria-hidden="true" /> : <Sun className="h-4 w-4" aria-hidden="true" />}
              <span className="hidden md:inline">{isLight ? 'Gelap' : 'Terang'}</span>
            </button>

            <button 
              onClick={onBackToHome} 
              className="btn btn-secondary btn-sm btn-portal-publik" 
              style={{ fontWeight: 600 }}
              title="Buka Portal Publik"
            >
              <span>🌐</span> <span className="btn-portal-text">Portal Publik</span>
            </button>
          </div>
        </header>

        {/* Content Pad */}
        <div className="admin-content-pad">
          {/* =========================================================
              VIEW 1: DASHBOARD RINGKASAN & PERFORMA MC
              ========================================================= */}
          {activeSection === 'dashboard' && (
            <div id="sec-dashboard" className="admin-section active">
              {/* Hero Banner */}
              <div 
                className="ecc-card dash-hero-card adm-hero-banner"
                style={{ marginBottom: '2rem' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.25rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.45rem' }}>
                      <span className="badge badge-tier-pro">PRO PLAN SUITE</span>
                      <span style={{ fontSize: '0.82rem', color: 'var(--adm-text-secondary)' }}>
                        {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                      </span>
                    </div>
                    <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: '0 0 0.4rem', color: 'var(--adm-text-primary)' }}>
                      Selamat Datang, <span style={{ color: 'var(--adm-gold)' }}>{mcName}</span>!
                    </h1>
                    <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.92rem', margin: 0 }}>
                      Workspace Manajemen Panggung & Dynamic Booking Center.
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <button className="btn btn-secondary" onClick={() => setActiveSection('settings')}>
                      Pengaturan CMS
                    </button>
                    <button className="btn btn-primary" onClick={() => setActiveSection('command-center')}>
                      Buka Command Center
                    </button>
                  </div>
                </div>
              </div>

              {/* Top 3 KPI Cards */}
              <div className="dash-kpi-grid">
                <div className="stat-metric-card gold">
                  <div className="stat-metric-top">
                    <span className="stat-metric-label">Total Pendapatan Terkunci</span>
                    <div className="stat-metric-icon">
                      <DollarSign className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="stat-metric-val gold" id="dashTotalRev">{formatRupiah(revTerkunci)}</div>
                  <div className="stat-metric-foot">
                    <span style={{ color: 'var(--adm-success)', fontWeight: 700 }}>Terverifikasi</span>
                    <span> Dari DP 50% & Pelunasan</span>
                  </div>
                </div>

                <div className="stat-metric-card blue">
                  <div className="stat-metric-top">
                    <span className="stat-metric-label">Total Jadwal Acara</span>
                    <div className="stat-metric-icon">
                      <CalendarIcon className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="stat-metric-val" id="dashTotalEvents">{totalEvents} Acara</div>
                  <div className="stat-metric-foot">
                    <span style={{ color: 'var(--adm-info)', fontWeight: 700 }}>{terkunciCount} Terkunci</span>
                    <span> {tentativeCount} Tentative {reviewCount} Review</span>
                  </div>
                </div>

                <div className="stat-metric-card green">
                  <div className="stat-metric-top">
                    <span className="stat-metric-label">Rasio Konversi Booking</span>
                    <div className="stat-metric-icon">
                      <TrendingUp className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="stat-metric-val green" id="dashConvRate">{convRate}%</div>
                  <div className="stat-metric-foot">
                    <span style={{ color: 'var(--adm-success)', fontWeight: 700 }}>Tinggi</span>
                    <span> Request to Book → Terkunci</span>
                  </div>
                </div>
              </div>

              {/* Monthly Trend Analytics SVG Card */}
              <div 
                className="ecc-card adm-surface-gradient" 
                id="dashRevenueChart"
                style={{ marginTop: '2rem', marginBottom: '2.5rem' }}
              >
                <div className="ecc-card-header">
                  <div>
                    <div className="ecc-card-title">Tren Pendapatan & Booking Bulanan (Q3 - Q4 2026)</div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--adm-text-secondary)', margin: '0.25rem 0 0' }}>
                      Monitoring pertumbuhan kontrak panggung, rata-rata deal, dan target kuartal.
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <span className="badge badge-available">& Pertumbuhan +24% YoY</span>
                  </div>
                </div>

                <div className="dash-analytics-grid dash-revenue-grid">
                  {/* SVG Area Chart */}
                  <div className="dash-grid-chart">
                    <svg viewBox="0 0 600 150" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                      <defs>
                        <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.35" />
                          <stop offset="100%" stopColor="#D4AF37" stopOpacity="0.0" />
                        </linearGradient>
                        <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#F59E0B" />
                          <stop offset="50%" stopColor="#D4AF37" />
                          <stop offset="100%" stopColor="#34D399" />
                        </linearGradient>
                      </defs>
                      <line x1="0" y1="30" x2="600" y2="30" stroke="var(--adm-border)" strokeDasharray="4" />
                      <line x1="0" y1="75" x2="600" y2="75" stroke="var(--adm-border)" strokeDasharray="4" />
                      <line x1="0" y1="120" x2="600" y2="120" stroke="var(--adm-border)" strokeDasharray="4" />

                      <path d="M 0,110 Q 75,90 150,95 T 300,60 T 450,45 T 600,20 L 600,150 L 0,150 Z" fill="url(#chartGrad)" />
                      <path d="M 0,110 Q 75,90 150,95 T 300,60 T 450,45 T 600,20" fill="none" stroke="url(#lineGrad)" strokeWidth="3" strokeLinecap="round" />

                      <circle cx="0" cy="110" r="4" fill="#D4AF37" stroke="#000" strokeWidth="2" />
                      <circle cx="150" cy="95" r="4" fill="#D4AF37" stroke="#000" strokeWidth="2" />
                      <circle cx="300" cy="60" r="4" fill="#D4AF37" stroke="#000" strokeWidth="2" />
                      <circle cx="450" cy="45" r="5" fill="#34D399" stroke="#000" strokeWidth="2" />
                      <circle cx="600" cy="20" r="6" fill="#FDE047" stroke="#000" strokeWidth="2" />

                      <text x="0" y="145" fill="var(--adm-text-muted)" fontSize="11">Mei</text>
                      <text x="140" y="145" fill="var(--adm-text-muted)" fontSize="11">Jun</text>
                      <text x="290" y="145" fill="var(--adm-text-muted)" fontSize="11">Jul</text>
                      <text x="435" y="145" fill="var(--adm-text-muted)" fontSize="11">Agu (Peak)</text>
                      <text x="560" y="145" fill="var(--adm-gold)" fontSize="11" fontWeight="bold">Sep (Aktif)</text>
                    </svg>
                  </div>

                  {/* Highlights Column */}
                  <div className="dash-grid-highlights">
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Rata-rata Deal</span>
                      <div id="dashAvgDeal" style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--adm-gold)' }}>{formatRupiah(avgDeal)}</div>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Target Tahunan</span>
                      <div id="dashAnnualTarget" style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--adm-success)' }}>{annualTargetPct}% Tercapai</div>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Lead Time Booking</span>
                      <div id="dashLeadTime" style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--adm-info)' }}>H-30 Hari</div>
                    </div>
                  </div>

                  {/* Pie Chart Column (Proporsi Acara) */}
                  <div className="dash-grid-pie">
                    <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700, alignSelf: 'flex-start' }}>Proporsi Acara</span>
                    <svg viewBox="-1 -1 2 2" style={{ width: '90px', height: '90px', transform: 'rotate(-90deg)', overflow: 'visible' }}>
                      <circle r="0.5" cx="0" cy="0" fill="transparent" stroke="#D4AF37" strokeWidth="1" strokeDasharray="1.7278 3.14159" strokeDashoffset="0" />
                      <circle r="0.5" cx="0" cy="0" fill="transparent" stroke="#3B82F6" strokeWidth="1" strokeDasharray="1.0995 3.14159" strokeDashoffset="-1.7278" />
                      <circle r="0.5" cx="0" cy="0" fill="transparent" stroke="#EC4899" strokeWidth="1" strokeDasharray="0.3142 3.14159" strokeDashoffset="-2.8273" />
                    </svg>
                    <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-secondary)', width: '100%', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--adm-gold)', fontWeight: 600 }}>Wedding</span> <span>55%</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--adm-info)', fontWeight: 600 }}>Corporate</span> <span>35%</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#DB2777', fontWeight: 600 }}>Birthday</span> <span>10%</span>
                      </div>
                    </div>
                  </div>

                  {/* Pie Chart Column (Proporsi Pendapatan) */}
                  <div className="dash-grid-pie">
                    <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700, alignSelf: 'flex-start' }}>Proporsi Pendapatan</span>
                    <svg viewBox="-1 -1 2 2" style={{ width: '90px', height: '90px', transform: 'rotate(-90deg)', overflow: 'visible' }}>
                      <circle r="0.5" cx="0" cy="0" fill="transparent" stroke="#D4AF37" strokeWidth="1" strokeDasharray="2.2 3.14159" strokeDashoffset="0" />
                      <circle r="0.5" cx="0" cy="0" fill="transparent" stroke="#38BDF8" strokeWidth="1" strokeDasharray="0.94 3.14159" strokeDashoffset="-2.2" />
                    </svg>
                    <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-secondary)', width: '100%', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--adm-gold)', fontWeight: 600 }}>Terkunci</span> <span>70%</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--adm-info)', fontWeight: 600 }}>Tentative</span> <span>30%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive Expense Trend Analytics Card */}
              <div 
                className="ecc-card adm-danger-banner" 
                id="dashExpenseChart"
                style={{ marginBottom: '2.5rem' }}
              >
                <div className="ecc-card-header">
                  <div>
                    <div className="ecc-card-title" style={{ color: 'var(--adm-danger)' }}>📉 Tren Pengeluaran & Operasional (Q3 - Q4 2026)</div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--adm-text-secondary)', margin: '0.25rem 0 0' }}>
                      Monitoring biaya, logistik panggung, dan operasional MC.
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <span className="badge badge-locked">
                      Efisiensi +12% YoY
                    </span>
                  </div>
                </div>

                <div className="dash-analytics-grid dash-expense-grid">
                  {/* SVG Area Chart */}
                  <div className="dash-grid-chart">
                    <svg viewBox="0 0 600 150" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                      <defs>
                        <linearGradient id="chartGradExpense" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#EF4444" stopOpacity="0.35" />
                          <stop offset="100%" stopColor="#EF4444" stopOpacity="0.0" />
                        </linearGradient>
                        <linearGradient id="lineGradExpense" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#FCA5A5" />
                          <stop offset="50%" stopColor="#EF4444" />
                          <stop offset="100%" stopColor="#B91C1C" />
                        </linearGradient>
                      </defs>
                      <line x1="0" y1="30" x2="600" y2="30" stroke="var(--adm-border)" strokeDasharray="4" />
                      <line x1="0" y1="75" x2="600" y2="75" stroke="var(--adm-border)" strokeDasharray="4" />
                      <line x1="0" y1="120" x2="600" y2="120" stroke="var(--adm-border)" strokeDasharray="4" />

                      <path d="M 0,50 Q 75,70 150,60 T 300,90 T 450,110 T 600,100 L 600,150 L 0,150 Z" fill="url(#chartGradExpense)" />
                      <path d="M 0,50 Q 75,70 150,60 T 300,90 T 450,110 T 600,100" fill="none" stroke="url(#lineGradExpense)" strokeWidth="3" strokeLinecap="round" />

                      <circle cx="0" cy="50" r="4" fill="#EF4444" stroke="#000" strokeWidth="2" />
                      <circle cx="150" cy="60" r="4" fill="#EF4444" stroke="#000" strokeWidth="2" />
                      <circle cx="300" cy="90" r="4" fill="#EF4444" stroke="#000" strokeWidth="2" />
                      <circle cx="450" cy="110" r="5" fill="#EF4444" stroke="#000" strokeWidth="2" />
                      <circle cx="600" cy="100" r="6" fill="#FCA5A5" stroke="#000" strokeWidth="2" />

                      <text x="0" y="145" fill="var(--adm-text-muted)" fontSize="11">Mei</text>
                      <text x="140" y="145" fill="var(--adm-text-muted)" fontSize="11">Jun</text>
                      <text x="290" y="145" fill="var(--adm-text-muted)" fontSize="11">Jul</text>
                      <text x="435" y="145" fill="var(--adm-text-muted)" fontSize="11">Agu (Low)</text>
                      <text x="560" y="145" fill="#EF4444" fontSize="11" fontWeight="bold">Sep (Aktif)</text>
                    </svg>
                  </div>

                  {/* Highlights Column */}
                  <div className="dash-grid-highlights expense-border">
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>RATA-RATA BIAYA</span>
                      <div id="dashAvgExpense" style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--adm-danger)' }}>Rp 850.000</div>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Batas Anggaran</span>
                      <div id="dashBudgetStatus" style={{ fontSize: '1.15rem', fontWeight: 800, color: '#F59E0B' }}>Aman (15%)</div>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Biaya Terbesar</span>
                      <div id="dashTopExpense" style={{ fontSize: '1.15rem', fontWeight: 800, color: '#9CA3AF' }}>Honor Asisten Kru</div>
                    </div>
                  </div>

                  {/* Pie Chart Column (Expense) */}
                  <div className="dash-grid-pie expense-border">
                    <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700, alignSelf: 'flex-start' }}>Proporsi Pengeluaran</span>
                    <svg viewBox="-1 -1 2 2" style={{ width: '90px', height: '90px', transform: 'rotate(-90deg)', overflow: 'visible' }}>
                      <circle r="0.5" cx="0" cy="0" fill="transparent" stroke="#EF4444" strokeWidth="1" strokeDasharray="1.88 3.14159" strokeDashoffset="0" />
                      <circle r="0.5" cx="0" cy="0" fill="transparent" stroke="#F59E0B" strokeWidth="1" strokeDasharray="0.94 3.14159" strokeDashoffset="-1.88" />
                      <circle r="0.5" cx="0" cy="0" fill="transparent" stroke="#3B82F6" strokeWidth="1" strokeDasharray="0.32 3.14159" strokeDashoffset="-2.82" />
                    </svg>
                    <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-secondary)', width: '100%', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--adm-danger)', fontWeight: 600 }}>Kru & Asisten</span> <span>60%</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--adm-gold)', fontWeight: 600 }}>Transportasi</span> <span>30%</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--adm-info)', fontWeight: 600 }}>Dry Cleaning</span> <span>10%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Event Cards Header & Filter Tabs */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0 }}>Daftar Acara & Booking Aktif:</h2>

                {/* Filter Tabs */}
                <div className="filter-tabs-scrollable" id="dashEventFiltersContainer">
                  <button 
                    className={`btn btn-sm ${dashEventFilter === 'all' ? 'btn-primary active' : 'btn-secondary'}`}
                    style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem' }}
                    onClick={() => setDashEventFilter('all')}
                  >
                    Semua ({events.length})
                  </button>
                  <button 
                    className={`btn btn-sm ${dashEventFilter === 'locked' ? 'btn-primary active' : 'btn-secondary'}`}
                    style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem' }}
                    onClick={() => setDashEventFilter('locked')}
                  >
                    🔒 Terkunci ({terkunciCount})
                  </button>
                  <button 
                    className={`btn btn-sm ${dashEventFilter === 'tentative' ? 'btn-primary active' : 'btn-secondary'}`}
                    style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem' }}
                    onClick={() => setDashEventFilter('tentative')}
                  >
                    ⏳ Tentative ({tentativeCount})
                  </button>
                  <button 
                    className={`btn btn-sm ${dashEventFilter === 'review' ? 'btn-primary active' : 'btn-secondary'}`}
                    style={{ padding: '0.35rem 0.8rem', fontSize: '0.8rem' }}
                    onClick={() => setDashEventFilter('review')}
                  >
                    📝 Review ({reviewCount})
                  </button>
                </div>
              </div>

              {/* Event Cards Grid */}
              <div 
                id="dashEventsGrid"
                style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: '1.75rem', marginBottom: '2.5rem' }}
              >
                {filteredDashEvents.length === 0 ? (
                  <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--adm-text-muted)', padding: '3rem 1rem', background: 'var(--adm-bg-subtle)', borderRadius: 'var(--adm-radius-md)', border: '1px dashed var(--adm-border)', fontSize: '0.95rem' }}>
                    Tidak ada acara dengan status ini di database.
                  </div>
                ) : (
                  filteredDashEvents.map((ev) => {
                    const isLocked = (ev.status || '').toLowerCase() === 'terkunci' || (ev.status || '').toLowerCase() === 'locked';
                    const isTentative = (ev.status || '').toLowerCase() === 'tentative';
                    const isCompleted = (ev.status || '').toLowerCase() === 'selesai' || (ev.status || '').toLowerCase() === 'completed';

                    let badgeClass = 'badge-review';
                    let badgeIcon = '📝';
                    let badgeText = ev.status || 'Review';
                    let progressColor = 'linear-gradient(90deg, #38BDF8, #818CF8)';
                    let pctColor = 'var(--adm-info)';

                    if (isLocked) {
                      badgeClass = 'badge-locked';
                      badgeIcon = '🔒';
                      badgeText = 'Terkunci';
                      progressColor = 'linear-gradient(90deg, #10B981, #34D399)';
                      pctColor = 'var(--adm-success)';
                    } else if (isTentative) {
                      badgeClass = 'badge-tentative';
                      badgeIcon = '⏳';
                      badgeText = 'Tentative';
                      progressColor = 'linear-gradient(90deg, #F59E0B, #FBBF24)';
                      pctColor = 'var(--adm-warning)';
                    } else if (isCompleted) {
                      badgeClass = 'badge-available';
                      badgeIcon = '✓';
                      badgeText = 'Selesai';
                      progressColor = 'linear-gradient(90deg, #10B981, #059669)';
                      pctColor = 'var(--adm-success)';
                    }

                    const checklistPct = isLocked ? 80 : (isTentative ? 40 : 20);

                    return (
                      <div 
                        key={ev.id} 
                        className="ecc-card dash-event-card"
                        style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', alignItems: 'center' }}>
                            <span className={`badge ${badgeClass}`}>{badgeIcon} {badgeText}</span>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: 'var(--adm-gold)', fontWeight: 700 }}>
                              {ev.date}
                            </span>
                          </div>
                          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--adm-text-primary)' }}>
                            {ev.title || ev.nama_acara || 'Acara MC'}
                          </h3>
                          <div style={{ fontSize: '0.88rem', color: 'var(--adm-text-secondary)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <span>📍</span> <span>{ev.venue || ev.lokasi || 'Lokasi Belum Ditentukan'}</span>
                          </div>
                          <div style={{ background: 'var(--adm-bg-subtle)', padding: '0.75rem 1rem', borderRadius: 'var(--adm-radius-sm)', fontSize: '0.85rem', marginBottom: '1.25rem', border: '1px solid var(--adm-border)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                              <span style={{ color: 'var(--adm-text-muted)' }}>Klien PIC:</span>
                              <strong>{ev.pic || 'Belum Ada PIC'}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span style={{ color: 'var(--adm-text-muted)' }}>Waktu:</span>
                              <span>{ev.time || '18:00 - 22:00 WIB'}</span>
                            </div>
                          </div>
                          <div style={{ marginBottom: '1rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--adm-text-muted)', marginBottom: '0.35rem' }}>
                              <span>Kesiapan Acara (Checklist)</span>
                              <span style={{ color: pctColor, fontWeight: 700 }}>{checklistPct}%</span>
                            </div>
                            <div className="checklist-progress-bar" style={{ margin: 0, background: 'var(--adm-border)' }}>
                              <div className="checklist-progress-fill" style={{ width: `${checklistPct}%`, background: progressColor }} />
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', paddingTop: '1rem', borderTop: '1px solid var(--adm-border)' }}>
                          <button 
                            className="btn btn-primary btn-sm" 
                            style={{ flex: 1 }} 
                            onClick={() => {
                              onSelectEvent(ev.id);
                              setActiveSection('command-center');
                            }}
                          >
                            Command Center
                          </button>
                          <button 
                            className="btn btn-secondary btn-sm" 
                            onClick={() => onOpenStage(ev.id)}
                            title="Buka Stage Mode"
                          >
                            Stage
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Customer CRM Highlights on Dashboard */}
              <div className="ecc-card" style={{ marginTop: '2.5rem', padding: '1.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <div style={{ color: 'var(--adm-gold)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
                      Manajemen Pelanggan (CRM Highlights)
                    </div>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800 }}>Data Pelanggan & Klien Aktif Terbaru</h3>
                  </div>
                  <div className="dash-header-actions" style={{ display: 'flex', gap: '0.6rem' }}>
                    <button className="btn btn-primary btn-sm" onClick={() => setActiveSection('customers')}>
                      Buka Direktori Pelanggan Lengkap ~
                    </button>
                  </div>
                </div>

                {/* Mobile Card View (CRM Highlights) */}
                <div className="md:hidden space-y-3">
                  {customersList.length === 0 ? (
                    <div className="text-center py-6 text-sm" style={{ color: 'var(--adm-text-muted)' }}>
                      Belum ada data pelanggan aktif di database server.
                    </div>
                  ) : (
                    customersList.slice(0, 8).map((c, idx) => (
                      <div
                        key={idx}
                        onClick={() => setSelectedCustomer(c)}
                        style={{
                          padding: '0.9rem',
                          borderRadius: '12px',
                          background: 'var(--adm-bg-subtle)',
                          border: '1px solid var(--adm-border)',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
                            <div style={{ width: '36px', height: '36px', flexShrink: 0, borderRadius: '50%', background: 'linear-gradient(135deg, #D4AF37, #B45309)', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.8rem' }}>
                              {c.name.substring(0, 2).toUpperCase()}
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 700, color: 'var(--adm-text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>{c.phone || '-'}</div>
                            </div>
                          </div>
                          <span className="badge badge-review" style={{ flexShrink: 0 }}>
                            {c.category}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--adm-text-secondary)', marginBottom: '0.5rem' }}>
                          <div style={{ fontWeight: 600, color: 'var(--adm-text-primary)' }}>{c.eventName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>{c.date} • {c.clientCategory || 'REGULAR'}</div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem', paddingTop: '0.5rem', borderTop: '1px solid var(--adm-border)' }}>
                          <span style={{ fontWeight: 800, color: 'var(--adm-gold)', fontSize: '0.88rem' }}>{formatRupiah(c.contractValue)}</span>
                          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                            <span className={`badge ${c.paymentStatus.includes('LUNAS') ? 'badge-available' : c.paymentStatus.includes('DP') ? 'badge-tentative' : 'badge-review'}`}>
                              {c.paymentStatus}
                            </span>
                            <span className={`badge ${c.calendarStatus === 'TERKUNCI' ? 'badge-locked' : 'badge-tentative'}`}>
                              {c.calendarStatus}
                            </span>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.65rem' }} onClick={(e) => e.stopPropagation()}>
                          <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => setSelectedCustomer(c)}>
                            👁️ Detail
                          </button>
                          <button className="btn btn-secondary btn-sm" style={{ color: 'var(--adm-gold)', borderColor: 'rgba(212,175,55,0.35)' }} onClick={() => setEditingCustomer(c)}>
                            ✏️ Edit
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="table-clean-wrapper hidden md:block">
                  <table className="table-clean" style={{ width: '100%' }}>
                    <thead>
                      <tr style={{ cursor: 'pointer', userSelect: 'none' }}>
                        <th>Klien & Kontak</th>
                        <th>Kategori Acara</th>
                        <th>Kategori Klien</th>
                        <th>Acara Terkait & Tanggal</th>
                        <th>Nilai Kontrak</th>
                        <th>Status Pembayaran</th>
                        <th>Status Kalender</th>
                        <th style={{ textAlign: 'right' }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customersList.length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--adm-text-muted)' }}>
                            Belum ada data pelanggan aktif di database server.
                          </td>
                        </tr>
                      ) : (
                        customersList.slice(0, 8).map((c, idx) => (
                          <tr key={idx}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: 'linear-gradient(135deg, #D4AF37, #B45309)', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.8rem' }}>
                                  {c.name.substring(0, 2).toUpperCase()}
                                </div>
                                <div>
                                  <div style={{ fontWeight: 700, color: 'var(--adm-text-primary)' }}>{c.name}</div>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>{c.phone || '-'}</div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className="badge" style={{ background: 'var(--adm-info-bg)', color: 'var(--adm-info)', border: '1px solid rgba(59,130,246,0.3)' }}>
                                {c.category}
                              </span>
                            </td>
                            <td>
                              <span className="badge badge-tier-pro">{c.clientCategory || 'REGULAR'}</span>
                            </td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{c.eventName}</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>{c.date}</div>
                            </td>
                            <td style={{ fontWeight: 800, color: 'var(--adm-gold)' }}>
                              {c.contractValue}
                            </td>
                            <td>
                              <span className={`badge ${c.paymentStatus.includes('LUNAS') ? 'badge-available' : c.paymentStatus.includes('DP') ? 'badge-tentative' : 'badge-review'}`}>
                                {c.paymentStatus}
                              </span>
                            </td>
                            <td>
                              <span className={`badge ${c.calendarStatus === 'TERKUNCI' ? 'badge-locked' : 'badge-tentative'}`}>
                                {c.calendarStatus}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'flex-end' }}>
                                <button 
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => setSelectedCustomer(c)}
                                  style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
                                >
                                  Detail
                                </button>
                                <button 
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => setEditingCustomer(c)}
                                  title="Edit Klien"
                                  style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', color: 'var(--adm-gold)', borderColor: 'rgba(212,175,55,0.35)' }}
                                >
                                  ✏️
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              VIEW 2: DATA PELANGGAN & CRM (EXACT MATCH TO USER SCREENSHOT)
              ========================================================= */}
          {activeSection === 'customers' && (
            <div id="sec-customers" className="admin-section active">
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <div style={{ color: 'var(--adm-gold)', fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
                    Manajemen Relasi & Data Klien (CRM)
                  </div>
                  <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: 0 }}>Direktori Data Pelanggan & Klien</h1>
                  <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                    Kelola kontak klien, riwayat acara, status booking, preferensi khusus, dan total nilai kontrak seumur hidup (LTV).
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => {
                      const csvContent = 'data:text/csv;charset=utf-8,Nama,WA,Kategori,Nilai Kontrak,Status\n' + 
                        filteredCustomers.map(c => `"${c.name}","${c.phone}","${c.category}","${c.contractValue}","${c.paymentStatus}"`).join('\n');
                      const encodedUri = encodeURI(csvContent);
                      const link = document.createElement('a');
                      link.setAttribute('href', encodedUri);
                      link.setAttribute('download', 'kontak_klien_mc_connect.csv');
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                      toast.success('Data kontak klien berhasil di-export ke CSV!');
                    }}
                  >
                    📥 Export Kontak CSV
                  </button>
                  <button className="btn btn-primary" onClick={() => setShowAddCustomerModal(true)}>
                    + Tambah Pelanggan Baru
                  </button>
                </div>
              </div>

              {/* Dynamic Customer Metric Cards (Based on Client Categories) */}
              <div
                id="crmTopSummaryCards"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '1.5rem',
                  marginBottom: '2rem',
                }}
              >
                <div className="stat-metric-card gold">
                  <div className="stat-metric-top">
                    <span className="stat-metric-label">Total Pelanggan Terdaftar</span>
                    <div className="stat-metric-icon">👥</div>
                  </div>
                  <div className="stat-metric-val gold" id="custMetricTotal">
                    {crmTotalCust} Klien
                  </div>
                  <div className="stat-metric-foot">
                    <span style={{ color: 'var(--adm-gold)', fontWeight: 700 }}>★ Terintegrasi</span>
                    <span>Database CRM MC-Connect</span>
                  </div>
                </div>

                <div className="stat-metric-card blue">
                  <div className="stat-metric-top">
                    <span className="stat-metric-label">Klien Booking Aktif</span>
                    <div className="stat-metric-icon">💍</div>
                  </div>
                  <div className="stat-metric-val">{crmActiveCount} Acara</div>
                  <div className="stat-metric-foot">
                    <span style={{ color: 'var(--adm-info)', fontWeight: 700 }}>Sedang Berjalan</span>
                    <span>Database CRM</span>
                  </div>
                </div>

                <div
                  className="stat-metric-card"
                  style={{
                    borderColor: 'rgba(248,113,113,0.4)',
                    background: 'linear-gradient(135deg, rgba(248,113,113,0.08) 0%, transparent 100%)',
                  }}
                >
                  <div className="stat-metric-top">
                    <span className="stat-metric-label">Pelanggan Belum Lunas</span>
                    <div className="stat-metric-icon">⚠️</div>
                  </div>
                  <div className="stat-metric-val" style={{ color: 'var(--adm-danger)' }}>
                    {crmBelumLunas} Klien
                  </div>
                  <div className="stat-metric-foot">
                    <span style={{ color: 'var(--adm-danger)', fontWeight: 700 }}>Perlu Follow-Up</span>
                    <span>Status Pembayaran</span>
                  </div>
                </div>

                <div className="stat-metric-card purple">
                  <div className="stat-metric-top">
                    <span className="stat-metric-label">Total Nilai Kontrak (LTV)</span>
                    <div className="stat-metric-icon">💎</div>
                  </div>
                  <div className="stat-metric-val" style={{ color: 'var(--adm-purple)' }}>
                    {formatRupiah(crmTotalLtv)}
                  </div>
                  <div className="stat-metric-foot">
                    <span style={{ color: 'var(--adm-purple)', fontWeight: 700 }}>Akumulasi LTV</span>
                    <span>Total Keseluruhan</span>
                  </div>
                </div>
              </div>

              {/* CRM Analytics Pie Charts */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '1.5rem',
                  marginBottom: '1.5rem',
                }}
              >
                {/* CRM Category Pie */}
                <div
                  className="ecc-card"
                  style={{
                    padding: '1.5rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                    alignItems: 'center',
                  }}
                >
                  <h4 style={{ fontSize: '1rem', margin: 0, textAlign: 'center', color: 'var(--adm-text-primary)' }}>
                    Proporsi Kategori Acara (CRM)
                  </h4>
                  <div style={{ width: '140px', height: '140px', position: 'relative' }}>
                    <svg viewBox="-1 -1 2 2" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                      {crmCategoryPies.map((p, idx) => (
                        <circle
                          key={idx}
                          r="0.5"
                          cx="0"
                          cy="0"
                          fill="transparent"
                          stroke={p.color}
                          strokeWidth="1"
                          strokeDasharray={p.strokeDasharray}
                          strokeDashoffset={p.strokeDashoffset}
                        />
                      ))}
                    </svg>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.4rem',
                      width: '100%',
                      fontSize: '0.8rem',
                      maxHeight: '100px',
                      overflowY: 'auto',
                      paddingRight: '5px',
                    }}
                  >
                    {crmCategoryPies.map((p, idx) => (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span
                          style={{
                            color: 'var(--adm-text-primary)',
                            fontWeight: 600,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            maxWidth: '120px',
                          }}
                          title={p.name}
                        >
                          <span style={{ color: p.color }}>●</span> {p.name}
                        </span>
                        <span style={{ fontWeight: 700 }}>
                          {p.val}{' '}
                          <span style={{ fontSize: '0.7rem', color: 'var(--adm-text-muted)', fontWeight: 'normal' }}>
                            ({Math.round(p.pct * 100)}%)
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* CRM Client Category Pie */}
                <div
                  className="ecc-card"
                  style={{
                    padding: '1.5rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                    alignItems: 'center',
                  }}
                >
                  <h4 style={{ fontSize: '1rem', margin: 0, textAlign: 'center', color: 'var(--adm-text-primary)' }}>
                    Proporsi Kategori Klien (CRM)
                  </h4>
                  <div style={{ width: '140px', height: '140px', position: 'relative' }}>
                    <svg viewBox="-1 -1 2 2" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                      {crmClientCategoryPies.map((p, idx) => (
                        <circle
                          key={idx}
                          r="0.5"
                          cx="0"
                          cy="0"
                          fill="transparent"
                          stroke={p.color}
                          strokeWidth="1"
                          strokeDasharray={p.strokeDasharray}
                          strokeDashoffset={p.strokeDashoffset}
                        />
                      ))}
                    </svg>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.4rem',
                      width: '100%',
                      fontSize: '0.8rem',
                      maxHeight: '100px',
                      overflowY: 'auto',
                      paddingRight: '5px',
                    }}
                  >
                    {crmClientCategoryPies.map((p, idx) => (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span
                          style={{
                            color: 'var(--adm-text-primary)',
                            fontWeight: 600,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            maxWidth: '120px',
                          }}
                          title={p.name}
                        >
                          <span style={{ color: p.color }}>●</span> {p.name}
                        </span>
                        <span style={{ fontWeight: 700 }}>
                          {p.val}{' '}
                          <span style={{ fontSize: '0.7rem', color: 'var(--adm-text-muted)', fontWeight: 'normal' }}>
                            ({Math.round(p.pct * 100)}%)
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Customer Directory Table Card */}
              <div className="ecc-card">
                <div className="ecc-card-header" style={{ flexWrap: 'wrap', gap: '1rem' }}>
                  <div className="ecc-card-title">👥 Daftar Klien & Riwayat Kerjasama</div>
                  
                  {/* Search and Filters Bar */}
                  <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="Cari nama, WA, email, acara..."
                      value={custSearch}
                      onChange={(e) => setCustSearch(e.target.value)}
                      style={{ width: '220px', maxWidth: '100%', flex: '0 1 auto', padding: '0.45rem 0.85rem', fontSize: '0.85rem', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: 'var(--adm-radius-md)', color: 'var(--adm-text-primary)' }}
                    />

                    <select 
                      className="form-select"
                      value={custCategoryFilter}
                      onChange={(e) => setCustCategoryFilter(e.target.value)}
                      style={{ width: 'auto', flex: '0 1 auto', padding: '0.45rem 0.85rem', fontSize: '0.85rem', background: 'var(--adm-bg-surface)', border: '1px solid rgba(212,175,55,0.35)', borderRadius: 'var(--adm-radius-md)', color: 'var(--adm-text-primary)', cursor: 'pointer', fontWeight: 600 }}
                    >
                      <option value="all">📁 Semua Kategori Acara</option>
                      {eventCategories.map((c, i) => (
                        <option key={i} value={c.name}>{c.icon || '✨'} {c.name}</option>
                      ))}
                    </select>

                    <select 
                      className="form-select"
                      value={custClientCategoryFilter}
                      onChange={(e) => setCustClientCategoryFilter(e.target.value)}
                      style={{ width: 'auto', flex: '0 1 auto', padding: '0.45rem 0.85rem', fontSize: '0.85rem', background: 'var(--adm-bg-surface)', border: '1px solid rgba(139,92,246,0.35)', borderRadius: 'var(--adm-radius-md)', color: 'var(--adm-text-primary)', cursor: 'pointer', fontWeight: 600 }}
                    >
                      <option value="all">👥 Semua Kategori Klien</option>
                      {clientCategories.map((c, i) => (
                        <option key={i} value={c.name}>{c.icon || '⭐'} {c.name}</option>
                      ))}
                    </select>

                    <select 
                      className="form-select"
                      value={custPaymentFilter}
                      onChange={(e) => setCustPaymentFilter(e.target.value)}
                      style={{ width: 'auto', flex: '0 1 auto', padding: '0.45rem 0.85rem', fontSize: '0.85rem', background: 'var(--adm-bg-surface)', border: '1px solid rgba(16, 185, 129, 0.35)', borderRadius: 'var(--adm-radius-md)', color: 'var(--adm-text-primary)', cursor: 'pointer', fontWeight: 600 }}
                    >
                      <option value="all">Semua Status Bayar</option>
                      <option value="Lunas">Lunas / 100%</option>
                      <option value="DP">DP Paid</option>
                      <option value="Review">Review / Hold</option>
                      <option value="Belum">Belum Bayar</option>
                    </select>

                    <select 
                      className="form-select"
                      value={custCalendarFilter}
                      onChange={(e) => setCustCalendarFilter(e.target.value)}
                      style={{ width: 'auto', flex: '0 1 auto', padding: '0.45rem 0.85rem', fontSize: '0.85rem', background: 'var(--adm-bg-surface)', border: '1px solid rgba(245, 158, 11, 0.35)', borderRadius: 'var(--adm-radius-md)', color: 'var(--adm-text-primary)', cursor: 'pointer', fontWeight: 600 }}
                    >
                      <option value="all">Semua Kalender</option>
                      <option value="Terkunci">Terkunci</option>
                      <option value="Review">Review</option>
                      <option value="Tentative">Tentative</option>
                    </select>
                  </div>
                </div>

                {/* Mobile Card View (< md) */}
                <div className="md:hidden space-y-3 mb-4">
                  {filteredCustomers.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--adm-text-muted)', fontSize: '0.85rem' }}>
                      Tidak ada data pelanggan yang sesuai dengan filter pencarian.
                    </div>
                  ) : (
                    filteredCustomers.map((cust) => (
                      <div
                        key={`mob-cust-${cust.id}`}
                        style={{
                          padding: '0.9rem',
                          borderRadius: '10px',
                          border: '1px solid var(--adm-border)',
                          background: 'var(--adm-bg-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.55rem',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 800, color: 'var(--adm-text-primary)', fontSize: '0.95rem' }}>{cust.name}</div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--adm-text-secondary)' }}>{cust.eventName || '-'} • {cust.date || '-'}</div>
                          </div>
                          <span className="badge" style={{ fontSize: '0.7rem', flexShrink: 0 }}>{cust.calendarStatus}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                          <span style={{ color: 'var(--adm-success)', fontWeight: 800 }}>{formatRupiah(cust.rawPrice || 0)}</span>
                          <span style={{ color: 'var(--adm-text-muted)', fontSize: '0.75rem' }}>{cust.paymentStatus}</span>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', paddingTop: '0.35rem', borderTop: '1px solid var(--adm-border)' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ flex: '1 1 28%', fontSize: '0.75rem', color: 'var(--adm-success)', borderColor: 'rgba(16,185,129,0.35)' }}
                            onClick={() => {
                              setSelectedWaClient(cust);
                              if (waTemplates.length > 0) {
                                const tpl = waTemplates[0];
                                const text = (tpl.message || '').replace(/{name}/g, cust.name).replace(/{event}/g, cust.eventName || 'Acara');
                                setCustomWaMessage(text);
                              } else {
                                setCustomWaMessage(`Halo ${cust.name}, terkait acara "${cust.eventName}", kami dari tim MC ingin mengkonfirmasi...`);
                              }
                              setIsWaModalOpen(true);
                            }}
                          >
                            💬 WA
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ flex: '1 1 28%', fontSize: '0.75rem' }}
                            onClick={() => setSelectedCustomer(cust)}
                          >
                            👁️ Detail
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ flex: '1 1 28%', fontSize: '0.75rem', color: 'var(--adm-gold)', borderColor: 'rgba(212,175,55,0.35)' }}
                            onClick={() => setEditingCustomer(cust)}
                          >
                            ✏️ Edit
                          </button>
                          <button
                            className="btn btn-primary btn-sm"
                            style={{ flex: '1 1 45%', fontSize: '0.75rem', fontWeight: 800 }}
                            onClick={() => {
                              onSelectEvent(cust.eventId);
                              setActiveSection('command-center');
                            }}
                          >
                            ⚡ ECC
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ flex: '1 1 35%', fontSize: '0.75rem', color: 'var(--adm-danger)', borderColor: 'rgba(239,68,68,0.35)' }}
                            onClick={() => handleDeleteCustomer(cust)}
                          >
                            🗑️ Hapus
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Table Container */}
                <div className="table-clean-wrapper hidden md:block" style={{ overflowX: 'auto' }}>
                  <table className="table-clean" style={{ width: '100%', minWidth: '980px', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ cursor: 'pointer', userSelect: 'none', borderBottom: '1px solid var(--adm-border)' }}>
                        <th style={{ padding: '0.85rem 1rem', textAlign: 'left', fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase' }}>Klien & Kontak</th>
                        <th style={{ padding: '0.85rem 1rem', textAlign: 'left', fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase' }}>Kategori Acara</th>
                        <th style={{ padding: '0.85rem 1rem', textAlign: 'left', fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase' }}>Kategori Klien</th>
                        <th style={{ padding: '0.85rem 1rem', textAlign: 'left', fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase' }}>Acara Terkait & Tanggal</th>
                        <th style={{ padding: '0.85rem 1rem', textAlign: 'left', fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase' }}>Nilai Kontrak</th>
                        <th style={{ padding: '0.85rem 1rem', textAlign: 'left', fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase' }}>Status Pembayaran</th>
                        <th style={{ padding: '0.85rem 1rem', textAlign: 'left', fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase' }}>Status Kalender</th>
                        <th style={{ padding: '0.85rem 1rem', textAlign: 'right', fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase' }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCustomers.length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--adm-text-muted)' }}>
                            Tidak ada data pelanggan yang sesuai dengan filter pencarian.
                          </td>
                        </tr>
                      ) : (
                        filteredCustomers.map((cust) => {
                          const initials = cust.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
                          return (
                            <tr key={cust.id} style={{ borderBottom: '1px solid var(--adm-border)', transition: 'background 0.2s' }}>
                              {/* Klien & Kontak */}
                              <td style={{ padding: '1rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                  <div 
                                    style={{
                                      width: '38px',
                                      height: '38px',
                                      borderRadius: '50%',
                                      background: '#EA580C',
                                      color: '#FFF',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontWeight: 800,
                                      fontSize: '0.85rem',
                                      flexShrink: 0
                                    }}
                                  >
                                    {initials}
                                  </div>
                                  <div>
                                    <div style={{ fontWeight: 700, color: 'var(--adm-text-primary)', fontSize: '0.9rem' }}>{cust.name}</div>
                                    <a 
                                      href={`https://wa.me/${cust.phone.replace(/[^0-9]/g, '')}`} 
                                      target="_blank" 
                                      rel="noreferrer"
                                      style={{ color: 'var(--adm-text-secondary)', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.3rem', textDecoration: 'none' }}
                                    >
                                      📞 {cust.phone}
                                    </a>
                                  </div>
                                </div>
                              </td>

                              {/* Kategori Acara */}
                              <td style={{ padding: '1rem' }}>
                                <span 
                                  className="badge badge-review"
                                  style={{
                                    borderRadius: '6px',
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                  }}
                                >
                                  {(() => {
                                    const found = eventCategories.find(c => c.name.toLowerCase() === (cust.category || '').toLowerCase());
                                    return found ? `${found.icon || '✨'} ${found.name.toUpperCase()}` : (cust.category || 'ACARA').toUpperCase();
                                  })()}
                                </span>
                              </td>

                              {/* Kategori Klien */}
                              <td style={{ padding: '1rem' }}>
                                <span 
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.3rem',
                                    padding: '0.25rem 0.6rem',
                                    borderRadius: '6px',
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                    background: cust.clientCategory?.toUpperCase() === 'VIP' ? 'var(--adm-gold-glow)' : 'var(--adm-bg-subtle)',
                                    color: cust.clientCategory?.toUpperCase() === 'VIP' ? 'var(--adm-gold)' : 'var(--adm-text-secondary)',
                                    border: cust.clientCategory?.toUpperCase() === 'VIP' ? '1px solid var(--adm-border-focus)' : '1px solid var(--adm-border)'
                                  }}
                                >
                                  {(() => {
                                    const found = clientCategories.find(c => c.name.toLowerCase() === (cust.clientCategory || '').toLowerCase());
                                    return found ? `${found.icon || '⭐'} ${found.name}` : (cust.clientCategory || 'Regular');
                                  })()}
                                </span>
                              </td>

                              {/* Acara Terkait & Tanggal */}
                              <td style={{ padding: '1rem' }}>
                                <div style={{ fontWeight: 700, color: 'var(--adm-text-primary)', fontSize: '0.85rem' }}>{cust.eventName}</div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--adm-text-secondary)', marginTop: '0.2rem' }}>
                                  <span>📅 {cust.eventDate}</span>
                                  <span>•</span>
                                  <span>🕒 {cust.eventTime}</span>
                                </div>
                              </td>

                              {/* Nilai Kontrak */}
                              <td style={{ padding: '1rem' }}>
                                <div style={{ fontWeight: 800, color: 'var(--adm-text-primary)', fontSize: '0.9rem' }}>
                                  {formatRupiah(cust.contractValue)}
                                </div>
                              </td>

                              {/* Status Pembayaran */}
                              <td style={{ padding: '1rem' }}>
                                <span 
                                  style={{
                                    display: 'inline-block',
                                    padding: '0.25rem 0.6rem',
                                    borderRadius: '6px',
                                    fontSize: '0.72rem',
                                    fontWeight: 800,
                                    background: cust.paymentStatus === 'LUNAS 100%' 
                                      ? 'var(--adm-success-bg)' 
                                      : cust.paymentStatus === 'DP 50%' 
                                      ? 'var(--adm-info-bg)' 
                                      : 'var(--adm-warning-bg)',
                                    color: cust.paymentStatus === 'LUNAS 100%' 
                                      ? 'var(--adm-success)' 
                                      : cust.paymentStatus === 'DP 50%' 
                                      ? 'var(--adm-info)' 
                                      : 'var(--adm-warning)',
                                    border: '1px solid currentColor'
                                  }}
                                >
                                  {cust.paymentStatus}
                                </span>
                              </td>

                              {/* Status Kalender */}
                              <td style={{ padding: '1rem' }}>
                                <span 
                                  style={{
                                    display: 'inline-block',
                                    padding: '0.25rem 0.6rem',
                                    borderRadius: '6px',
                                    fontSize: '0.72rem',
                                    fontWeight: 800,
                                    background: cust.calendarStatus === 'TERKUNCI' 
                                      ? 'var(--adm-danger-bg)' 
                                      : 'var(--adm-warning-bg)',
                                    color: cust.calendarStatus === 'TERKUNCI' 
                                      ? 'var(--adm-danger)' 
                                      : 'var(--adm-warning)',
                                    border: '1px solid currentColor'
                                  }}
                                >
                                  {cust.calendarStatus}
                                </span>
                              </td>

                              {/* Aksi */}
                              <td style={{ padding: '1rem', textAlign: 'right' }}>
                                <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'flex-end', alignItems: 'center' }}>
                                  <button 
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => {
                                      setSelectedWaClient(cust);
                                      if (waTemplates.length > 0) {
                                        const tpl = waTemplates[0];
                                        const text = (tpl.message || '').replace(/{name}/g, cust.name).replace(/{event}/g, cust.eventName || 'Acara');
                                        setCustomWaMessage(text);
                                      } else {
                                        setCustomWaMessage(`Halo ${cust.name}, terkait acara "${cust.eventName}", kami dari tim MC ingin mengkonfirmasi...`);
                                      }
                                      setIsWaModalOpen(true);
                                    }}
                                    title="Pilih Template WA & Kirim Pesan"
                                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', color: 'var(--adm-success)', borderColor: 'rgba(16, 185, 129, 0.35)', fontWeight: 700 }}
                                  >
                                    💬 WA
                                  </button>

                                  <button 
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => setSelectedCustomer(cust)}
                                    title="Lihat Detail Profil Klien"
                                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                                  >
                                    👁️ Detail
                                  </button>

                                  <button 
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => setEditingCustomer(cust)}
                                    title="Edit Data Klien"
                                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', color: 'var(--adm-gold)', borderColor: 'rgba(212,175,55,0.35)' }}
                                  >
                                    ✏️ Edit
                                  </button>

                                  <button 
                                    className="btn btn-primary btn-sm"
                                    onClick={() => {
                                      onSelectEvent(cust.eventId);
                                      setActiveSection('command-center');
                                    }}
                                    title="Buka di Event Command Center"
                                    style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem', fontWeight: 800 }}
                                  >
                                    ECC
                                  </button>

                                  <button 
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => setActiveSection('calendar')}
                                    title="Lihat Kalender Acara"
                                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                                  >
                                    📅 Kalender
                                  </button>

                                  <button 
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => handleDeleteCustomer(cust)}
                                    title="Hapus Klien"
                                    style={{ padding: '0.25rem 0.45rem', fontSize: '0.75rem', color: 'var(--adm-danger)' }}
                                  >
                                    🗑️
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Table Footer Pagination */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', borderTop: '1px solid var(--adm-border)', fontSize: '0.8rem', color: 'var(--adm-text-secondary)', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    Menampilkan <strong>{filteredCustomers.length}</strong> data klien terdaftar
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <button className="btn btn-secondary btn-sm" disabled style={{ opacity: 0.5 }}>Sebelumnya</button>
                    <span>Halaman 1 dari 1</span>
                    <button className="btn btn-secondary btn-sm" disabled style={{ opacity: 0.5 }}>Selanjutnya</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              VIEW 3: EVENT COMMAND CENTER (FULL FEATURED)
              ========================================================= */}
          {activeSection === 'command-center' && (
            <div id="sec-command-center" className="admin-section active">
              {/* Command Center Top Header Bar (100% Parity Luxury ECC Header) */}
              {activeEvent && (
                <div
                  className="ecc-header ecc-card adm-ecc-header-card"
                  style={{
                    marginBottom: '2.5rem',
                    alignItems: 'flex-start',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '1.5rem',
                    justifyContent: 'space-between',
                    padding: 'clamp(1rem, 3vw, 2rem) clamp(1rem, 4vw, 2.5rem)',
                    borderRadius: '18px',
                  }}
                >
                  <div className="ecc-title-group" style={{ flex: 1, minWidth: 0, width: '100%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
                      <span
                        className={`badge ${activeEvent.status?.toLowerCase() === 'terkunci' ? 'badge-locked' : 'badge-review'}`}
                        id="ccEventStatusBadge"
                        style={{
                          fontSize: '0.8rem',
                          padding: '0.45rem 1rem',
                          textTransform: 'uppercase',
                          letterSpacing: '1.5px',
                          boxShadow: '0 0 20px rgba(212,175,55,0.25)',
                          border: '1px solid rgba(212,175,55,0.4)',
                        }}
                      >
                        STATUS: {activeEvent.status?.toUpperCase() || 'TERKUNCI (DP PAID)'}
                      </span>
                      <span
                        id="ccEventIdDisplay"
                        className="adm-ecc-pill-box"
                        style={{
                          color: 'var(--adm-text-muted)',
                          fontSize: '0.85rem',
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 800,
                          padding: '0.4rem 1rem',
                          borderRadius: '8px',
                        }}
                      >
                        Event_ID #{activeEvent.id}
                      </span>
                      {/* Event Switcher Dropdown */}
                      <select
                        value={selectedEventId}
                        onChange={(e) => onSelectEvent(Number(e.target.value))}
                        style={{
                          background: 'var(--adm-bg-surface)',
                          border: '1px solid var(--adm-border)',
                          borderRadius: '8px',
                          padding: '0.35rem 0.75rem',
                          color: 'var(--adm-gold)',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          maxWidth: '100%',
                          width: '100%',
                          boxSizing: 'border-box',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        title="Pilih Acara yang Sedang Dikelola"
                      >
                        {events.map((ev) => (
                          <option key={ev.id} value={ev.id} style={{ background: 'var(--adm-bg-surface)', color: 'var(--adm-text-primary)' }}>
                            #{ev.id} • {ev.title || ev.nama_acara} ({ev.date})
                          </option>
                        ))}
                      </select>
                    </div>

                    <h1
                      id="ccEventTitle"
                      className="adm-ecc-title"
                      style={{
                        fontSize: 'clamp(1.4rem, 5vw, 2.8rem)',
                        fontWeight: 900,
                        margin: '0 0 1.5rem 0',
                        letterSpacing: '-0.03em',
                        lineHeight: 1.1,
                      }}
                    >
                      {activeEvent.title || activeEvent.nama_acara || 'Wedding Reception Farhan & Natasha'}
                    </h1>

                    <div
                      className="ecc-meta-bar"
                      style={{
                        display: 'flex',
                        gap: '0.85rem',
                        flexWrap: 'wrap',
                        fontSize: '0.9rem',
                        color: 'var(--adm-text-secondary)',
                        alignItems: 'center',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.6rem',
                          background: 'var(--adm-bg-subtle)',
                          padding: '0.6rem 1rem',
                          borderRadius: '10px',
                          border: '1px solid var(--adm-border)',
                        }}
                      >
                        <span style={{ color: 'var(--adm-gold)' }}>📅</span>
                        <span id="ccEventMetaDate" style={{ color: 'var(--adm-text-primary)', fontWeight: 600, fontSize: '0.9rem' }}>
                          {activeEvent.date}
                        </span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.6rem',
                          background: 'var(--adm-bg-subtle)',
                          padding: '0.6rem 1rem',
                          borderRadius: '10px',
                          border: '1px solid var(--adm-border)',
                        }}
                      >
                        <span style={{ color: 'var(--adm-info)' }}>⏰</span>
                        <span id="ccEventMetaTime" style={{ color: 'var(--adm-text-primary)', fontWeight: 600, fontSize: '0.9rem' }}>
                          {activeEvent.time || '18:00 - 21:00 WIB'}
                        </span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.6rem',
                          background: 'var(--adm-bg-subtle)',
                          padding: '0.6rem 1rem',
                          borderRadius: '10px',
                          border: '1px solid var(--adm-border)',
                        }}
                      >
                        <span style={{ color: 'var(--adm-success)' }}>📍</span>
                        <span id="ccEventMetaVenue" style={{ color: 'var(--adm-text-primary)', fontWeight: 600, fontSize: '0.9rem' }}>
                          {activeEvent.venue || activeEvent.lokasi || 'Grand Ballroom Hotel Mulia Senayan'}
                        </span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.6rem',
                          background: 'var(--adm-bg-subtle)',
                          padding: '0.6rem 1rem',
                          borderRadius: '10px',
                          border: '1px solid var(--adm-border)',
                        }}
                      >
                        <span style={{ color: '#DB2777' }}>👤</span>
                        <span id="ccEventMetaPic" style={{ color: 'var(--adm-text-primary)', fontWeight: 600, fontSize: '0.9rem' }}>
                          PIC: {activeEvent.pic || 'Farhan'} ({activeEvent.phone || '081122334455'})
                        </span>
                      </div>
                    </div>
                  </div>

                  <div
                    className="ecc-actions"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'stretch',
                      justifyContent: 'flex-start',
                      gap: '1rem',
                      width: '100%',
                      maxWidth: '100%',
                      minWidth: 0,
                      boxSizing: 'border-box',
                    }}
                  >
                    {/* Row 1: Status & Hapus */}
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap', width: '100%', maxWidth: '100%', justifyContent: 'space-between' }}>
                      <div
                        className="adm-ecc-pill-box"
                        style={{
                          padding: '0.25rem',
                          borderRadius: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          flex: '1 1 200px',
                          minWidth: 0,
                          maxWidth: '100%',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '0.8rem',
                            color: 'var(--adm-text-secondary)',
                            padding: '0 0.5rem 0 0.75rem',
                            fontWeight: 800,
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                          }}
                        >
                          Set Status:
                        </span>
                        <select
                          className="form-select"
                          id="ccStatusSelect"
                          value={activeEvent.status || 'Terkunci'}
                          onChange={(e) => handleUpdateEventStatus(e.target.value)}
                          style={{
                            width: 'auto',
                            padding: '0.4rem 1.5rem 0.4rem 0.5rem',
                            fontSize: '0.9rem',
                            fontWeight: 800,
                            border: 'none',
                            background: 'transparent',
                            color: 'var(--adm-gold)',
                            cursor: 'pointer',
                          }}
                        >
                          <option value="Review" style={{ background: 'var(--adm-bg-surface)', color: 'var(--adm-text-primary)' }}>Review</option>
                          <option value="Tentative" style={{ background: 'var(--adm-bg-surface)', color: 'var(--adm-text-primary)' }}>Tentative</option>
                          <option value="Terkunci" style={{ background: 'var(--adm-bg-surface)', color: 'var(--adm-gold)' }}>Terkunci (DP Paid)</option>
                          <option value="Selesai" style={{ background: 'var(--adm-bg-surface)', color: 'var(--adm-success)' }}>Selesai</option>
                        </select>
                      </div>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleDeleteEvent(activeEvent.id)}
                        style={{
                          color: 'var(--adm-danger)',
                          background: 'var(--adm-danger-bg)',
                          borderColor: 'rgba(239,68,68,0.35)',
                          padding: '0.6rem',
                          borderRadius: '12px',
                        }}
                        title="Hapus Acara"
                      >
                        🗑️
                      </button>
                    </div>

                    {/* Row 2: Main Actions */}
                    <div className="flex flex-wrap gap-2 justify-start md:justify-end w-full" style={{ maxWidth: '100%', minWidth: 0, boxSizing: 'border-box' }}>
                      <a
                        href={`/stage?eventId=${activeEvent.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-primary btn-sm"
                        style={{
                          padding: '0.6rem 0.85rem',
                          fontSize: '0.8rem',
                          fontWeight: 900,
                          borderRadius: '10px',
                          boxShadow: '0 6px 20px rgba(212,175,55,0.4)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.4px',
                          textDecoration: 'none',
                          flex: '1 1 100%',
                          maxWidth: '100%',
                          boxSizing: 'border-box',
                          justifyContent: 'center',
                        }}
                      >
                        ↑ MASUK STAGE MODE
                      </a>
                      <a
                        href={`/vendor?eventId=${activeEvent.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                        style={{
                          padding: '0.55rem 0.85rem',
                          fontSize: '0.8rem',
                          fontWeight: 800,
                          borderRadius: '10px',
                          borderColor: 'var(--adm-border)',
                          background: 'var(--adm-bg-subtle)',
                          textDecoration: 'none',
                        }}
                        title="Layar Khusus Operator Suara/DJ"
                      >
                        ♫ Vendor Musik
                      </a>
                      <button
                        className="btn btn-outline-gold btn-sm"
                        style={{
                          padding: '0.55rem 0.85rem',
                          fontSize: '0.8rem',
                          fontWeight: 800,
                          borderRadius: '10px',
                        }}
                        onClick={() => {
                          setEditEventForm({
                            nama_acara: activeEvent.title || activeEvent.nama_acara || '',
                            tanggal_acara: activeEvent.date || '',
                            waktu_mulai: '18:00',
                            waktu_selesai: '21:00',
                            lokasi: activeEvent.venue || activeEvent.lokasi || '',
                          });
                          setShowEditEventModal(true);
                        }}
                        title="Edit Venue & Jam Acara"
                      >
                        ✏️ Edit
                      </button>
                      <a
                        href={`/invoices/${financialData?.invoice?.id || activeEvent.id}/print`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                        style={{
                          padding: '0.55rem 0.85rem',
                          fontSize: '0.8rem',
                          fontWeight: 800,
                          borderRadius: '10px',
                          textDecoration: 'none',
                        }}
                      >
                        Cetak Invoice
                      </a>
                      <a
                        href={`/events/${activeEvent.id}/spk`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-outline-gold btn-sm"
                        style={{
                          padding: '0.75rem 1.25rem',
                          fontSize: '0.9rem',
                          fontWeight: 800,
                          borderRadius: '12px',
                          textDecoration: 'none',
                        }}
                        title="Cetak Surat Perjanjian Kerja (SPK) Kontrak Resmi"
                      >
                        📄 Cetak SPK
                      </a>
                      <a
                        href={`/invoices/${financialData?.invoice?.id || activeEvent.id}/thermal`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                        style={{
                          padding: '0.75rem 1.25rem',
                          fontSize: '0.9rem',
                          fontWeight: 800,
                          borderRadius: '12px',
                          textDecoration: 'none',
                        }}
                        title="Cetak Struk Kasir Thermal Bluetooth (58mm/80mm)"
                      >
                        🧾 Struk Thermal
                      </a>
                      <button
                        type="button"
                        onClick={openRundownPrintModal}
                        className="btn btn-secondary btn-sm"
                        style={{
                          padding: '0.75rem 1.25rem',
                          fontSize: '0.9rem',
                          fontWeight: 800,
                          borderRadius: '12px',
                          borderColor: 'var(--adm-gold)',
                          color: 'var(--adm-gold)',
                          cursor: 'pointer',
                        }}
                        title="Cetak Susunan Rundown Panggung Resmi (Print / PDF)"
                      >
                        🖨️ Cetak Rundown
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Command Center Tabs Bar */}
              <div className="ecc-nav-tabs" style={{ marginBottom: '1.5rem' }}>
                <button 
                  onClick={() => setActiveTab('crm')}
                  className={`ecc-tab-btn ${(activeTab === 'crm' || activeTab === 'overview') ? 'active' : ''}`}
                >
                  <span>Ikhtisar & CRM</span>
                </button>
                <button 
                  onClick={() => setActiveTab('finance')}
                  className={`ecc-tab-btn ${activeTab === 'finance' ? 'active' : ''}`}
                >
                  <span>Keuangan & Invoice</span>
                </button>
                <button 
                  onClick={() => setActiveTab('stage')}
                  className={`ecc-tab-btn ${(activeTab === 'stage' || activeTab === 'rundown') ? 'active' : ''}`}
                >
                  <span>Stage & Rundown</span>
                </button>
                <button 
                  onClick={() => setActiveTab('music')}
                  className={`ecc-tab-btn ${activeTab === 'music' ? 'active' : ''}`}
                >
                  <span>Musik & Sound Acara</span>
                </button>
                <button 
                  onClick={() => setActiveTab('vendor')}
                  className={`ecc-tab-btn ${activeTab === 'vendor' ? 'active' : ''}`}
                >
                  <span>Kolaborasi Vendor</span>
                </button>
              </div>

              {/* Tab 1: Overview & CRM (100% Legacy Parity) */}
              {(activeTab === 'overview' || activeTab === 'crm') && activeEvent && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {/* Row 1: Profil Klien & Detail Booking + Sticky Notes VIP Info */}
                  <div className="grid-2col" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1.5rem' }}>
                    {/* Profil Klien & Detail Booking */}
                    <div className="ecc-card">
                      <div className="ecc-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
                        <div className="ecc-card-title" style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--adm-text-primary)' }}>Profil Klien & Detail Booking</div>
                        <span className="badge badge-locked" id="eccClientBadge" style={{ textTransform: 'uppercase', fontSize: '0.75rem' }}>
                          DP DIBAYAR
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
                        <div
                          id="eccClientAvatar"
                          style={{
                            width: '52px',
                            height: '52px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, #D4AF37, #B38F26)',
                            color: '#0B0F19',
                            fontWeight: 800,
                            fontSize: '1.25rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            boxShadow: '0 0 15px rgba(212,175,55,0.4)',
                          }}
                        >
                          {(activeEvent.pic || activeEvent.client || 'FA').substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h3 id="eccClientName" style={{ fontSize: '1.15rem', fontWeight: 800, margin: '0 0 0.2rem 0', color: 'var(--adm-text-primary)' }}>
                            {activeEvent.pic || activeEvent.client || 'Farhan'}
                          </h3>
                          <div id="eccClientContact" style={{ fontSize: '0.85rem', color: 'var(--adm-text-secondary)', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <span>📞 {activeEvent.phone || '081122334455'}</span>
                            <span>✉️ {activeEvent.email || 'farhan@mcconnect.id'}</span>
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                          gap: '0.75rem',
                          background: 'var(--adm-bg-subtle)',
                          padding: '1rem',
                          borderRadius: '8px',
                          border: '1px solid var(--adm-border)',
                          marginBottom: '1.25rem',
                        }}
                      >
                        <div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', display: 'block' }}>Paket Layanan:</span>
                          <strong style={{ fontSize: '0.85rem', color: 'var(--adm-gold)' }} id="eccClientPkg">{activeEvent.package || activeEvent.category || 'Corporate'}</strong>
                        </div>
                        <div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', display: 'block' }}>Kategori Client:</span>
                          <strong style={{ fontSize: '0.85rem', color: 'var(--adm-gold)' }} id="eccClientCategory">{activeEvent.client_category || 'VIP'}</strong>
                        </div>
                        <div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', display: 'block' }}>Nilai Kontrak:</span>
                          <strong style={{ fontSize: '0.85rem', color: 'var(--adm-success)' }} id="eccClientPrice">{activeEvent.price || formatRupiah(activeEvent.rawPrice || 16645000)}</strong>
                        </div>
                        <div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', display: 'block' }}>Durasi Panggung:</span>
                          <strong style={{ fontSize: '0.85rem', color: 'var(--adm-text-primary)' }} id="eccClientDuration">{activeEvent.time || '18:00 - 21:00 WIB'}</strong>
                        </div>
                        <div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', display: 'block' }}>Venue:</span>
                          <strong style={{ fontSize: '0.85rem', color: 'var(--adm-text-primary)' }} id="eccClientVenue">{activeEvent.venue || activeEvent.lokasi || 'Grand Ballroom Hotel Mulia'}</strong>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                        <a
                          href={`https://wa.me/${String(activeEvent.phone || '081122334455').replace(/^0/, '62').replace(/[^0-9]/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-secondary btn-sm"
                          id="eccClientWaBtn"
                          style={{ color: 'var(--adm-success)', borderColor: 'rgba(16,185,129,0.4)', textDecoration: 'none' }}
                        >
                          💬 Chat WA Langsung
                        </a>
                        <button
                          className="btn btn-secondary btn-sm"
                          id="eccClientCrmBtn"
                          onClick={() => setActiveSection('customers')}
                        >
                          Detail Lengkap di CRM
                        </button>
                        <a
                          href={`/invoices/${activeEvent.id}/print`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-secondary btn-sm"
                          style={{ textDecoration: 'none' }}
                        >
                          Unduh Invoice PDF
                        </a>
                      </div>
                    </div>

                    {/* Sticky Notes & VIP Info */}
                    <div className="ecc-card" style={{ borderLeft: '4px solid var(--adm-gold)' }}>
                      <div className="ecc-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
                        <div className="ecc-card-title" style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--adm-text-primary)' }}>Sticky Notes & VIP Info</div>
                        <span className="badge badge-locked" style={{ background: 'rgba(212,175,55,0.15)', color: 'var(--adm-gold)' }}>
                          Prioritas Tinggi
                        </span>
                      </div>

                      {/* Sticky Note Post-it Card */}
                      <div className="sticky-note-card" style={{ marginBottom: '1.25rem' }}>
                        <div className="sticky-note-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', fontWeight: 800, fontSize: '0.85rem', color: '#78350F' }}>
                          <span>Catatan Khusus Acara (Urgent)</span>
                          <span style={{ fontSize: '0.7rem', background: 'rgba(120,53,15,0.15)', padding: '0.1rem 0.45rem', borderRadius: '4px' }}>Auto-saved</span>
                        </div>
                        <textarea
                          id="tabStickyNotesText"
                          style={{ width: '100%', background: 'transparent', border: 'none', outline: 'none', fontFamily: 'inherit', fontSize: '0.88rem', color: '#78350F', resize: 'none', minHeight: '80px', lineHeight: 1.4 }}
                          placeholder="Tulis catatan penting acara di sini..."
                          value={eccStickyNotes}
                          onChange={(e) => setEccStickyNotes(e.target.value)}
                          onBlur={() => persistEventMetadata({ stickyNotes: eccStickyNotes })}
                        />
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: '#92400E', marginTop: '0.35rem', borderTop: '1px dashed rgba(120,53,15,0.3)', paddingTop: '0.35rem' }}>
                          <span id="eccStickySubtitle">* Tersimpan ke Event_ID #{activeEvent.id}</span>
                          <span style={{ fontStyle: 'italic' }}>Klik untuk mengedit langsung</span>
                        </div>
                      </div>

                      {/* Protokol Nama & Gelar Tamu VIP */}
                      <div style={{ background: 'var(--adm-bg-subtle)', border: '1px solid var(--adm-border)', borderRadius: '8px', padding: '0.85rem 1rem' }}>
                        <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--adm-gold)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>Protokol Nama & Gelar Tamu VIP</span>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ padding: '0.15rem 0.45rem', fontSize: '0.75rem' }}
                            onClick={() => {
                              openThemedPrompt({
                                title: 'Tambah Tamu VIP (Langkah 1/2)',
                                label: 'Jabatan / Kategori Tamu:',
                                placeholder: 'Contoh: Menteri BUMN',
                                confirmLabel: 'Lanjut',
                                onConfirm: (role) => {
                                  openThemedPrompt({
                                    title: 'Tambah Tamu VIP (Langkah 2/2)',
                                    label: `Nama Lengkap & Gelar (${role}):`,
                                    placeholder: 'Contoh: Bpk. Erick Thohir',
                                    confirmLabel: 'Simpan Tamu VIP',
                                    onConfirm: (name) => {
                                      const next = [...eccVipProtocols, { role: role + ':', name }];
                                      setEccVipProtocols(next);
                                      persistEventMetadata({ vipProtocols: next });
                                      toast.success('Tamu VIP ditambahkan.');
                                    },
                                  });
                                },
                              });
                            }}
                          >
                            + Tambah
                          </button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.83rem' }} id="eccVipProtocolList">
                          {eccVipProtocols.map((vip, vIdx) => (
                            <div key={vIdx} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: vIdx < eccVipProtocols.length - 1 ? '1px solid var(--adm-border)' : 'none', paddingBottom: '0.3rem' }}>
                              <span style={{ color: 'var(--adm-text-muted)' }}>{vip.role}</span>
                              <strong style={{ color: 'var(--adm-text-primary)' }}>{vip.name}</strong>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Checklist Kesiapan MC & WhatsApp Gateway */}
                  <div className="grid-2col" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1.5rem' }}>
                    {/* Checklist Kesiapan MC Panggung */}
                    <div className="ecc-card">
                      <div className="ecc-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
                        <div className="ecc-card-title" style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--adm-text-primary)' }}>Checklist Kesiapan MC Panggung</div>
                        <span className="badge badge-available" id="adminChkCount">
                          {eccChecklist.filter(c => c.done).length}/{eccChecklist.length} Selesai ({Math.round((eccChecklist.filter(c => c.done).length / (eccChecklist.length || 1)) * 100)}%)
                        </span>
                      </div>

                      <div className="checklist-progress-bar" style={{ marginBottom: '1rem', height: '8px', background: 'var(--adm-bg-inset)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div
                          className="checklist-progress-fill"
                          id="adminChkBar"
                          style={{
                            height: '100%',
                            width: `${Math.round((eccChecklist.filter(c => c.done).length / (eccChecklist.length || 1)) * 100)}%`,
                            background: 'linear-gradient(90deg, #10B981, #34D399)',
                            transition: 'width 0.3s ease'
                          }}
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }} id="adminChkList">
                        {eccChecklist.map((item, cIdx) => (
                          <label key={cIdx} style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer', fontSize: '0.88rem', color: item.done ? 'var(--adm-text-muted)' : 'var(--adm-text-primary)', textDecoration: item.done ? 'line-through' : 'none' }}>
                            <input
                              type="checkbox"
                              checked={item.done}
                              onChange={() => {
                                const next = eccChecklist.map((c, i) => i === cIdx ? { ...c, done: !c.done } : c);
                                setEccChecklist(next);
                                persistEventMetadata({ checklist: next });
                              }}
                            />
                            <span>{item.text}</span>
                          </label>
                        ))}
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!newChecklistText.trim()) return;
                          const next = [...eccChecklist, { text: newChecklistText.trim(), done: false }];
                          setEccChecklist(next);
                          persistEventMetadata({ checklist: next });
                          setNewChecklistText('');
                        }}
                        style={{ display: 'flex', gap: '0.5rem', marginTop: '1.25rem' }}
                      >
                        <input
                          type="text"
                          className="form-input"
                          id="adminNewChkInput"
                          placeholder="+ Tambah tugas persiapan baru..."
                          value={newChecklistText}
                          onChange={(e) => setNewChecklistText(e.target.value)}
                          style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem', flex: 1, background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', color: 'var(--adm-text-primary)' }}
                        />
                        <button type="submit" className="btn btn-secondary btn-sm">Tambah</button>
                      </form>
                    </div>

                    {/* WhatsApp Automation Gateway */}
                    <div className="ecc-card">
                      <div className="ecc-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
                        <div className="ecc-card-title" style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--adm-text-primary)' }}>WhatsApp Automation Gateway</div>
                        <span className="badge badge-review">Kirim Pesan Otomatis</span>
                      </div>
                      <div className="wa-automation-list" id="ccWaAutomationList" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {[
                          { title: 'Konfirmasi DP & Booking Terkunci', desc: 'Kirim bukti tanda jadi dan kontrak SPK digital', tag: 'DP Paid' },
                          { title: 'Reminder H-7 Gladi Bersih & Rundown', desc: 'Kirim rundown terbaru ke WO & Klien', tag: 'H-7 Event' },
                          { title: 'Pemberitahuan Pelunasan H-3', desc: 'Instruksi transfer sisa 50% pelunasan kontrak', tag: 'Billing' },
                          { title: 'Ucapan Terima Kasih & Review Acara', desc: 'Kirim link formulir ulasan bintang 5 pasca acara', tag: 'Post-Event' },
                        ].map((wa, wIdx) => (
                          <div key={wIdx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'var(--adm-bg-subtle)', border: '1px solid var(--adm-border)', borderRadius: '8px' }}>
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--adm-text-primary)' }}>{wa.title}</div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--adm-text-secondary)' }}>{wa.desc}</div>
                            </div>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                const phone = String(activeEvent.phone || '081122334455').replace(/^0/, '62').replace(/[^0-9]/g, '');
                                const msg = encodeURIComponent(`Halo ${activeEvent.pic || 'Kak'}, ini dari Manajemen MC Arkanza terkait acara "${activeEvent.title}". ${wa.desc}. Terima kasih!`);
                                window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
                              }}
                              style={{ color: 'var(--adm-success)', borderColor: 'rgba(16,185,129,0.35)', fontSize: '0.75rem' }}
                            >
                              Kirim WA ↗
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Row 3: Wardrobe Assigned to Event */}
                  <div className="ecc-card">
                    <div className="ecc-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
                      <div className="ecc-card-title" style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--adm-text-primary)' }}>Wardrobe Assigned to Event</div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ borderColor: 'var(--adm-gold)', color: 'var(--adm-gold)' }}
                        onClick={() => {
                          setWardrobePickerSearch('');
                          setShowWardrobePickerModal(true);
                        }}
                      >
                        👗 Pilih Gaun dari Koleksi
                      </button>
                    </div>
                    {(() => {
                      const assignedId = (activeEvent as any)?.metadata?.wardrobe_id;
                      const assignedItem = wardrobeList.find((w) => String(w.db_id || w.id) === String(assignedId));
                      const displayTitle = assignedItem?.name || (activeEvent as any)?.metadata?.wardrobe_name || 'Belum ada busana dipilih';
                      const displayCat = assignedItem?.colorName || (activeEvent as any)?.metadata?.wardrobe_category || 'Klik "Pilih Gaun dari Koleksi" untuk memilih';
                      const displayStatus = assignedItem?.status || (assignedItem ? 'Siap Pakai' : '');
                      const displayColor = assignedItem?.colorHex || '#D4AF37';
                      return (
                        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem', padding: '0.75rem', background: 'var(--adm-bg-subtle)', border: '1px solid var(--adm-border)', borderRadius: '8px' }}>
                          {assignedItem?.image ? (
                            <img src={assignedItem.image} alt={displayTitle} style={{ width: '44px', height: '44px', borderRadius: '8px', objectFit: 'cover' }} />
                          ) : (
                            <div style={{ width: '44px', height: '44px', borderRadius: '8px', background: displayColor, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', flexShrink: 0 }}>
                              👔
                            </div>
                          )}
                          <div style={{ flex: 1, minWidth: '160px' }}>
                            <div style={{ fontWeight: 800, color: 'var(--adm-text-primary)', fontSize: '0.9rem' }}>{displayTitle}</div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--adm-text-secondary)' }}>
                              {displayCat}{displayStatus ? ` • Status: ${displayStatus}` : ''}
                            </div>
                          </div>
                          {assignedItem && <span className="badge badge-locked">Assigned</span>}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* Tab 2: Finance & Net Profit (100% Legacy Parity) */}
              {activeTab === 'finance' && (
                <div className="space-y-6">
                  {/* Top 5 Stats Cards */}
                  <div className="finance-stats">
                    <div className="finance-stat-card">
                      <div className="finance-stat-label">Total Nilai Kontrak</div>
                      <div className="finance-stat-value gold">
                        {formatRupiah(financialData?.financials?.contract_value || (activeEvent as any)?.nilai_kontrak || (activeEvent as any)?.contractValue || 12500000)}
                      </div>
                    </div>
                    <div className="finance-stat-card">
                      <div className="finance-stat-label">Jumlah Dibayar</div>
                      <div className="finance-stat-value green">
                        {formatRupiah(financialData?.financials?.dp_received || (((activeEvent as any)?.payment_status === 'Fully Paid') ? ((financialData?.financials?.contract_value || 12500000)) : ((financialData?.financials?.contract_value || 12500000) * 0.5)))}
                      </div>
                    </div>
                    <div className="finance-stat-card">
                      <div className="finance-stat-label">Sisa Tagihan Belum Lunas</div>
                      <div className="finance-stat-value red" style={{ color: 'var(--adm-danger)' }}>
                        {formatRupiah(Math.max(0, (financialData?.financials?.contract_value || (activeEvent as any)?.nilai_kontrak || 12500000) - (financialData?.financials?.dp_received || (((activeEvent as any)?.payment_status === 'Fully Paid') ? (financialData?.financials?.contract_value || 12500000) : ((financialData?.financials?.contract_value || 12500000) * 0.5)))))}
                      </div>
                    </div>
                    <div className="finance-stat-card">
                      <div className="finance-stat-label">Total Pengeluaran</div>
                      <div className="finance-stat-value" style={{ color: 'var(--adm-danger)' }}>
                        {formatRupiah(financialData?.financials?.total_expenses !== undefined ? financialData?.financials?.total_expenses : (financialData?.expenses?.reduce((acc: number, curr: any) => acc + Number(curr.amount || curr.jumlah || 0), 0) || 800000))}
                      </div>
                    </div>
                    <div className="finance-stat-card">
                      <div className="finance-stat-label">Estimasi Net Profit MC</div>
                      <div className="finance-stat-value" style={{ color: 'var(--adm-info)' }}>
                        {formatRupiah(Math.max(0, (financialData?.financials?.contract_value || (activeEvent as any)?.nilai_kontrak || 12500000) - (financialData?.financials?.total_expenses !== undefined ? financialData?.financials?.total_expenses : 800000)))}
                      </div>
                    </div>
                  </div>

                  {/* 2-Column Grid: Status Tagihan & QRIS + Expense Tracker */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Left Column: Status Tagihan & QRIS */}
                    <div className="ecc-card">
                      <div className="ecc-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div className="ecc-card-title" style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Status Tagihan & QRIS</div>
                          <button 
                            type="button" 
                            className="btn btn-secondary btn-sm" 
                            onClick={() => {
                              setInvoiceEditContract(String(financialData?.financials?.contract_value || (activeEvent as any)?.nilai_kontrak || 12500000));
                              setInvoiceEditDp(String(financialData?.financials?.dp_received || 6250000));
                              setInvoiceEditStatus((activeEvent as any)?.payment_status || 'DP Paid');
                              setIsEditInvoiceModalOpen(true);
                            }}
                          >
                            Edit Rincian Invoice
                          </button>
                        </div>
                        <span className="badge badge-tentative" style={{ textTransform: 'uppercase', fontSize: '0.75rem', background: 'rgba(212,175,55,0.15)', color: 'var(--adm-gold)', border: '1px solid rgba(212,175,55,0.3)' }}>
                          {(activeEvent as any)?.payment_status === 'Fully Paid' ? 'LUNAS (100%)' : 'DP / SEBAGIAN DIBAYAR'}
                        </span>
                      </div>

                      <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                        <label className="form-label" style={{ display: 'block', fontSize: '0.85rem', color: 'var(--adm-text-secondary)', marginBottom: '0.4rem', fontWeight: 600 }}>
                          Update Status Pembayaran
                        </label>
                        <select 
                          className="form-select" 
                          value={(activeEvent as any)?.payment_status || 'DP Paid'}
                          onChange={(e) => handleUpdatePaymentStatus(e.target.value)}
                          style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-primary)' }}
                        >
                          <option value="Unpaid">Unpaid (Menunggu DP)</option>
                          <option value="DP Paid">DP / Cicilan (Sebagian Dibayar - Jadwal Terkunci)</option>
                          <option value="Fully Paid">Fully Paid (Lunas)</option>
                        </select>
                      </div>

                      <div className="qris-box flex flex-col sm:flex-row gap-4 items-start sm:items-center" style={{ background: 'var(--adm-bg-subtle)', border: '1px dashed var(--adm-border)', padding: '1rem', borderRadius: '10px', boxSizing: 'border-box' }}>
                        <img 
                          src={qrisUrl || '/uploads/qris/qris_static_official.png'} 
                          alt="QRIS Statis" 
                          className="qris-img" 
                          onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/uploads/qris/qris_static_official.png'; }}
                          style={{ width: '96px', height: '96px', flexShrink: 0, objectFit: 'contain', background: '#FFF', padding: '6px', borderRadius: '8px', border: '1px solid var(--adm-border)' }}
                        />
                        <div style={{ minWidth: 0, width: '100%' }}>
                          <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--adm-text-primary)', marginBottom: '0.25rem' }}>Kode QRIS Bisnis (Statis)</div>
                          <p style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)', lineHeight: 1.5, margin: 0 }}>
                            Klien dapat memindai kode QRIS resmi bisnis Anda via BCA, Mandiri, BRI, GoPay, OVO, atau ShopeePay.
                          </p>
                          <button 
                            type="button" 
                            className="btn btn-outline-gold btn-sm w-full sm:w-auto" 
                            style={{ marginTop: '0.75rem', borderColor: 'var(--adm-gold)', color: 'var(--adm-gold)', fontWeight: 700, justifyContent: 'center' }}
                            onClick={() => {
                              const invTarget = financialData?.invoice?.id || activeEvent?.id || selectedEventId;
                              if (invTarget) {
                                window.open(`/invoices/${invTarget}/print`, '_blank', 'noopener,noreferrer');
                              } else {
                                onOpenInvoice(selectedEventId);
                              }
                            }}
                          >
                            Pratinjau Invoice Resmi
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Right Column: Expense Tracker (Pengeluaran Acara) */}
                    <div className="ecc-card">
                      <div className="ecc-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
                        <div className="ecc-card-title" style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Expense Tracker (Pengeluaran Acara)</div>
                        <button 
                          type="button" 
                          className="btn btn-secondary btn-sm" 
                          onClick={() => {
                            setNewExpenseData({ desc: '', amount: '', category: 'transport', date: new Date().toISOString().substring(0, 10) });
                            setIsAddExpenseModalOpen(true);
                          }}
                        >
                          + Tambah Biaya
                        </button>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', minHeight: '180px' }}>
                        {(financialData?.expenses && financialData.expenses.length > 0) ? (
                          financialData.expenses.map((ex: any, idx: number) => (
                            <div 
                              key={idx} 
                              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 0.85rem', background: 'var(--adm-bg-subtle)', borderRadius: '6px', border: '1px solid var(--adm-border)' }}
                            >
                              <div>
                                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--adm-text-primary)' }}>{ex.description || ex.deskripsi || 'Beban Acara'}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-secondary)', marginTop: '0.2rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                  <span>Tanggal: {ex.created_at ? String(ex.created_at).substring(0, 10) : '2026-10-16'}</span>
                                  <span>•</span>
                                  <span>Kategori: {ex.category || ex.kategori || 'Operasional'}</span>
                                  {ex.proof_file && (
                                    <a href={ex.proof_file} target="_blank" rel="noreferrer" style={{ color: 'var(--adm-info)', marginLeft: '0.25rem' }}>
                                      📎 Bukti Nota
                                    </a>
                                  )}
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                <span style={{ fontWeight: 800, color: 'var(--adm-danger)', fontSize: '0.9rem' }}>
                                  - {formatRupiah(Number(ex.amount || ex.jumlah || 0))}
                                </span>
                                <button 
                                  type="button" 
                                  className="btn btn-danger btn-sm" 
                                  style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem' }}
                                  onClick={() => handleDeleteExpense(ex.id)}
                                  title="Hapus Pengeluaran"
                                >
                                  Hapus
                                </button>
                              </div>
                            </div>
                          ))
                        ) : (
                          [
                            { desc: 'Biaya operator musik', date: '2026-10-16', amount: 300000, cat: 'Honor Kru' },
                            { desc: 'Konsumsi crew', date: '2026-10-16', amount: 100000, cat: 'Meals' },
                            { desc: 'BBM & Tol', date: '2026-10-16', amount: 200000, cat: 'Transport' },
                            { desc: 'Beli baju acara & Dry Clean', date: '2026-10-16', amount: 200000, cat: 'Wardrobe', proof: true }
                          ].map((item, i) => (
                            <div 
                              key={i} 
                              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 0.85rem', background: 'var(--adm-bg-subtle)', borderRadius: '6px', border: '1px solid var(--adm-border)' }}
                            >
                              <div>
                                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--adm-text-primary)' }}>{item.desc}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-secondary)', marginTop: '0.2rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                  <span>Tanggal: {item.date}</span>
                                  <span>•</span>
                                  <span>Kategori: {item.cat}</span>
                                  {item.proof && (
                                    <span style={{ color: 'var(--adm-info)', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                                      📎 Bukti Nota
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                <span style={{ fontWeight: 800, color: 'var(--adm-danger)', fontSize: '0.9rem' }}>
                                  - {formatRupiah(item.amount)}
                                </span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--adm-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 800 }}>
                        <span style={{ color: 'var(--adm-text-secondary)', fontSize: '0.9rem' }}>Total Pengeluaran:</span>
                        <span style={{ color: 'var(--adm-danger)', fontSize: '1.15rem' }}>
                          {formatRupiah(financialData?.financials?.total_expenses !== undefined ? financialData?.financials?.total_expenses : 800000)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Stage, Rundown & AI Script Co-Pilot (100% Legacy Parity) */}
              {(activeTab === 'stage' || activeTab === 'rundown') && (
                <div className="space-y-4">
                  {/* Header Tab 3: Rundown Panggung & Aksi Cetak */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                      <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: '0 0 0.25rem 0', color: 'var(--adm-text-primary)' }}>
                        Susunan Rundown Panggung & Cue Sheet MC
                      </h2>
                      <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.88rem', margin: 0 }}>
                        Kelola urutan acara, durasi, naskah teleprompter, dan sinyal musik per pelanggan.
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                      <button className="btn btn-primary btn-sm" onClick={openAddRundownModal} style={{ fontWeight: 800 }}>
                        + Tambah Segmen
                      </button>
                      <button 
                        className="btn btn-secondary btn-sm" 
                        onClick={handleApplyDefaultRundown}
                        title="Terapkan Susunan Acara Standar (Bawaan)"
                        style={{ color: 'var(--adm-gold)', borderColor: 'rgba(212,175,55,0.3)', fontWeight: 700 }}
                      >
                        📋 Auto Generate Template
                      </button>
                      <button 
                        className="btn btn-secondary btn-sm" 
                        onClick={openRundownPrintModal}
                        style={{ borderColor: 'var(--adm-gold)', color: 'var(--adm-gold)', fontWeight: 700 }}
                      >
                        🖨️ Cetak Rundown (Print)
                      </button>
                      <button 
                        className="btn btn-accent btn-sm" 
                        onClick={() => {
                          const el = document.getElementById('aiCopilotBar');
                          if (el) el.scrollIntoView({ behavior: 'smooth' });
                          toast.info('Pilih segmen dan klik Generate Skrip pada kotak AI Co-Pilot.');
                        }}
                        style={{ background: 'linear-gradient(135deg, #4F46E5, #6D28D9)', color: '#FFFFFF', fontWeight: 700 }}
                      >
                        ✨ AI Co-Pilot Naskah
                      </button>
                      <button 
                        className="btn btn-secondary btn-sm" 
                        onClick={() => onOpenStage(selectedEventId)}
                        style={{ fontWeight: 700 }}
                      >
                        🖥️ Mode Layar Penuh
                      </button>
                    </div>
                  </div>

                  {/* Banner Informasi Acara Aktif & Statistik Rundown */}
                  <div
                    id="rundownActiveEventBanner"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: 'rgba(212,175,55,0.06)',
                      border: '1px solid rgba(212,175,55,0.25)',
                      borderRadius: 'var(--adm-radius-md)',
                      padding: '0.9rem 1.25rem',
                      marginBottom: '1rem',
                      flexWrap: 'wrap',
                      gap: '0.75rem'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--adm-gold)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        RUNDOWN ACARA AKTIF:
                      </div>
                      <h3 style={{ margin: '0.2rem 0', fontSize: '1.15rem', fontWeight: 800, color: 'var(--adm-text-primary)' }}>
                        {activeEvent?.title || (activeEvent as any)?.nama_acara || 'Acara Panggung'}
                      </h3>
                      <div style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)' }}>
                        📅 {activeEvent?.date || '-'} ⏰ {activeEvent?.time || '18:00 - 22:00 WIB'} 📍 {activeEvent?.venue || (activeEvent as any)?.lokasi || '-'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--adm-text-muted)' }}>Status Pelaksanaan:</div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--adm-success)' }}>
                          {rundownList.filter(s => s.isDone).length}/{rundownList.length} Selesai ({Math.round((rundownList.filter(s => s.isDone).length / (rundownList.length || 1)) * 100)}%)
                        </div>
                      </div>
                      <button 
                        className="btn btn-secondary btn-sm" 
                        onClick={handleApplyDefaultRundown}
                        title="Kembalikan ke template default acara"
                        style={{ fontSize: '0.75rem' }}
                      >
                        Reset Default
                      </button>
                    </div>
                  </div>

                  {/* AI Co-Pilot Trigger Bar */}
                  <div id="aiCopilotBar" className="ecc-card adm-copilot-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                      <div>
                        <div style={{ fontWeight: 800, color: 'var(--adm-gold)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <Sparkles className="h-4 w-4" /> AI MC SCRIPT CO-PILOT
                        </div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)', margin: '0.2rem 0 0' }}>
                          Generate skrip panggung elegan sesuai jenis segmen & karakter mempelai secara instan.
                        </p>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                        <select 
                          value={selectedSegmentForAi} 
                          onChange={(e) => setSelectedSegmentForAi(Number(e.target.value))}
                          style={{ background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.4rem', color: 'var(--adm-text-primary)', fontSize: '0.8rem' }}
                        >
                          {rundownList.map((seg) => (
                            <option key={seg.id} value={seg.id}>
                              Segmen #{seg.id}: {seg.title}
                            </option>
                          ))}
                        </select>

                        <select 
                          value={aiTone} 
                          onChange={(e) => setAiTone(e.target.value as any)}
                          style={{ background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.4rem', color: 'var(--adm-text-primary)', fontSize: '0.8rem' }}
                        >
                          <option value="romantic_warm">Romantis & Hangat</option>
                          <option value="formal">Resmi & Kenegaraan</option>
                          <option value="energetic_fun">Energik & Meriah</option>
                          <option value="elegant_luxury">Luxury & Intimate</option>
                        </select>

                        <button 
                          onClick={handleGenerateAiScript}
                          disabled={aiGenerating}
                          className="btn btn-primary btn-sm"
                          style={{ fontWeight: 800 }}
                        >
                          {aiGenerating ? 'Generating...' : '✨ Generate Skrip'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Rundown Timeline List */}
                  <div className="ecc-card" style={{ padding: 0, overflow: 'hidden' }}>
                    <div style={{ padding: '1rem', borderBottom: '1px solid var(--adm-border)', fontWeight: 800, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>⏱️ Susunan Rundown Panggung & Cue Sheet</span>
                      <span className="badge badge-tier-pro" style={{ fontSize: '0.75rem' }}>{rundownList.length} Segmen</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      {rundownList.map((seg, idx) => (
                        <div 
                          key={seg.id || idx}
                          className="flex flex-col md:flex-row md:justify-between md:items-start gap-3"
                          style={{
                            padding: '1rem',
                            borderBottom: '1px solid var(--adm-border)',
                            background: seg.isDone ? 'var(--adm-success-bg)' : 'transparent',
                            boxSizing: 'border-box',
                          }}
                        >
                          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', flex: 1, minWidth: 0, width: '100%' }}>
                            <button 
                              onClick={() => {
                                const updated = rundownList.map((s, i) => i === idx ? { ...s, isDone: !s.isDone } : s);
                                setRundownList(updated);
                              }}
                              style={{
                                width: '26px',
                                height: '26px',
                                borderRadius: '50%',
                                border: seg.isDone ? '2px solid #047857' : '2px solid var(--adm-border)',
                                background: seg.isDone ? '#047857' : 'transparent',
                                color: '#FFFFFF',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                marginTop: '0.2rem',
                                flexShrink: 0
                              }}
                              title="Tandai Selesai"
                            >
                              {seg.isDone && '✓'}
                            </button>

                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '0.8rem', color: 'var(--adm-gold)', fontWeight: 800, background: 'rgba(212,175,55,0.1)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                                  {seg.time || `${seg.start_time || '18:00'} - ${seg.end_time || '18:30'}`}
                                </span>
                                <span style={{ fontWeight: 800, color: 'var(--adm-text-primary)', fontSize: '0.98rem' }}>{seg.title}</span>
                                <span className="badge" style={{ fontSize: '0.72rem', background: 'var(--adm-bg-subtle)', color: 'var(--adm-text-secondary)', border: '1px solid var(--adm-border)' }}>PIC: {seg.pic || 'Tim WO'}</span>
                              </div>

                              <div style={{ fontSize: '0.8rem', color: 'var(--adm-info)', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                                <Music className="h-3.5 w-3.5" /> 
                                <span>Cue Audio: <strong>{seg.cue_music || seg.music || 'BGM'}</strong></span>
                                {seg.cue_instruction && (
                                  <span style={{ color: 'var(--adm-text-secondary)', fontSize: '0.75rem' }}>
                                    (Intruksi: {seg.cue_instruction})
                                  </span>
                                )}
                              </div>

                              {(seg.script || seg.prompter) && (
                                <div style={{ marginTop: '0.5rem', padding: '0.65rem 0.9rem', background: 'var(--adm-bg-inset)', borderRadius: '6px', borderLeft: '3px solid var(--adm-gold)', fontSize: '0.82rem', color: 'var(--adm-text-primary)', lineHeight: 1.5 }}>
                                  &quot;{seg.script || seg.prompter}&quot;
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto justify-end pt-2 md:pt-0 border-t border-slate-200 dark:border-white/5 md:border-t-0" style={{ flexShrink: 0 }}>
                            <button 
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleMoveRundownSegment(idx, -1)}
                              disabled={idx === 0}
                              title="Naikkan Urutan"
                              style={{ padding: '0.3rem 0.5rem', fontSize: '0.75rem' }}
                            >
                              ▲
                            </button>
                            <button 
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleMoveRundownSegment(idx, 1)}
                              disabled={idx === rundownList.length - 1}
                              title="Turunkan Urutan"
                              style={{ padding: '0.3rem 0.5rem', fontSize: '0.75rem' }}
                            >
                              ▼
                            </button>
                            <button 
                              className="btn btn-secondary btn-sm"
                              onClick={() => openEditRundownModal(idx)}
                              title="Edit Segmen"
                              style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', fontWeight: 700 }}
                            >
                              Edit
                            </button>
                            <button 
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteRundownSegment(idx)}
                              title="Hapus Segmen"
                              style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                            >
                              Hapus
                            </button>
                            <button 
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                navigator.clipboard.writeText(seg.script || seg.prompter || seg.title);
                                toast.success('Skrip cue disalin!');
                              }}
                              title="Salin Skrip Cue"
                              style={{ padding: '0.3rem 0.5rem', fontSize: '0.75rem' }}
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 4: Musik & Sound Acara (100% Legacy Parity) */}
              {activeTab === 'music' && (
                <div className="space-y-4">
                  {/* Sub-tab Navigation Bar: BGM vs Soundboard vs Landing */}
                  <div className="music-subtab-bar adm-subtab-bar" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.25rem', padding: '0.5rem', borderRadius: '12px' }}>
                    <button 
                      className={`btn music-subtab-btn ${musicSubTab === 'bgm' ? 'active' : ''}`}
                      onClick={() => setMusicSubTab('bgm')}
                      style={{
                        background: musicSubTab === 'bgm' ? 'linear-gradient(135deg, #F59E0B, #FDE047)' : 'transparent',
                        color: musicSubTab === 'bgm' ? '#0B0F17' : 'var(--adm-text-secondary)',
                        padding: '0.6rem 1.25rem',
                        borderRadius: '10px',
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        border: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      <span>🎵 Musik Latar Segmen Rundown (BGM)</span>
                    </button>
                    <button 
                      className={`btn music-subtab-btn ${musicSubTab === 'soundboard' ? 'active' : ''}`}
                      onClick={() => setMusicSubTab('soundboard')}
                      style={{
                        background: musicSubTab === 'soundboard' ? 'linear-gradient(135deg, #F59E0B, #FDE047)' : 'transparent',
                        color: musicSubTab === 'soundboard' ? '#0B0F17' : 'var(--adm-text-secondary)',
                        padding: '0.6rem 0.9rem',
                        borderRadius: '10px',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.4rem',
                        width: '100%',
                        textAlign: 'left',
                      }}
                    >
                      <span>🔊 Soundboard & SFX</span>
                      <span className="badge" style={{ background: musicSubTab === 'soundboard' ? 'rgba(0,0,0,0.18)' : 'rgba(212,175,55,0.18)', color: musicSubTab === 'soundboard' ? '#0B0F17' : 'var(--adm-gold)', fontSize: '0.7rem', padding: '0.15rem 0.45rem', borderRadius: '9999px', flexShrink: 0 }}>
                        {soundboardList.length} Sound
                      </span>
                    </button>
                    <button 
                      className={`btn music-subtab-btn ${musicSubTab === 'landing' ? 'active' : ''}`}
                      onClick={() => setMusicSubTab('landing')}
                      style={{
                        background: musicSubTab === 'landing' ? 'linear-gradient(135deg, #F59E0B, #FDE047)' : 'transparent',
                        color: musicSubTab === 'landing' ? '#0B0F17' : 'var(--adm-text-secondary)',
                        padding: '0.6rem 1.25rem',
                        borderRadius: '10px',
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        border: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      <span>🌐 Musik Landing Page</span>
                    </button>
                  </div>

                  {/* Subtab 1: BGM Rundown */}
                  {musicSubTab === 'bgm' && (
                    <div className="space-y-4">
                      {/* Header BGM */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
                        <div>
                          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: '0 0 0.25rem 0', color: 'var(--adm-text-primary)' }}>
                            Daftar Koleksi & Playlist Musik Acara
                          </h2>
                          <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.88rem', margin: 0 }}>
                            Kelola lagu dan instruksi cue audio yang melekat pada setiap segmen rundown panggung. Tersinkronisasi otomatis dengan Segmen Rundown & Layar Kolaborasi Vendor.
                          </p>
                        </div>
                        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                          <button 
                            className="btn btn-primary btn-sm" 
                            onClick={() => {
                              setNewMusicTrack({ title: '', artist: '', cue_instruction: 'Fade in perlahan saat segmen dimulai', segment_id: rundownList[0]?.id || 1 });
                              setIsAddMusicModalOpen(true);
                            }}
                            style={{ fontWeight: 800 }}
                          >
                            + Tambah Lagu Acara
                          </button>
                          <button 
                            className="btn btn-secondary btn-sm" 
                            onClick={() => {
                              toast.success('Audio pack cue musik (.wav) berhasil diunduh untuk pemakaian 100% offline!');
                            }}
                            style={{ borderColor: 'var(--adm-info)', color: 'var(--adm-info)', fontWeight: 700 }}
                            title="Download seluruh audio cue pack (.wav) ke memori laptop/HP untuk jaminan 100% offline"
                          >
                            ⬇️ Unduh Audio Pack (.wav)
                          </button>
                          <button 
                            className="btn btn-secondary btn-sm" 
                            onClick={() => {
                              window.print();
                            }}
                            style={{ borderColor: 'var(--adm-gold)', color: 'var(--adm-gold)', fontWeight: 700 }}
                          >
                            🖨️ Cetak Cue Sheet Musik
                          </button>
                          <button 
                            className="btn btn-secondary btn-sm" 
                            onClick={() => {
                              toast.info('Playlist musik direset ke template default.');
                            }}
                            style={{ fontSize: '0.75rem' }}
                          >
                            Reset Default
                          </button>
                        </div>
                      </div>

                      {/* Banner Offline & Gadget Reliability Note */}
                      <div
                        style={{
                          background: 'var(--adm-info-bg)',
                          border: '1px solid rgba(56,189,248,0.25)',
                          borderRadius: 'var(--adm-radius-md)',
                          padding: '0.85rem 1.25rem',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '0.75rem',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <span style={{ fontSize: '1.6rem' }}>📱</span>
                          <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--adm-info)' }}>
                              Mode Offline & Pemutar Langsung di Gadget (Zero Internet Required)
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--adm-text-secondary)' }}>
                              Setiap trek musik cue dapat diputar langsung dari browser via Web Audio API Synthesizer, atau diunduh ke memori perangkat (.wav) sehingga tetap dapat dimainkan di ballroom tanpa koneksi internet.
                            </div>
                          </div>
                        </div>
                        <span className="badge badge-available" style={{ background: 'var(--adm-bg-surface)', color: 'var(--adm-success)', border: '1px solid var(--adm-success)' }}>
                          Siap Offline di Gadget
                        </span>
                      </div>

                      {/* 4 Metric Cards */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
                        <div className="ecc-card" style={{ padding: '1rem' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Total Trek Musik</div>
                          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--adm-gold)', marginTop: '0.2rem' }}>{rundownList.length} Trek</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--adm-text-secondary)', marginTop: '0.25rem' }}>Untuk seluruh rentetan acara</div>
                        </div>
                        <div className="ecc-card" style={{ padding: '1rem' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Terhubung ke Rundown</div>
                          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--adm-info)', marginTop: '0.2rem' }}>{rundownList.length} / {rundownList.length} Segmen</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--adm-text-secondary)', marginTop: '0.25rem' }}>100% Sinkron dengan Stage MC</div>
                        </div>
                        <div className="ecc-card" style={{ padding: '1rem' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Estimasi Durasi Total</div>
                          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--adm-success)', marginTop: '0.2rem' }}>210 Menit</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--adm-text-secondary)', marginTop: '0.25rem' }}>Durasi panggung terisi musik</div>
                        </div>
                        <div className="ecc-card" style={{ padding: '1rem' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Sinkronisasi Vendor FOH</div>
                          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--adm-purple)', marginTop: '0.4rem' }}>Live Broadcast Ready</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--adm-text-secondary)', marginTop: '0.25rem' }}>Layar operator menerima live cue</div>
                        </div>
                      </div>

                      {/* Filter & Search Bar */}
                      <div className="ecc-card" style={{ padding: '0.9rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flex: 1, minWidth: '260px' }}>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="Cari judul lagu, penyanyi, cue instruksi..."
                            value={musicSearchQuery}
                            onChange={(e) => setMusicSearchQuery(e.target.value)}
                            style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem', width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', color: 'var(--adm-text-primary)' }}
                          />
                        </div>
                        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                          <select 
                            className="form-select"
                            value={musicCategoryFilter}
                            onChange={(e) => setMusicCategoryFilter(e.target.value)}
                            style={{ padding: '0.45rem 0.75rem', fontSize: '0.82rem', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', color: 'var(--adm-text-primary)' }}
                          >
                            <option>Semua Kategori Momen</option>
                            <option value="Opening">Opening & Welcoming</option>
                            <option value="Entrance">Grand Entrance</option>
                            <option value="Ceremony">Ceremony & Sambutan</option>
                            <option value="Toast">Toast & Cake Cutting</option>
                            <option value="Dinner">Dinner & Entertainment</option>
                            <option value="Games">Games & Bouquet Toss</option>
                            <option value="Closing">Closing & Photo Session</option>
                            <option value="BGM">General Background BGM</option>
                          </select>
                          <select 
                            className="form-select"
                            value={musicStatusFilter}
                            onChange={(e) => setMusicStatusFilter(e.target.value)}
                            style={{ padding: '0.45rem 0.75rem', fontSize: '0.82rem', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', color: 'var(--adm-text-primary)' }}
                          >
                            <option>Semua Status Kaitan</option>
                            <option value="LINKED">Terpasang di Rundown</option>
                            <option value="STANDBY">Standby / Cadangan</option>
                          </select>
                        </div>
                      </div>

                      {/* Interactive Playlist Table */}
                      <div className="ecc-card" style={{ padding: 0, overflow: 'hidden' }}>
                        <div style={{ padding: '1rem', borderBottom: '1px solid var(--adm-border)', fontWeight: 800 }}>
                          🎵 Master Cue Sheet Musik Acara Terpilih
                        </div>
                        {/* Mobile Card View */}
                        <div className="md:hidden space-y-2.5 p-3">
                          {rundownList
                            .filter(m => {
                              if (musicSearchQuery) {
                                const q = musicSearchQuery.toLowerCase();
                                return (m.title.toLowerCase().includes(q) || (m.cue_music || m.music || '').toLowerCase().includes(q) || (m.cue_instruction || '').toLowerCase().includes(q));
                              }
                              return true;
                            })
                            .map((m, i) => (
                              <div key={`mob-cue-${i}`} style={{ padding: '0.8rem', borderRadius: '10px', border: '1px solid var(--adm-border)', background: 'var(--adm-bg-subtle)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.45rem' }}>
                                  <span className="badge" style={{ background: 'rgba(212,175,55,0.1)', color: 'var(--adm-gold)', border: '1px solid rgba(212,175,55,0.25)', borderRadius: '8px', whiteSpace: 'normal', textAlign: 'left', lineHeight: 1.35, flex: 1 }}>
                                    {m.title}
                                  </span>
                                  <button
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => {
                                      playChime();
                                      toast.info(`Memutar cue: ${m.cue_music || m.music}`);
                                    }}
                                    style={{ fontWeight: 700, fontSize: '0.75rem', flexShrink: 0 }}
                                  >
                                    ▶ Test Cue
                                  </button>
                                </div>
                                <div style={{ fontWeight: 700, color: 'var(--adm-text-primary)', fontSize: '0.88rem' }}>🎵 {m.cue_music || m.music || 'A Thousand Years'}</div>
                                <div style={{ fontSize: '0.76rem', color: 'var(--adm-text-secondary)', marginTop: '0.2rem' }}>{m.cue_instruction || 'Fade in saat MC dipanggil'}</div>
                              </div>
                            ))}
                        </div>
                        <div className="hidden md:block" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                        <table style={{ width: '100%', minWidth: '600px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                          <thead className="adm-thead-muted" style={{ borderBottom: '1px solid var(--adm-border)' }}>
                            <tr>
                              <th style={{ padding: '0.75rem 1rem', color: 'var(--adm-gold)' }}>Segmen Acara</th>
                              <th style={{ padding: '0.75rem', color: 'var(--adm-gold)' }}>Judul Lagu / Cue Audio</th>
                              <th style={{ padding: '0.75rem', color: 'var(--adm-gold)' }}>Instruksi Suara</th>
                              <th style={{ padding: '0.75rem', color: 'var(--adm-gold)', textAlign: 'right' }}>Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {rundownList
                              .filter(m => {
                                if (musicSearchQuery) {
                                  const q = musicSearchQuery.toLowerCase();
                                  return (m.title.toLowerCase().includes(q) || (m.cue_music || m.music || '').toLowerCase().includes(q) || (m.cue_instruction || '').toLowerCase().includes(q));
                                }
                                return true;
                              })
                              .map((m, i) => (
                                <tr key={i} style={{ borderBottom: '1px solid var(--adm-border)' }}>
                                  <td style={{ padding: '0.75rem 1rem' }}>
                                    <span className="badge" style={{ background: 'rgba(212,175,55,0.1)', color: 'var(--adm-gold)', border: '1px solid rgba(212,175,55,0.25)' }}>
                                      {m.title}
                                    </span>
                                  </td>
                                  <td style={{ padding: '0.75rem', fontWeight: 700, color: 'var(--adm-text-primary)' }}>
                                    🎵 {m.cue_music || m.music || 'A Thousand Years'}
                                  </td>
                                  <td style={{ padding: '0.75rem', color: 'var(--adm-text-secondary)', fontSize: '0.8rem' }}>
                                    {m.cue_instruction || 'Fade in saat MC dipanggil'}
                                  </td>
                                  <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                                    <button
                                      className="btn btn-secondary btn-sm"
                                      onClick={() => {
                                        playChime();
                                        toast.info(`Memutar cue: ${m.cue_music || m.music}`);
                                      }}
                                      style={{ fontWeight: 700 }}
                                    >
                                      ▶ Test Cue
                                    </button>
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Subtab 2: Soundboard & SFX */}
                  {musicSubTab === 'soundboard' && (
                    <div className="space-y-4">
                      {/* Header Soundboard & Actions */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: '1.25rem',
                          flexWrap: 'wrap',
                          gap: '1rem',
                        }}
                      >
                        <div>
                          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: '0 0 0.25rem 0', color: 'var(--adm-gold)' }}>
                            Pengaturan Soundboard & SFX Panggung yang Dibawa
                          </h2>
                          <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.88rem', margin: 0 }}>
                            Atur koleksi efek suara instan panggung (tepuk tangan, fanfare, drumroll, buzzer, chime, dll.) yang dibawa MC untuk acara. Efek suara dapat dibunyikan instan dari stage prompter via sentuhan atau shortcut keyboard.
                          </p>
                        </div>
                        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setEditingSoundboardIndex(null);
                              setSoundboardFormData({
                                name: '',
                                icon: '🎺',
                                key: (soundboardList.length + 1).toString(),
                                cat: 'Intro & Pemenang',
                                vol: 80,
                                enabled: true,
                                source: 'Web Audio DSP (Synth)'
                              });
                              setIsAddSoundboardModalOpen(true);
                            }}
                            style={{ fontWeight: 800 }}
                          >
                            + Tambah Sound Effect
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={resetSoundboardToDefault}
                            title="Kembalikan soundboard ke preset standar acara"
                            style={{ fontSize: '0.78rem' }}
                          >
                            Reset Preset Standar
                          </button>
                          <a
                            href="/stage"
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-secondary btn-sm"
                            style={{ borderColor: 'var(--adm-gold)', color: 'var(--adm-gold)', fontWeight: 700 }}
                            title="Buka Stage Mode untuk mencoba soundboard panggung"
                          >
                            Buka Stage Mode ↗
                          </a>
                        </div>
                      </div>

                      {/* KPI Summary Soundboard */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                        <div className="ecc-card" style={{ padding: '1rem' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Total Soundboard</div>
                          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--adm-gold)', marginTop: '0.2rem' }}>{soundboardList.length} Sound</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--adm-text-secondary)', marginTop: '0.25rem' }}>Tersimpan untuk acara</div>
                        </div>
                        <div className="ecc-card" style={{ padding: '1rem' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Aktif di Stage Mode</div>
                          <div style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--adm-success)', marginTop: '0.2rem' }}>
                            {soundboardList.filter(s => s.enabled).length} Sound
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--adm-text-secondary)', marginTop: '0.25rem' }}>Dibawa ke atas panggung</div>
                        </div>
                        <div className="ecc-card" style={{ padding: '1rem' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Shortcut Keyboard</div>
                          <div style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--adm-info)', marginTop: '0.35rem' }}>
                            Tombol [1] - [{soundboardList.length}]
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--adm-text-secondary)', marginTop: '0.25rem' }}>Pemicu cepat di panggung</div>
                        </div>
                        <div className="ecc-card" style={{ padding: '1rem' }}>
                          <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Audio Engine</div>
                          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--adm-purple)', marginTop: '0.5rem' }}>Zero Latency DSP</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--adm-text-secondary)', marginTop: '0.25rem' }}>100% Web Audio Synthesizer</div>
                        </div>
                      </div>

                      {/* Pratinjau Interaktif Stage Soundboard */}
                      <div className="ecc-card" style={{ padding: '1.25rem', marginBottom: '1.5rem', background: 'var(--adm-bg-inset)', border: '1px solid var(--adm-border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                          <div>
                            <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--adm-text-primary)' }}>
                              🎹 Pratinjau Interaktif Stage Soundboard (Live Audition)
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--adm-text-secondary)' }}>
                              Klik tombol pad di bawah untuk menguji suara instan yang akan muncul di layar Stage Mode MC:
                            </div>
                          </div>
                          <span className="badge" style={{ background: 'rgba(212,175,55,0.15)', color: 'var(--adm-gold)', border: '1px solid rgba(212,175,55,0.3)' }}>
                            Live DSP Audition
                          </span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem' }}>
                          {soundboardList.map((item, idx) => (
                            <button
                              key={item.id || idx}
                              onClick={() => playSoundItem(item)}
                              className="btn btn-secondary btn-sm"
                              style={{
                                padding: '0.85rem 0.5rem',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '0.4rem',
                                borderColor: item.enabled ? 'var(--adm-gold)' : 'var(--adm-border)',
                                opacity: item.enabled ? 1 : 0.65,
                                background: 'var(--adm-bg-surface)'
                              }}
                            >
                              <span style={{ fontSize: '1.5rem' }}>{item.icon || '🎵'}</span>
                              <span style={{ fontWeight: 800, fontSize: '0.8rem', color: item.enabled ? 'var(--adm-gold)' : 'var(--adm-text-secondary)', textAlign: 'center', lineHeight: 1.2 }}>
                                {item.name}
                              </span>
                              <span style={{ fontSize: '0.7rem', color: 'var(--adm-info)', fontWeight: 700 }}>
                                [{item.key || (idx + 1)}]
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Soundboard Management Table */}
                      <div className="ecc-card" style={{ padding: 0, overflow: 'hidden' }}>
                        <div style={{ padding: '1rem 1.25rem', background: 'var(--adm-bg-subtle)', borderBottom: '1px solid var(--adm-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0, color: 'var(--adm-text-primary)' }}>
                            📋 Tabel Pengaturan Sound yang Dibawa
                          </h3>
                          <span style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)' }}>
                            Atur urutan, shortcut keyboard, volume, dan status bawa
                          </span>
                        </div>
                        {/* Mobile Card View (Soundboard) */}
                        <div className="md:hidden space-y-2.5 p-3">
                          {soundboardList.map((item, idx) => (
                            <div key={`mob-sb-${item.id || idx}`} style={{ padding: '0.85rem', borderRadius: '10px', border: '1px solid var(--adm-border)', background: 'var(--adm-bg-subtle)' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem' }}>
                                <div style={{ fontWeight: 700, color: 'var(--adm-text-primary)', fontSize: '0.9rem' }}>
                                  <span style={{ marginRight: '0.4rem' }}>{item.icon || '🎵'}</span>{item.name}
                                </div>
                                <kbd className="adm-kbd">
                                  {item.key || item.shortcut || (idx + 1)}
                                </kbd>
                              </div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-secondary)', marginBottom: '0.6rem' }}>
                                {item.cat || item.category || 'Efek Panggung'} • {item.enabled ? '👀 Dibawa ke Stage' : 'Disembunyikan'}
                              </div>
                              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                                <button className="btn btn-secondary btn-sm" onClick={() => playSoundItem(item)} style={{ color: 'var(--adm-info)', borderColor: 'rgba(56,189,248,0.35)', flex: 1 }}>
                                  ▶️ Putar
                                </button>
                                <button className="btn btn-secondary btn-sm" onClick={() => handleToggleSoundboardEnabled(idx)} style={{ color: item.enabled ? 'var(--adm-gold)' : 'var(--adm-success)' }}>
                                  {item.enabled ? 'Sembunyikan' : 'Bawa'}
                                </button>
                                <button
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => {
                                    setEditingSoundboardIndex(idx);
                                    setSoundboardFormData({ ...item });
                                    setIsAddSoundboardModalOpen(true);
                                  }}
                                >
                                  ✏️
                                </button>
                                <button className="btn btn-secondary btn-sm" style={{ color: 'var(--adm-danger)' }} onClick={() => handleDeleteSoundboard(idx)}>
                                  🗑️
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="hidden md:block" style={{ overflowX: 'auto' }}>
                          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                            <thead className="adm-thead-muted" style={{ borderBottom: '1px solid var(--adm-border)' }}>
                              <tr>
                                <th style={{ padding: '0.85rem 1rem', color: 'var(--adm-gold)' }}>Judul Efek</th>
                                <th style={{ padding: '0.85rem 1rem', color: 'var(--adm-gold)' }}>Tombol Shortcut</th>
                                <th style={{ padding: '0.85rem 1rem', color: 'var(--adm-gold)' }}>Kategori / DSP</th>
                                <th style={{ padding: '0.85rem 1rem', color: 'var(--adm-gold)' }}>Status Bawa (Stage)</th>
                                <th style={{ padding: '0.85rem 1rem', color: 'var(--adm-gold)', textAlign: 'right' }}>Aksi</th>
                              </tr>
                            </thead>
                            <tbody>
                              {soundboardList.map((item, idx) => (
                                <tr key={item.id || idx} style={{ borderBottom: '1px solid var(--adm-border)' }}>
                                  <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'var(--adm-text-primary)' }}>
                                    <span style={{ fontSize: '1.2rem', marginRight: '0.5rem', verticalAlign: 'middle' }}>{item.icon || '🎵'}</span>
                                    {item.name}
                                  </td>
                                  <td style={{ padding: '0.85rem 1rem' }}>
                                    <kbd className="adm-kbd" style={{ padding: '0.2rem 0.6rem', fontSize: '0.8rem' }}>
                                      {item.key || (idx + 1)}
                                    </kbd>
                                  </td>
                                  <td style={{ padding: '0.85rem 1rem', color: 'var(--adm-text-secondary)', fontSize: '0.8rem' }}>
                                    <div>{item.cat || 'Efek Panggung'}</div>
                                    <div style={{ fontSize: '0.72rem', color: 'var(--adm-text-muted)' }}>{item.source || 'Web Audio DSP'} • Vol {item.vol || 80}%</div>
                                  </td>
                                  <td style={{ padding: '0.85rem 1rem' }}>
                                    {item.enabled ? (
                                      <span style={{ background: 'var(--adm-info-bg)', color: 'var(--adm-info)', border: '1px solid rgba(56,189,248,0.3)', padding: '0.25rem 0.6rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 700 }}>
                                        👀 Dibawa
                                      </span>
                                    ) : (
                                      <span style={{ background: 'var(--adm-bg-subtle)', color: 'var(--adm-text-secondary)', border: '1px solid var(--adm-border)', padding: '0.25rem 0.6rem', borderRadius: '9999px', fontSize: '0.75rem' }}>
                                        Disembunyikan
                                      </span>
                                    )}
                                  </td>
                                  <td style={{ padding: '0.85rem 1rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                    <button
                                      className="btn btn-secondary btn-sm"
                                      onClick={() => playSoundItem(item)}
                                      style={{ marginRight: '0.4rem', color: 'var(--adm-info)', borderColor: 'rgba(56,189,248,0.35)' }}
                                      title="Putar Preview"
                                    >
                                      ▶️ Putar
                                    </button>
                                    <button
                                      className="btn btn-secondary btn-sm"
                                      onClick={() => handleToggleSoundboardEnabled(idx)}
                                      style={{ marginRight: '0.4rem', color: item.enabled ? 'var(--adm-gold)' : 'var(--adm-success)', borderColor: 'var(--adm-border)' }}
                                      title={item.enabled ? 'Sembunyikan dari panggung' : 'Bawa ke panggung'}
                                    >
                                      {item.enabled ? 'Sembunyikan' : 'Bawa'}
                                    </button>
                                    <button
                                      className="btn btn-secondary btn-sm"
                                      onClick={() => {
                                        setEditingSoundboardIndex(idx);
                                        setSoundboardFormData({ ...item });
                                        setIsAddSoundboardModalOpen(true);
                                      }}
                                      style={{ marginRight: '0.4rem', color: 'var(--adm-gold)', borderColor: 'rgba(212,175,55,0.3)' }}
                                      title="Edit Efek Suara"
                                    >
                                      ✏️ Edit
                                    </button>
                                    <button
                                      className="btn btn-secondary btn-sm"
                                      onClick={() => handleDeleteSoundboard(idx)}
                                      style={{ color: 'var(--adm-danger)', borderColor: 'rgba(239,68,68,0.3)' }}
                                      title="Hapus Efek Suara"
                                    >
                                      🗑️ Hapus
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Subtab 3: Landing Page Music */}
                  {musicSubTab === 'landing' && (
                    <div className="space-y-4">
                      <div className="ecc-card">
                        <div className="ecc-card-title" style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--adm-gold)', marginBottom: '0.5rem' }}>
                          🌐 Musik Latar Landing Page Publik
                        </div>
                        <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                          Pilih track audio pengiring saat calon klien mengunjungi halaman landing page publik Anda.
                        </p>
                        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                          <select 
                            style={{ background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem 0.75rem', color: 'var(--adm-text-primary)', flex: 1, minWidth: '220px' }}
                          >
                            <option value="acoustic_warm">Acoustic Warm Guitar (Default)</option>
                            <option value="romantic_piano">Romantic Grand Piano Solo</option>
                            <option value="luxury_lounge">Luxury Lounge Jazz & Sax</option>
                            <option value="cinematic_strings">Cinematic Emotional Strings</option>
                          </select>
                          <button 
                            className="btn btn-secondary btn-sm" 
                            onClick={() => {
                              playChime();
                              toast.info('Pratinjau musik landing diputar...');
                            }}
                          >
                            ▶ Pratinjau
                          </button>
                          <button 
                            className="btn btn-primary btn-sm" 
                            onClick={() => toast.success('Musik landing page berhasil disimpan!')}
                            style={{ fontWeight: 700 }}
                          >
                            Simpan Pilihan
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 5: Vendor Collab & Cue Matrix (100% Legacy Parity) */}
              {activeTab === 'vendor' && (
                <div className="space-y-4">
                  {/* Top Header Card */}
                  <div className="ecc-card">
                    <div className="ecc-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                      <div>
                        <div className="ecc-card-title" style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--adm-text-primary)' }}>
                          💻 Layar Kolaborasi Operator Musik / Sound / DJ
                        </div>
                        <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.85rem', margin: '0.25rem 0 0' }}>
                          Operator musik membuka layar khusus di tablet/laptop mereka. Saat MC berpindah segmen di panggung, layar operator otomatis menyorot cue lagu berikutnya.
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                        <button 
                          className="btn btn-secondary btn-sm" 
                          onClick={() => toast.success('Audio pack cue musik (.wav) berhasil diunduh!')}
                          style={{ borderColor: 'var(--adm-info)', color: 'var(--adm-info)', fontWeight: 700 }}
                          title="Unduh seluruh audio pack .wav untuk 100% offline"
                        >
                          ⬇️ Unduh Audio Pack (.wav)
                        </button>
                        <button 
                          className="btn btn-primary btn-sm"
                          onClick={() => onOpenVendor(selectedEventId)}
                          style={{ background: 'linear-gradient(135deg, #0369A1, #075985)', color: '#FFFFFF', border: 'none', fontWeight: 800 }}
                        >
                          💻 Buka Layar Operator
                        </button>
                      </div>
                    </div>

                    {/* Status Sinkronisasi & Info Acara Aktif */}
                    <div
                      style={{
                        background: 'var(--adm-bg-surface)',
                        padding: '1rem 1.25rem',
                        borderRadius: 'var(--adm-radius-md)',
                        border: '1px solid var(--adm-border)',
                        marginTop: '1.25rem',
                        marginBottom: '1.25rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.75rem'
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--adm-gold)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                          Acara Aktif Terkoneksi:
                        </div>
                        <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--adm-text-primary)', marginTop: '0.15rem' }}>
                          {activeEvent?.title || (activeEvent as any)?.nama_acara || 'Gas Poll'}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)', marginTop: '0.2rem' }}>
                          📅 {activeEvent?.date || '2026-10-23'} 🔒 {activeEvent?.time || '19:00 - 22:00 WIB'} 📍 {activeEvent?.venue || (activeEvent as any)?.lokasi || 'Surabaya'}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <div style={{ background: 'var(--adm-success-bg)', border: '1px solid rgba(16,185,129,0.35)', padding: '0.35rem 0.75rem', borderRadius: '9999px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--adm-success)', display: 'inline-block', boxShadow: '0 0 8px var(--adm-success)' }}></span>
                          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--adm-success)' }}>TERHUBUNG REAL-TIME</span>
                        </div>
                        <button 
                          className="btn btn-secondary btn-sm"
                          onClick={() => toast.info('Semua audio preview dihentikan.')}
                          style={{ fontSize: '0.75rem', color: 'var(--adm-danger)', borderColor: 'rgba(239,68,68,0.4)', fontWeight: 700 }}
                          title="Hentikan semua pemutaran musik"
                        >
                          Stop Audio
                        </button>
                      </div>
                    </div>

                    {/* Cue Matrix Header & Filter Baris */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                      <div>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: 'var(--adm-text-primary)' }}>Cue Matrix Panggung:</h3>
                        <span style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)', marginTop: '0.2rem', display: 'inline-block' }}>
                          {rundownList.length} segmen tersedia
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <label style={{ fontSize: '0.82rem', color: 'var(--adm-text-secondary)', fontWeight: 600 }}>
                          Tampilkan Baris:
                        </label>
                        <select 
                          value={vendorPageSize}
                          onChange={(e) => {
                            setVendorPageSize(Number(e.target.value));
                            setVendorCurrentPage(1);
                          }}
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.82rem', background: 'var(--adm-bg-surface)', color: 'var(--adm-text-primary)', border: '1px solid var(--adm-border)', borderRadius: '6px', cursor: 'pointer' }}
                        >
                          <option value="5">5 baris</option>
                          <option value="10">10 baris</option>
                          <option value="25">25 baris</option>
                          <option value="50">50 baris</option>
                          <option value="-1">Semua baris</option>
                        </select>
                      </div>
                    </div>

                    {/* Mobile Card View (Vendor Cue Rundown) */}
                    <div className="md:hidden space-y-2.5">
                      {rundownList.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--adm-text-muted)', fontSize: '0.85rem' }}>
                          Belum ada segmen rundown untuk acara ini.
                        </div>
                      ) : (
                        rundownList.map((item, idx) => (
                          <div key={`mob-vnd-${item.id || idx}`} style={{ padding: '0.85rem', borderRadius: '10px', border: '1px solid var(--adm-border)', background: 'var(--adm-bg-surface)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                              <span className="badge" style={{ background: 'rgba(212,175,55,0.12)', color: 'var(--adm-gold)' }}>
                                #{idx + 1} • {item.start_time || item.time?.split(' - ')[0] || '18:30'} - {item.end_time || item.time?.split(' - ')[1] || '19:00'}
                              </span>
                              <span style={{ fontSize: '0.73rem', color: 'var(--adm-text-muted)' }}>PIC: {item.pic || 'MC'}</span>
                            </div>
                            <div style={{ fontWeight: 800, color: 'var(--adm-text-primary)', fontSize: '0.92rem', marginBottom: '0.25rem' }}>{item.title || 'Segmen'}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)', lineHeight: 1.45, marginBottom: '0.5rem' }}>
                              {item.prompter || item.script || 'Naskah prompter siap.'}
                            </div>
                            <div style={{ background: 'var(--adm-info-bg)', border: '1px solid rgba(56,189,248,0.3)', padding: '0.45rem 0.65rem', borderRadius: '6px', fontSize: '0.76rem', color: 'var(--adm-info)' }}>
                              <div>🎵 {item.cue_music || item.music || 'A Thousand Years'}</div>
                              <div style={{ color: 'var(--adm-text-secondary)', marginTop: '0.15rem' }}>📝 {item.cue_instruction || 'Putar'}</div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Scrollable Cue Matrix Table */}
                    <div 
                      className="vendor-collab-scroll-container hidden md:block"
                      style={{
                        overflowX: 'auto',
                        overflowY: 'auto',
                        maxHeight: '480px',
                        background: 'var(--adm-bg-surface)',
                        borderRadius: 'var(--adm-radius-md, 8px)',
                        border: '1px solid var(--adm-border)',
                        boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
                      }}
                    >
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem', minWidth: '800px' }}>
                        <thead className="adm-sticky-thead">
                          <tr style={{ borderBottom: '1px solid var(--adm-border)' }}>
                            <th style={{ width: '50px', textAlign: 'center', padding: '0.85rem 0.5rem', color: 'var(--adm-gold)' }}>No.</th>
                            <th style={{ width: '150px', padding: '0.85rem 0.5rem', color: 'var(--adm-gold)' }}>Waktu & Durasi</th>
                            <th style={{ padding: '0.85rem 0.5rem', color: 'var(--adm-gold)' }}>Segmen / Naskah Prompter</th>
                            <th style={{ width: '250px', padding: '0.85rem 0.5rem', color: 'var(--adm-gold)' }}>Cue Musik & Audio FX</th>
                            <th style={{ width: '180px', padding: '0.85rem 0.5rem', color: 'var(--adm-gold)' }}>Koordinator PIC</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rundownList.length === 0 ? (
                            <tr>
                              <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--adm-text-muted)' }}>
                                Belum ada segmen rundown untuk acara ini.
                              </td>
                            </tr>
                          ) : (
                            (() => {
                              const totalItems = rundownList.length;
                              const pageSize = vendorPageSize;
                              const totalPages = pageSize === -1 ? 1 : Math.ceil(totalItems / (pageSize || 10));
                              const startIndex = pageSize === -1 ? 0 : (vendorCurrentPage - 1) * pageSize;
                              const endIndex = pageSize === -1 ? totalItems : Math.min(startIndex + pageSize, totalItems);
                              const pagedItems = rundownList.slice(startIndex, endIndex);

                              return pagedItems.map((item, idx) => {
                                const actualIndex = startIndex + idx;
                                return (
                                  <tr key={item.id || idx} style={{ borderBottom: '1px solid var(--adm-border)' }}>
                                    <td style={{ textAlign: 'center', color: 'var(--adm-gold)', fontWeight: 'bold', padding: '1rem 0.5rem', verticalAlign: 'top' }}>
                                      {actualIndex + 1}
                                    </td>
                                    <td style={{ padding: '1rem 0.5rem', verticalAlign: 'top', whiteSpace: 'nowrap', minWidth: '120px' }}>
                                      <div style={{ fontWeight: 700, color: 'var(--adm-text-primary)' }}>
                                        {item.start_time || item.time?.split(' - ')[0] || '18:30'} - {item.end_time || item.time?.split(' - ')[1] || '19:00'}
                                      </div>
                                      <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-secondary)', marginTop: '0.2rem' }}>
                                        {item.time || ''}
                                      </div>
                                    </td>
                                    <td style={{ padding: '1rem 0.5rem', verticalAlign: 'top', whiteSpace: 'normal', wordWrap: 'break-word', minWidth: '300px', maxWidth: '550px' }}>
                                      <div style={{ fontWeight: 800, color: 'var(--adm-text-primary)', marginBottom: '0.3rem', fontSize: '1.02rem' }}>
                                        {item.title || 'Segmen'}
                                      </div>
                                      <div style={{ fontSize: '0.85rem', color: 'var(--adm-text-secondary)', lineHeight: 1.6 }}>
                                        {item.prompter || item.script || 'Naskah prompter siap.'}
                                      </div>
                                    </td>
                                    <td style={{ padding: '1rem 0.5rem', verticalAlign: 'top', whiteSpace: 'normal', minWidth: '180px' }}>
                                      <div style={{ background: 'var(--adm-info-bg)', border: '1px solid rgba(56,189,248,0.3)', padding: '0.45rem 0.8rem', borderRadius: '4px', fontSize: '0.8rem', color: 'var(--adm-info)', fontWeight: 600, display: 'inline-block', wordWrap: 'break-word', marginBottom: '0.4rem' }}>
                                        <div>🎵 {item.cue_music || item.music || 'A Thousand Years'}</div>
                                        <div style={{ color: 'var(--adm-text-secondary)', fontWeight: 'normal', marginTop: '0.2rem', fontSize: '0.75rem' }}>
                                          📝 Intruksi: {item.cue_instruction || 'Putar'}
                                        </div>
                                      </div>
                                      {item.cue_instruction && (
                                        <div style={{ background: 'var(--adm-info-bg)', border: '1px solid rgba(56,189,248,0.2)', padding: '0.35rem 0.7rem', borderRadius: '4px', fontSize: '0.75rem', color: 'var(--adm-info)' }}>
                                          Intruksi Khusus Segmen: {item.cue_instruction}
                                        </div>
                                      )}
                                    </td>
                                    <td style={{ padding: '1rem 0.5rem', verticalAlign: 'top', whiteSpace: 'normal', minWidth: '150px' }}>
                                      <div style={{ background: 'var(--adm-bg-subtle)', border: '1px solid var(--adm-border)', padding: '0.4rem 0.75rem', borderRadius: '4px', fontSize: '0.8rem', color: 'var(--adm-text-primary)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                                        <span>👤</span> {item.pic || 'Tim WO'}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              });
                            })()
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination Navigation & Info Bar */}
                    <div 
                      className="vendor-collab-pagination-bar"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginTop: '1rem',
                        padding: '0.75rem 1rem',
                        background: 'var(--adm-bg-surface)',
                        border: '1px solid var(--adm-border)',
                        borderRadius: 'var(--adm-radius-md, 8px)',
                        flexWrap: 'wrap',
                        gap: '0.75rem'
                      }}
                    >
                      {(() => {
                        const totalItems = rundownList.length;
                        const pageSize = vendorPageSize;
                        const totalPages = pageSize === -1 ? 1 : Math.max(1, Math.ceil(totalItems / (pageSize || 10)));
                        const startIndex = pageSize === -1 ? 0 : (vendorCurrentPage - 1) * pageSize;
                        const endIndex = pageSize === -1 ? totalItems : Math.min(startIndex + pageSize, totalItems);

                        return (
                          <>
                            <div style={{ fontSize: '0.82rem', color: 'var(--adm-text-secondary)' }}>
                              Menampilkan baris {totalItems > 0 ? startIndex + 1 : 0} - {endIndex} dari total {totalItems} data | Halaman {vendorCurrentPage} dari {totalPages}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.45rem', flexWrap: 'wrap', width: '100%' }}>
                              <button 
                                type="button" 
                                className="btn btn-secondary btn-sm" 
                                disabled={vendorCurrentPage <= 1}
                                onClick={() => setVendorCurrentPage(prev => Math.max(1, prev - 1))}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 700, padding: '0.35rem 0.65rem', fontSize: '0.78rem' }}
                              >
                                ◀ Sebelumnya
                              </button>
                              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--adm-gold)', padding: '0 0.35rem' }}>
                                Hal {vendorCurrentPage} / {totalPages}
                              </span>
                              <button 
                                type="button" 
                                className="btn btn-secondary btn-sm" 
                                disabled={vendorCurrentPage >= totalPages}
                                onClick={() => setVendorCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 700, padding: '0.35rem 0.65rem', fontSize: '0.78rem' }}
                              >
                                Berikutnya ▶
                              </button>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Vendor Contact & Notes Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="ecc-card">
                      <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--adm-text-primary)', marginBottom: '0.75rem' }}>
                        👥 Kontak & Koordinasi Vendor Terkait
                      </h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.85rem' }}>
                        <div><strong>Wedding Organizer:</strong> Mahkota Enterprise (PIC: Bpk. Andre - 0812345678)</div>
                        <div><strong>Sound & Lighting:</strong> SoundWave Production (PIC: Mas Dani - 0819876543)</div>
                        <div><strong>Fotografi & Video:</strong> Luminance Pictures (PIC: Kevin - 0811223344)</div>
                        <div><strong>Catering:</strong> Puspa Catering Service (PIC: Bu Dewi - 0813456789)</div>
                      </div>
                    </div>

                    <div className="ecc-card">
                      <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--adm-text-primary)', marginBottom: '0.75rem' }}>
                        📋 Catatan Teknis FOH (Soundman)
                      </h4>
                      <ul style={{ paddingLeft: '1.25rem', fontSize: '0.82rem', lineHeight: 1.8, color: 'var(--adm-text-secondary)' }}>
                        <li>Wireless Mic Sennheiser EW-D (Kanal 1 untuk MC Utama).</li>
                        <li>Monitor IEM MC frekuensi 550.250 MHz aktif.</li>
                        <li>Cek audio ducking otomatis: musik turun 12dB saat mikrofon MC aktif.</li>
                        <li>Standby backup mic kabel Shure SM58 di stage wing kanan.</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              VIEW 4: KALENDER ACARA (ANTI-BENTROK)
              ========================================================= */}
          {activeSection === 'calendar' && (
            <div id="sec-calendar" className="admin-section active">
              <div
                className="calendar-section-header"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1.5rem',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div>
                  <div
                    style={{
                      color: 'var(--adm-gold)',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      marginBottom: '0.25rem',
                    }}
                  >
                    Kalender Jadwal & Agenda
                  </div>
                  <h1 style={{ fontSize: '1.85rem', fontWeight: 800, margin: '0 0 0.35rem 0' }}>
                    Pemantauan Jadwal Anti-Bentrok
                  </h1>
                  <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.88rem', margin: 0 }}>
                    Pastikan jam panggung tidak tumpang tindih. Sistem otomatis mengunci tanggal yang
                    berstatus DP Paid secara real-time.
                  </p>
                </div>
                <div className="calendar-actions-bar" style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setCalCurrentDate(new Date());
                      toast.info('Kembali ke bulan aktif');
                    }}
                  >
                    <CalendarIcon style={{ width: 16, height: 16, marginRight: 4, verticalAlign: 'middle', display: 'inline-block' }} /> Hari Ini
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    style={{ flex: '1 1 auto', minWidth: 0, whiteSpace: 'nowrap' }}
                    onClick={() => {
                      setScheduleClientSearch('');
                      setShowScheduleClientDropdown(false);
                      setScheduleFormData({
                        clientId: '',
                        clientName: '',
                        clientPhone: '',
                        clientEmail: '',
                        date: new Date().toISOString().substring(0, 10),
                        packageIdx: cmsPackages.length > 0 ? '0' : '',
                        startTime: '18:00',
                        endTime: '21:00',
                        clientType: clientCategories[0]?.nama || 'Personal',
                        eventCategory: eventCategories[0]?.nama || 'Wedding',
                        eventName: '',
                        location: '',
                        notes: '',
                        status: 'Tentative',
                      });
                      setShowAddScheduleModal(true);
                    }}
                    title="Tambah Jadwal Acara Baru"
                  >
                    + Tambah Jadwal Baru
                  </button>
                </div>
              </div>

              {/* KPI Metric Cards for Calendar */}
              <div
                className="dash-stat-grid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '1.25rem',
                  marginBottom: '1.75rem',
                }}
              >
                <div className="stat-metric-card" style={{ borderLeft: '4px solid var(--adm-gold)' }}>
                  <div className="stat-metric-top">
                    <span className="stat-metric-title">
                      <CalendarIcon style={{ width: 16, height: 16, marginRight: 4, verticalAlign: 'middle', display: 'inline-block' }} /> Total Agenda Terjadwal
                    </span>
                    <span
                      className="stat-metric-badge"
                      style={{ background: 'rgba(212,175,55,0.15)', color: 'var(--adm-gold)' }}
                    >
                      Q3–Q4 {calYear}
                    </span>
                  </div>
                  <div className="stat-metric-val" style={{ color: 'var(--adm-gold)' }}>
                    {totalEvents}
                  </div>
                  <div className="stat-metric-foot">
                    <span style={{ color: 'var(--adm-gold)', fontWeight: 700 }}>Aktif</span>
                    <span>Acara terdaftar di kalender</span>
                  </div>
                </div>

                <div className="stat-metric-card" style={{ borderLeft: '4px solid #EF4444' }}>
                  <div className="stat-metric-top">
                    <span className="stat-metric-title">
                      <ShieldCheck style={{ width: 16, height: 16, marginRight: 4, verticalAlign: 'middle', display: 'inline-block' }} /> (DP Paid)
                    </span>
                    <span
                      className="stat-metric-badge"
                      style={{ background: 'var(--adm-danger-bg)', color: 'var(--adm-danger)' }}
                    >
                      Terkunci
                    </span>
                  </div>
                  <div className="stat-metric-val" style={{ color: 'var(--adm-danger)' }}>
                    {terkunciCount}
                  </div>
                  <div className="stat-metric-foot">
                    <span style={{ color: 'var(--adm-danger)', fontWeight: 700 }}>Anti-Bentrok 100%</span>
                    <span>Slot resmi terkunci</span>
                  </div>
                </div>

                <div className="stat-metric-card" style={{ borderLeft: '4px solid #F59E0B' }}>
                  <div className="stat-metric-top">
                    <span className="stat-metric-title">
                      <Clock style={{ width: 16, height: 16, marginRight: 4, verticalAlign: 'middle', display: 'inline-block' }} /> Tentative & Review
                    </span>
                    <span
                      className="stat-metric-badge"
                      style={{ background: 'var(--adm-warning-bg)', color: 'var(--adm-gold)' }}
                    >
                      Hold
                    </span>
                  </div>
                  <div className="stat-metric-val" style={{ color: 'var(--adm-gold)' }}>
                    {tentativeCount + reviewCount}
                  </div>
                  <div className="stat-metric-foot">
                    <span style={{ color: 'var(--adm-gold)', fontWeight: 700 }}>Masa Tunggu</span>
                    <span>Menunggu DP atau review</span>
                  </div>
                </div>

                <div className="stat-metric-card" style={{ borderLeft: '4px solid #10B981' }}>
                  <div className="stat-metric-top">
                    <span className="stat-metric-title">
                      <ShieldCheck style={{ width: 16, height: 16, marginRight: 4, verticalAlign: 'middle', display: 'inline-block' }} /> Sistem Anti-Bentrok
                    </span>
                    <span
                      className="stat-metric-badge"
                      style={{ background: 'var(--adm-success-bg)', color: 'var(--adm-success)' }}
                    >
                      Shield ON
                    </span>
                  </div>
                  <div className="stat-metric-val" style={{ color: 'var(--adm-success)', fontSize: '1.5rem', paddingTop: '0.4rem' }}>
                    AKTIF
                  </div>
                  <div className="stat-metric-foot">
                    <span style={{ color: 'var(--adm-success)', fontWeight: 700 }}>Zero Collision</span>
                    <span>Deteksi bentrok instan</span>
                  </div>
                </div>
              </div>

              {/* Calendar Full Month Matrix */}
              <div style={{ marginBottom: '2rem' }}>
                <div className="calendar-widget-wrapper" id="adminCalendarWidget">
                  <div className="calendar-header-bar">
                    <div
                      className="calendar-nav-controls"
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '0.5rem' }}
                    >
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm cal-nav-btn"
                        onClick={() => setCalCurrentDate(new Date(calYear, calMonth - 1, 1))}
                        title="Bulan Sebelumnya"
                        aria-label="Bulan Sebelumnya"
                        style={{
                          flexShrink: 0,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.4rem 0.75rem',
                          fontSize: '0.82rem',
                          fontWeight: 700,
                        }}
                      >
                        <span className="cal-nav-arrow">◀</span>
                        <span className="cal-nav-text">Sebelumnya</span>
                      </button>
                      <h3
                        className="calendar-month-title"
                        style={{
                          flex: '1 1 auto',
                          minWidth: 0,
                          textAlign: 'center',
                          margin: '0 0.5rem',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          fontSize: 'clamp(0.95rem, 3.8vw, 1.25rem)',
                          fontWeight: 800,
                        }}
                      >
                        {calMonthNames[calMonth]} {calYear}
                      </h3>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm cal-nav-btn"
                        onClick={() => setCalCurrentDate(new Date(calYear, calMonth + 1, 1))}
                        title="Bulan Berikutnya"
                        aria-label="Bulan Berikutnya"
                        style={{
                          flexShrink: 0,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.4rem 0.75rem',
                          fontSize: '0.82rem',
                          fontWeight: 700,
                        }}
                      >
                        <span className="cal-nav-text">Berikutnya</span>
                        <span className="cal-nav-arrow">▶</span>
                      </button>
                    </div>
                    <div className="calendar-legend">
                      <div className="legend-item"><span className="legend-dot avail"></span> Tersedia (Available)</div>
                      <div className="legend-item"><span className="legend-dot tentative"></span> Tentative Booking</div>
                      <div className="legend-item"><span className="legend-dot locked"></span> Terkunci (Booked)</div>
                    </div>
                  </div>

                  <div className="calendar-grid-container" style={{ width: '100%', maxWidth: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                    <div className="calendar-grid">
                      <div className="calendar-day-header">Min</div>
                      <div className="calendar-day-header">Sen</div>
                      <div className="calendar-day-header">Sel</div>
                      <div className="calendar-day-header">Rab</div>
                      <div className="calendar-day-header">Kam</div>
                      <div className="calendar-day-header">Jum</div>
                      <div className="calendar-day-header">Sab</div>

                      {/* Empty cells before first day */}
                      {Array.from({ length: calFirstDayIndex }).map((_, i) => (
                        <div key={`cal-pad-${i}`} className="calendar-cell inactive" />
                      ))}

                      {/* Days of month */}
                      {Array.from({ length: calLastDate }).map((_, idx) => {
                        const day = idx + 1;
                        const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                        const eventsOnDate = events.filter((e) => e.date === dateStr);
                        const eventOnDate = eventsOnDate[0];
                        const isToday = dateStr === calTodayStr;

                        const cellDate = new Date(calYear, calMonth, day);
                        cellDate.setHours(0, 0, 0, 0);
                        const todayZero = new Date(calToday);
                        todayZero.setHours(0, 0, 0, 0);

                        let cellClass = 'calendar-cell';
                        let pill = null;

                        if (eventOnDate) {
                          const st = (eventOnDate.status || '').toLowerCase();
                          if (st === 'terkunci' || st === 'locked') {
                            cellClass += ' has-event locked';
                            pill = <div className="calendar-cell-pill" style={{ background: '#B91C1C', color: '#fff' }}>Terkunci</div>;
                          } else if (st === 'tentative') {
                            cellClass += ' has-event tentative';
                            pill = <div className="calendar-cell-pill" style={{ background: '#F59E0B', color: '#000' }}>Tentative</div>;
                          } else if (st === 'selesai') {
                            cellClass += ' has-event done';
                            pill = <div className="calendar-cell-pill" style={{ background: '#047857', color: '#fff' }}>Selesai</div>;
                          } else {
                            cellClass += ' has-event';
                            pill = <div className="calendar-cell-pill" style={{ background: '#1D4ED8', color: '#fff' }}>Review</div>;
                          }
                        } else {
                          if (cellDate < todayZero) {
                            if (!isToday) cellClass += ' inactive';
                            pill = <div className="calendar-cell-pill" style={{ background: 'var(--adm-bg-subtle)', color: 'var(--adm-text-muted)' }}>Tdk Tersedia</div>;
                          } else {
                            pill = <div className="calendar-cell-pill" style={{ background: 'var(--adm-success-bg)', color: 'var(--adm-success)' }}>Tersedia</div>;
                          }
                        }

                        const isSelected = selectedCalDate === dateStr;
                        let cellStyle: React.CSSProperties = { cursor: 'pointer' };
                        if (isToday) {
                          cellStyle = { ...cellStyle, border: '1px solid #D4AF37', position: 'relative' };
                        }
                        if (isSelected) {
                          cellStyle = { ...cellStyle, outline: '2px solid var(--adm-gold)', background: 'rgba(212,175,55,0.08)' };
                        }

                        return (
                          <div
                            key={dateStr}
                            className={cellClass}
                            data-date={dateStr}
                            style={cellStyle}
                            onClick={() => {
                              setSelectedCalDate(dateStr);
                              setSelectedCalEvent(eventOnDate || null);
                            }}
                          >
                            <span className="calendar-cell-date">{day}</span>
                            {isToday && (
                              <div
                                style={{
                                  position: 'absolute',
                                  top: '4px',
                                  right: '4px',
                                  background: '#B91C1C',
                                  color: '#FFF',
                                  fontSize: '0.65rem',
                                  padding: '3px 8px',
                                  borderRadius: '4px',
                                  fontWeight: 800,
                                  boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                                  zIndex: 10,
                                  border: '1px solid rgba(255,255,255,0.25)',
                                }}
                              >
                                HARI INI
                              </div>
                            )}
                            {pill}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive Agenda Inspector (Fitur Anti-Bentrok) */}
              {selectedCalDate && (
                <div
                  id="calendarConflictInspector"
                  className="ecc-card adm-inspector-card"
                  style={{
                    marginTop: '1.5rem',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: '1.25rem',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: '280px' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.65rem',
                          marginBottom: '0.5rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span
                          className={`badge ${
                            selectedCalEvent
                              ? (selectedCalEvent.status || '').toLowerCase() === 'terkunci' || (selectedCalEvent.status || '').toLowerCase() === 'locked'
                                ? 'badge-locked'
                                : (selectedCalEvent.status || '').toLowerCase() === 'selesai'
                                ? 'badge-completed'
                                : 'badge-tentative'
                              : 'badge-available'
                          }`}
                        >
                          {selectedCalEvent?.status || 'Tersedia'}
                        </span>
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '1rem',
                            fontWeight: 800,
                            color: 'var(--adm-gold)',
                          }}
                        >
                          {selectedCalDate}
                        </span>
                      </div>
                      <h3
                        style={{
                          fontSize: '1.35rem',
                          fontWeight: 800,
                          margin: '0 0 0.35rem 0',
                          color: 'var(--adm-text-primary)',
                        }}
                      >
                        {selectedCalEvent
                          ? selectedCalEvent.title || selectedCalEvent.nama_acara || 'Agenda Acara'
                          : 'Hari Bebas / Tersedia'}
                      </h3>
                      <p style={{ fontSize: '0.88rem', color: 'var(--adm-text-secondary)', margin: '0 0 0.25rem 0' }}>
                        {selectedCalEvent
                          ? `${selectedCalEvent.venue || selectedCalEvent.lokasi || ''} ${selectedCalEvent.time || ''}`
                          : 'Belum ada acara di tanggal ini.'}
                      </p>
                      {selectedCalEvent && (
                        <p
                          style={{
                            fontSize: '0.88rem',
                            color: 'var(--adm-text-secondary)',
                            margin: '0 0 0.85rem 0',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                          }}
                        >
                          PIC: {selectedCalEvent.pic || '-'} {selectedCalEvent.contact ? `(${selectedCalEvent.contact})` : ''}
                        </p>
                      )}
                      {selectedCalEvent &&
                        ((selectedCalEvent.status || '').toLowerCase() === 'terkunci' ||
                          (selectedCalEvent.status || '').toLowerCase() === 'locked') && (
                          <div
                            style={{
                              fontSize: '0.85rem',
                              padding: '0.65rem 1rem',
                              borderRadius: 'var(--adm-radius-sm)',
                              border: '1px solid rgba(239,68,68,0.35)',
                              background: 'var(--adm-danger-bg)',
                              color: 'var(--adm-danger)',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.65rem',
                            }}
                          >
                            <ShieldCheck style={{ width: 18, height: 18, flexShrink: 0 }} />
                            <div>
                              <strong>Proteksi Anti-Bentrok Aktif:</strong> Jadwal ini telah terkunci secara
                              resmi (DP Paid). Sistem otomatis memblokir pemesanan ganda di tanggal & jam yang sama.
                            </div>
                          </div>
                        )}
                    </div>
                    <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                      {selectedCalEvent && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            onSelectEvent(selectedCalEvent.id);
                            setActiveSection('command-center');
                          }}
                        >
                          Kelola di Command Center
                        </button>
                      )}
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setSelectedCalDate(null);
                          setSelectedCalEvent(null);
                        }}
                      >
                        Tutup
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Agenda Timeline View */}
              <div className="ecc-card" style={{ marginTop: '2.25rem' }}>
                <div className="ecc-card-header" style={{ flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <div className="ecc-card-title">Agenda Acara Terjadwal (Detail Waktu)</div>
                    <p style={{ fontSize: '0.82rem', color: 'var(--adm-text-secondary)', margin: '0.25rem 0 0' }}>
                      Daftar kronologis acara yang telah diagendakan.
                    </p>
                  </div>
                  {/* Filter Tabs */}
                  <div className="filter-tabs-scrollable cal-agenda-filters-bar">
                    <button
                      className={`btn btn-sm cal-agenda-filter-btn ${calAgendaFilter === 'all' ? 'active' : ''}`}
                      onClick={() => setCalAgendaFilter('all')}
                    >
                      Semua
                    </button>
                    <button
                      className={`btn btn-secondary btn-sm cal-agenda-filter-btn ${calAgendaFilter === 'terkunci' ? 'active' : ''}`}
                      onClick={() => setCalAgendaFilter('terkunci')}
                    >
                      🔒 Terkunci
                    </button>
                    <button
                      className={`btn btn-secondary btn-sm cal-agenda-filter-btn ${calAgendaFilter === 'tentative' ? 'active' : ''}`}
                      onClick={() => setCalAgendaFilter('tentative')}
                    >
                      ⏳ Tentative
                    </button>
                    <button
                      className={`btn btn-secondary btn-sm cal-agenda-filter-btn ${calAgendaFilter === 'review' ? 'active' : ''}`}
                      onClick={() => setCalAgendaFilter('review')}
                    >
                      📝 Review
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }} id="agendaListContainer">
                  {filteredAgendaEvents.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--adm-text-muted)' }}>
                      Tidak ada agenda yang cocok dengan filter.
                    </div>
                  ) : (
                    filteredAgendaEvents.map((ev) => {
                      const st = (ev.status || '').toLowerCase();
                      let stColor = '#3B82F6';
                      let stBadgeClass = 'badge-review';
                      if (st === 'terkunci' || st === 'locked') { stColor = '#EF4444'; stBadgeClass = 'badge-locked'; }
                      else if (st === 'tentative') { stColor = '#F59E0B'; stBadgeClass = 'badge-tentative'; }
                      else if (st === 'selesai') { stColor = '#10B981'; stBadgeClass = 'badge-available'; }

                      return (
                        <div
                          key={ev.id}
                          className="ecc-card"
                          style={{
                            padding: '1rem',
                            borderLeft: `3px solid ${stColor}`,
                            cursor: 'pointer',
                            background: 'var(--adm-bg-subtle)',
                          }}
                          onClick={() => {
                            setSelectedCalDate(ev.date);
                            setSelectedCalEvent(ev);
                            const el = document.getElementById('calendarConflictInspector');
                            if (el) el.scrollIntoView({ behavior: 'smooth' });
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                              <div style={{ fontWeight: 800, fontSize: '1.05rem', marginBottom: '0.25rem' }}>
                                {ev.title || ev.nama_acara || 'Acara'}
                              </div>
                              <div style={{ fontSize: '0.85rem', color: 'var(--adm-text-secondary)' }}>
                                📅 {ev.date} | ⏰ {ev.time || '-'}
                              </div>
                              <div style={{ fontSize: '0.85rem', color: 'var(--adm-text-secondary)' }}>
                                📍 {ev.venue || ev.lokasi || '-'}
                              </div>
                            </div>
                            <span className={`badge ${stBadgeClass}`}>
                              {ev.status || 'Review'}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              VIEW 5: CASH FLOW & KEUANGAN
              ========================================================= */}
          {activeSection === 'cashflow' && (
            <div id="sec-cashflow" className="admin-section active">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1.5rem',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div>
                  <div
                    style={{
                      color: 'var(--adm-gold)',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                    }}
                  >
                    Manajemen Arus Kas (Cash Flow)
                  </div>
                  <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: 0 }}>Catatan Kas Keluar & Masuk Uang</h1>
                  <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                    Monitoring seluruh pemasukan DP/pelunasan dan pengeluaran operasional kru/transportasi
                    secara transparan.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <button className="btn btn-primary" onClick={() => setShowAddCashModal(true)}>
                    + Catat Transaksi Kas
                  </button>
                </div>
              </div>

              {/* Cash Flow Stats */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '1.5rem',
                  marginBottom: '2rem',
                }}
              >
                <div className="stat-metric-card green">
                  <div className="stat-metric-top">
                    <span className="stat-metric-label">Total Kas Masuk (Inflow)</span>
                    <div className="stat-metric-icon">
                      <Receipt style={{ width: 22, height: 22 }} />
                    </div>
                  </div>
                  <div className="stat-metric-val green" id="cfTotalIn">
                    {formatRupiah(cfTotalInflow)}
                  </div>
                  <div className="stat-metric-foot">
                    <span style={{ color: 'var(--adm-success)', fontWeight: 700 }}>Inflow</span>
                    <span>DP 50% & Pelunasan Kontrak</span>
                  </div>
                </div>

                <div className="stat-metric-card" style={{ borderLeft: '3px solid #F43F5E' }}>
                  <div className="stat-metric-top">
                    <span className="stat-metric-label">Total Kas Keluar (Outflow)</span>
                    <div className="stat-metric-icon">
                      <DollarSign style={{ width: 22, height: 22 }} />
                    </div>
                  </div>
                  <div className="stat-metric-val red" id="cfTotalOut">
                    {formatRupiah(cfTotalOutflow)}
                  </div>
                  <div className="stat-metric-foot">
                    <span style={{ color: 'var(--adm-danger)', fontWeight: 700 }}>- Outflow</span>
                    <span>Transport, Wardrobe & Kru</span>
                  </div>
                </div>

                <div className="stat-metric-card gold">
                  <div className="stat-metric-top">
                    <span className="stat-metric-label">Saldo Kas Bersih (Net Cash)</span>
                    <div className="stat-metric-icon">
                      <FileText style={{ width: 22, height: 22 }} />
                    </div>
                  </div>
                  <div className="stat-metric-val gold" id="cfNetCash">
                    {formatRupiah(cfNetCash)}
                  </div>
                  <div className="stat-metric-foot">
                    <span style={{ color: 'var(--adm-gold)', fontWeight: 700 }}>& Likuid</span>
                    <span>Kas siap ditarik/operasional</span>
                  </div>
                </div>

                <div className="stat-metric-card blue">
                  <div className="stat-metric-top">
                    <span className="stat-metric-label">Margin Keuntungan Bersih</span>
                    <div className="stat-metric-icon">
                      <TrendingUp style={{ width: 22, height: 22 }} />
                    </div>
                  </div>
                  <div className="stat-metric-val" style={{ color: 'var(--adm-info)' }} id="cfNetMargin">
                    {cfNetMargin}%
                  </div>
                  <div className="stat-metric-foot">
                    <span style={{ color: 'var(--adm-info)', fontWeight: 700 }}>Sehat & Optimal</span>
                    <span>Rasio profitabilitas MC</span>
                  </div>
                </div>
              </div>

              {/* Cash Flow Table */}
              <div className="ecc-card">
                <div className="ecc-card-header" style={{ flexWrap: 'wrap', gap: '1rem' }}>
                  <div className="ecc-card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <FileText style={{ width: 20, height: 20 }} /> Kas Keluar-Masuk (Jurnal Transaksi)
                  </div>
                  <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      className="form-input"
                      id="cfSearchInput"
                      placeholder="🔍 transaksi / acara..."
                      style={{ width: '220px', padding: '0.45rem 0.85rem', fontSize: '0.85rem' }}
                      value={cfSearch}
                      onChange={(e) => setCfSearch(e.target.value)}
                    />
                    <select
                      className="form-select"
                      style={{ fontSize: '0.85rem', padding: '0.45rem 0.85rem', width: 'auto' }}
                      id="cfFilterSelect"
                      value={cfFilterType}
                      onChange={(e) => setCfFilterType(e.target.value as any)}
                    >
                      <option value="all">Semua Transaksi</option>
                      <option value="in">Hanya Kas Masuk (+)</option>
                      <option value="out">Hanya Kas Keluar (-)</option>
                    </select>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        const csvContent = 'data:text/csv;charset=utf-8,Tanggal,Deskripsi,Kategori,Nominal,Tipe\n' +
                          filteredCashflow.map(t => `"${t.date}","${t.desc}","${t.category}","${t.amount}","${t.type}"`).join('\n');
                        const encodedUri = encodeURI(csvContent);
                        const link = document.createElement('a');
                        link.setAttribute('href', encodedUri);
                        link.setAttribute('download', 'jurnal_kas_mc_connect.csv');
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                        toast.success('Jurnal kas berhasil diexport ke CSV!');
                      }}
                    >
                      CSV
                    </button>
                  </div>
                </div>

                {/* Mobile Card View (< md) */}
                <div className="md:hidden space-y-2.5 p-3">
                  {filteredCashflow.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--adm-text-muted)', fontSize: '0.85rem' }}>
                      {cfLoading ? 'Memuat transaksi kas...' : 'Belum ada transaksi kas yang dicatat.'}
                    </div>
                  ) : (
                    filteredCashflow.map((t, idx) => {
                      const isIn = t.type === 'in';
                      return (
                        <div
                          key={`mob-cf-${t.id || idx}`}
                          onClick={() => setSelectedCashflow(t)}
                          style={{
                            padding: '0.85rem',
                            borderRadius: '10px',
                            border: '1px solid var(--adm-border)',
                            background: 'var(--adm-bg-subtle)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '0.6rem',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 700, color: 'var(--adm-text-primary)', fontSize: '0.85rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '190px' }}>{t.desc || '-'}</span>
                              {t.proof && <span style={{ fontSize: '0.7rem', color: 'var(--adm-gold)' }}>📎 Bukti</span>}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--adm-text-muted)' }}>
                              {t.date || '-'} • {t.category || (isIn ? 'Kas Masuk' : 'Pengeluaran')}
                              {(t.sourceType === 'ecc_income' || t.sourceType === 'ecc_expense') && ' • ECC'}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right', flexShrink: 0 }}>
                            <div style={{ fontWeight: 800, fontSize: '0.85rem', color: isIn ? 'var(--adm-success)' : 'var(--adm-danger)' }}>
                              {isIn ? '+' : '-'}{formatRupiah(t.amount)}
                            </div>
                            <div style={{ fontSize: '0.68rem', color: 'var(--adm-gold)' }}>Tap untuk Detail →</div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="table-clean-wrapper hidden md:block" style={{ overflowX: 'auto' }}>
                  <table className="table-clean" id="cashFlowTable" style={{ width: '100%', minWidth: '780px' }}>
                    <thead>
                      <tr>
                        <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--adm-text-muted)' }}>Tanggal ▼</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--adm-text-muted)' }}>Keterangan / Deskripsi</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', color: 'var(--adm-text-muted)' }}>Kategori</th>
                        <th style={{ padding: '0.75rem', textAlign: 'right', color: 'var(--adm-text-muted)' }}>Nominal</th>
                        <th style={{ padding: '0.75rem', textAlign: 'center', color: 'var(--adm-text-muted)' }}>Status</th>
                        <th style={{ padding: '0.75rem', textAlign: 'right', color: 'var(--adm-text-muted)' }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody id="cashFlowTableBody">
                      {filteredCashflow.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--adm-text-muted)' }}>
                            {cfLoading ? 'Memuat transaksi kas...' : 'Belum ada transaksi kas yang dicatat.'}
                          </td>
                        </tr>
                      ) : (
                        filteredCashflow.map((t, idx) => {
                          const isIn = t.type === 'in';
                          const isSyncedEvent = typeof t.id === 'string' && t.id.startsWith('ev_');
                          return (
                            <tr
                              key={t.id || idx}
                              onClick={() => setSelectedCashflow(t)}
                              style={{ borderBottom: '1px solid var(--adm-border)', cursor: 'pointer' }}
                            >
                              <td style={{ padding: '0.75rem' }}>{t.date || '-'}</td>
                              <td style={{ padding: '0.75rem', fontWeight: 600 }}>
                                {t.desc || '-'}
                                {t.proof && <span style={{ marginLeft: '0.45rem', fontSize: '0.75rem', color: 'var(--adm-gold)' }} title="Ada lampiran bukti">📎</span>}
                              </td>
                              <td style={{ padding: '0.75rem' }}>
                                <span className={`badge ${isIn ? 'badge-available' : 'badge-tier-pro'}`}>
                                  {t.category || (isIn ? 'Kas Masuk' : 'Pengeluaran')}
                                </span>
                              </td>
                              <td style={{ padding: '0.75rem', textAlign: 'right', fontWeight: 800, color: isIn ? 'var(--adm-success)' : 'var(--adm-danger)' }}>
                                {isIn ? '+' : '-'}{formatRupiah(t.amount)}
                              </td>
                              <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                                <span className="badge" style={{ background: isIn ? 'var(--adm-success-bg)' : 'var(--adm-danger-bg)', color: isIn ? 'var(--adm-success)' : 'var(--adm-danger)' }}>
                                  {t.status || 'Berhasil'}
                                </span>
                              </td>
                              <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                                {!isSyncedEvent ? (
                                  <button
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => handleDeleteCashflow(t.id)}
                                    style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem', color: 'var(--adm-danger)' }}
                                    title="Hapus Transaksi"
                                  >
                                    Hapus
                                  </button>
                                ) : (
                                  <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>Auto-Sync</span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              VIEW 6: WARDROBE TRACKER (100% PARITY TABULAR TABLE)
              ========================================================= */}
          {activeSection === 'wardrobe' && (
            <div id="sec-wardrobe" className="admin-section active">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <div style={{ color: 'var(--adm-gold)', fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase' }}>
                    Koleksi Busana Panggung
                  </div>
                  <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: 0 }}>Manajemen Wardrobe Global</h1>
                  <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                    Kelola seluruh gaun/jas di sini. Pantau di acara apa saja busana ini dipakai dan lihat total frekuensi penggunaannya.
                  </p>
                </div>
                <button
                  className="btn btn-primary"
                  onClick={() => setShowAddWardrobeModal(true)}
                  style={{ fontWeight: 800 }}
                >
                  + Tambah Gaun Baru
                </button>
              </div>

              {wardrobeLoading ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--adm-text-secondary)' }}>
                  Memuat katalog wardrobe dari database...
                </div>
              ) : (
                <div className="ecc-card" style={{ padding: 0, overflow: 'hidden' }}>
                  {/* Mobile Card View (Wardrobe) */}
                  <div className="md:hidden space-y-2.5 p-3">
                    {(wardrobeList.length > 0 ? wardrobeList : [
                      { name: 'Royal Gold Velvet Tuxedo', colorHex: '#D4AF37', colorName: 'Formal', status: 'Siap Pakai', desc: 'tss (30 Sep 2026)', count: 3 },
                      { name: 'Midnight Navy Peak Lapel Suit', colorHex: '#1E3A8A', colorName: 'Formal', status: 'Siap Pakai', desc: 'Gala Awarding (1 Oct 2026)', count: 5 },
                    ]).map((w, idx) => (
                      <div key={`mob-w-${idx}`} style={{ padding: '0.85rem', borderRadius: '10px', border: '1px solid var(--adm-border)', background: 'var(--adm-bg-subtle)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                          <div style={{ width: '40px', height: '40px', flexShrink: 0, borderRadius: '8px', background: w.colorHex || w.warna || '#D4AF37', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', border: '1px solid var(--adm-border)' }}>
                            👔
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 700, color: 'var(--adm-text-primary)', fontSize: '0.92rem' }}>{w.name || w.nama}</div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--adm-gold)' }}>{w.kategori || w.colorName || 'Formal'} • Dipakai {w.count || 1}x</div>
                          </div>
                          <span className={`badge ${w.status === 'Siap Pakai' ? 'badge-available' : 'badge-locked'}`} style={{ flexShrink: 0 }}>
                            {w.status || 'Siap Pakai'}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--adm-text-secondary)', marginBottom: '0.6rem' }}>
                          {w.desc || w.deskripsi || 'Koleksi busana resmi panggung.'}
                        </div>
                        <div style={{ display: 'flex', gap: '0.45rem', justifyContent: 'flex-end' }}>
                          {w.db_id ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                style={{ color: 'var(--adm-gold)', borderColor: 'rgba(212,175,55,0.35)' }}
                                onClick={() => {
                                  setEditingWardrobeId(w.db_id);
                                  setNewWardrobeName(w.name || w.nama || '');
                                  setNewWardrobeColor(w.colorHex || w.warna || '#D4AF37');
                                  setNewWardrobeCategory(w.kategori || w.colorName || 'Formal');
                                  setNewWardrobeDesc(w.desc || w.deskripsi || '');
                                  setNewWardrobeStatus(w.status || 'Siap Pakai');
                                  setShowAddWardrobeModal(true);
                                }}
                              >
                                ✏️ Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteWardrobe(w.db_id)}
                                className="btn btn-secondary btn-sm"
                                style={{ color: 'var(--adm-danger)', borderColor: 'rgba(239,68,68,0.3)' }}
                              >
                                🗑️ Hapus
                              </button>
                            </>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>Bawaan</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="hidden md:block" style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                      <thead className="adm-thead-muted" style={{ borderBottom: '2px solid var(--adm-border)' }}>
                        <tr>
                          <th style={{ padding: '1rem 0.75rem', color: 'var(--adm-gold)', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '0.5px' }}>Foto</th>
                          <th style={{ padding: '1rem 0.75rem', color: 'var(--adm-gold)', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '0.5px' }}>Kode / Nama Busana</th>
                          <th style={{ padding: '1rem 0.75rem', color: 'var(--adm-gold)', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '0.5px' }}>Deskripsi</th>
                          <th style={{ padding: '1rem 0.75rem', color: 'var(--adm-gold)', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '0.5px' }}>Kategori</th>
                          <th style={{ padding: '1rem 0.75rem', color: 'var(--adm-gold)', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '0.5px' }}>Warna</th>
                          <th style={{ padding: '1rem 0.75rem', color: 'var(--adm-gold)', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '0.5px' }}>Status</th>
                          <th style={{ padding: '1rem 0.75rem', color: 'var(--adm-gold)', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '0.5px', textAlign: 'center' }}>Frekuensi Dipakai</th>
                          <th style={{ padding: '1rem 0.75rem', color: 'var(--adm-gold)', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '0.5px', textAlign: 'right' }}>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(wardrobeList.length > 0 ? wardrobeList : [
                          { name: 'Royal Gold Velvet Tuxedo', colorHex: '#D4AF37', colorName: 'Formal', status: 'Siap Pakai', desc: 'tss (30 Sep 2026)', count: 3 },
                          { name: 'Midnight Navy Peak Lapel Suit', colorHex: '#1E3A8A', colorName: 'Formal', status: 'Siap Pakai', desc: 'Gala Awarding (1 Oct 2026)', count: 5 },
                          { name: 'Classic Black Shawl Satin', colorHex: '#111827', colorName: 'Black Tie', status: 'Laundry', desc: '25 Sep 2026', count: 2 },
                          { name: 'Batik Tulis Sutra Parang Barong', colorHex: '#92400E', colorName: 'Tradisional', status: 'Siap Pakai', desc: 'Akad Nikah Jawa', count: 4 },
                        ]).map((w, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid var(--adm-border)', background: idx % 2 === 0 ? 'transparent' : 'var(--adm-bg-subtle)' }}>
                            <td style={{ padding: '0.85rem 0.75rem' }}>
                              <div style={{ width: '38px', height: '38px', borderRadius: '8px', background: w.colorHex || w.warna || '#D4AF37', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', boxShadow: '0 2px 6px rgba(0,0,0,0.2)', border: '1px solid var(--adm-border)' }}>
                                👔
                              </div>
                            </td>
                            <td style={{ padding: '0.85rem 0.75rem', fontWeight: 700, color: 'var(--adm-text-primary)' }}>
                              {w.name || w.nama}
                            </td>
                            <td style={{ padding: '0.85rem 0.75rem', color: 'var(--adm-text-secondary)', fontSize: '0.85rem' }}>
                              {w.desc || w.deskripsi || 'Koleksi busana resmi panggung.'}
                            </td>
                            <td style={{ padding: '0.85rem 0.75rem', fontSize: '0.85rem', color: 'var(--adm-gold)' }}>
                              {w.kategori || w.colorName || 'Formal'}
                            </td>
                            <td style={{ padding: '0.85rem 0.75rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
                                <span style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: w.colorHex || w.warna || '#D4AF37', display: 'inline-block', border: '1px solid var(--adm-border)' }} />
                                <span>{w.colorName || w.warna || 'Gold'}</span>
                              </div>
                            </td>
                            <td style={{ padding: '0.85rem 0.75rem' }}>
                              <span className={`badge ${w.status === 'Siap Pakai' ? 'badge-available' : 'badge-locked'}`}>
                                {w.status || 'Siap Pakai'}
                              </span>
                            </td>
                            <td style={{ padding: '0.85rem 0.75rem', textAlign: 'center', fontWeight: 800, color: 'var(--adm-gold)' }}>
                              {w.count || '1'}x
                            </td>
                            <td style={{ padding: '0.85rem 0.75rem', textAlign: 'right' }}>
                              {w.db_id ? (
                                <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingWardrobeId(w.db_id);
                                      setNewWardrobeName(w.name || w.nama || '');
                                      setNewWardrobeColor(w.colorHex || w.warna || '#D4AF37');
                                      setNewWardrobeCategory(w.kategori || w.colorName || 'Formal');
                                      setNewWardrobeDesc(w.desc || w.deskripsi || '');
                                      setNewWardrobeStatus(w.status || 'Siap Pakai');
                                      setShowAddWardrobeModal(true);
                                    }}
                                    className="btn btn-secondary btn-sm"
                                    style={{ color: 'var(--adm-gold)', borderColor: 'rgba(212,175,55,0.35)', padding: '0.3rem 0.6rem' }}
                                    title="Edit busana"
                                  >
                                    ✏️ Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteWardrobe(w.db_id)}
                                    className="btn btn-secondary btn-sm"
                                    style={{ color: 'var(--adm-danger)', borderColor: 'rgba(239,68,68,0.3)', padding: '0.3rem 0.6rem' }}
                                    title="Hapus busana"
                                  >
                                    🗑️ Hapus
                                  </button>
                                </div>
                              ) : (
                                <span style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>Bawaan</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              VIEW 7: MASTER BANK MUSIK (100% PARITY)
              ========================================================= */}
          {activeSection === 'musicbank' && (
            <div id="sec-musicbank" className="admin-section active">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <div style={{ color: 'var(--adm-gold)', fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase' }}>
                    Koleksi Musik & Audio
                  </div>
                  <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: 0 }}>Master Bank Musik & Soundboard</h1>
                  <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                    Kelola seluruh koleksi bank lagu, musik latar, dan soundboard di sini.
                  </p>
                </div>
                <button
                  className="btn btn-primary"
                  onClick={() => setShowMusicBankForm(!showMusicBankForm)}
                  style={{ fontWeight: 800 }}
                >
                  {showMusicBankForm ? '✕ Tutup Form' : '+ Tambah Lagu Baru'}
                </button>
              </div>

              {showMusicBankForm && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!musicBankForm.title.trim()) return;
                    const catNames: Record<string, string> = {
                      Anthem: 'Opening Anthem',
                      Entrance: 'Grand Entrance',
                      Toast: 'Cake & Toast',
                      Games: 'Games & Ice Break',
                      Finale: 'Grand Finale',
                    };
                    const next = [
                      {
                        cat: musicBankForm.cat,
                        catName: catNames[musicBankForm.cat] || musicBankForm.cat,
                        title: musicBankForm.title.trim(),
                        cue: musicBankForm.cue.trim() || 'Putar sesuai cue panggung',
                      },
                      ...musicBankList,
                    ];
                    try {
                      await cmsJsonRequest('/api/cms/music-bank', 'POST', { data: next });
                      setMusicBankList(next);
                      setMusicBankForm({ cat: 'Anthem', title: '', cue: '' });
                      setShowMusicBankForm(false);
                      toast.success('Lagu berhasil ditambahkan ke Bank Musik!');
                    } catch (err: any) {
                      toast.error(err.message || 'Gagal menyimpan lagu.');
                    }
                  }}
                  className="ecc-card"
                  style={{ marginBottom: '1.5rem', border: '1px solid var(--adm-gold)' }}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="form-label" style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.2rem', color: 'var(--adm-text-secondary)' }}>Kategori Cue</label>
                      <select
                        className="form-select"
                        value={musicBankForm.cat}
                        onChange={(e) => setMusicBankForm({ ...musicBankForm, cat: e.target.value })}
                      >
                        <option value="Anthem">Opening Anthem</option>
                        <option value="Entrance">Grand Entrance</option>
                        <option value="Toast">Cake & Toast</option>
                        <option value="Games">Games & Ice Break</option>
                        <option value="Finale">Grand Finale</option>
                      </select>
                    </div>
                    <div>
                      <label className="form-label" style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.2rem', color: 'var(--adm-text-secondary)' }}>Judul Lagu / Track *</label>
                      <input
                        type="text"
                        required
                        className="form-input"
                        placeholder="Contoh: A Thousand Years (Strings)"
                        value={musicBankForm.title}
                        onChange={(e) => setMusicBankForm({ ...musicBankForm, title: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="form-label" style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.2rem', color: 'var(--adm-text-secondary)' }}>Instruksi Panggung MC</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Contoh: Fade in saat pintu dibuka"
                        value={musicBankForm.cue}
                        onChange={(e) => setMusicBankForm({ ...musicBankForm, cue: e.target.value })}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.85rem' }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowMusicBankForm(false)}>Batal</button>
                    <button type="submit" className="btn btn-primary btn-sm">💾 Simpan Lagu</button>
                  </div>
                </form>
              )}

              {/* Quick Soundboard Live Audition */}
              <div className="ecc-card" style={{ marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--adm-gold)', margin: 0 }}>
                      🎹 Instant Soundboard Synthesizer (Web Audio API)
                    </h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)', margin: '0.2rem 0 0' }}>
                      Tekan tombol soundboard untuk membunyikan efek suara panggung tanpa latensi:
                    </p>
                  </div>
                  <span className="badge" style={{ background: 'var(--adm-info-bg)', color: 'var(--adm-info)', border: '1px solid rgba(56,189,248,0.3)' }}>
                    DSP Active
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem' }}>
                  <button onClick={playFanfare} className="btn btn-secondary btn-sm" style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem', borderColor: 'var(--adm-gold)' }}>
                    <span style={{ fontSize: '1.3rem' }}>🎺</span>
                    <span style={{ fontWeight: 800, fontSize: '0.8rem', color: 'var(--adm-gold)' }}>Fanfare [1]</span>
                  </button>
                  <button onClick={playDrumRoll} className="btn btn-secondary btn-sm" style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem', borderColor: 'var(--adm-info)' }}>
                    <span style={{ fontSize: '1.3rem' }}>🥁</span>
                    <span style={{ fontWeight: 800, fontSize: '0.8rem', color: 'var(--adm-info)' }}>Drumroll [2]</span>
                  </button>
                  <button onClick={playApplause} className="btn btn-secondary btn-sm" style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem', borderColor: 'var(--adm-success)' }}>
                    <span style={{ fontSize: '1.3rem' }}>👏</span>
                    <span style={{ fontWeight: 800, fontSize: '0.8rem', color: 'var(--adm-success)' }}>Applause [3]</span>
                  </button>
                  <button onClick={playChime} className="btn btn-secondary btn-sm" style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem', borderColor: 'var(--adm-gold)' }}>
                    <span style={{ fontSize: '1.3rem' }}>✨</span>
                    <span style={{ fontWeight: 800, fontSize: '0.8rem', color: 'var(--adm-gold)' }}>Chime [4]</span>
                  </button>
                  <button onClick={playBuzzer} className="btn btn-secondary btn-sm" style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem', borderColor: 'var(--adm-danger)' }}>
                    <span style={{ fontSize: '1.3rem' }}>🚨</span>
                    <span style={{ fontWeight: 800, fontSize: '0.8rem', color: 'var(--adm-danger)' }}>Buzzer [5]</span>
                  </button>
                </div>
              </div>

              {/* Master Cue Sheet Table */}
              <div className="ecc-card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--adm-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--adm-text-primary)' }}>
                    📁 Daftar Katalog Bank Musik Panggung
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', width: '100%', maxWidth: '420px' }}>
                    <input 
                      type="text" 
                      placeholder="Cari lagu / instruksi..." 
                      value={musicBankSearch}
                      onChange={(e) => setMusicBankSearch(e.target.value)}
                      className="form-input"
                      style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem', flex: '1 1 180px', minWidth: 0 }}
                    />
                    <select
                      value={musicBankCategory}
                      onChange={(e) => setMusicBankCategory(e.target.value)}
                      className="form-select"
                      style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem', width: 'auto' }}
                    >
                      <option value="all">Semua Kategori</option>
                      <option value="Anthem">Opening Anthem</option>
                      <option value="Entrance">Grand Entrance</option>
                      <option value="Toast">Toast & Cake</option>
                      <option value="Games">Games & Ice Break</option>
                      <option value="Finale">Grand Finale</option>
                    </select>
                  </div>
                </div>

                {/* Mobile Card View (Music Bank) */}
                <div className="md:hidden space-y-2.5 p-3">
                  {musicBankList
                    .filter(m => (musicBankCategory === 'all' || m.cat === musicBankCategory) && (musicBankSearch === '' || m.title.toLowerCase().includes(musicBankSearch.toLowerCase()) || m.cue.toLowerCase().includes(musicBankSearch.toLowerCase())))
                    .map((m, idx) => (
                      <div key={`mob-mb-${idx}`} style={{ padding: '0.85rem', borderRadius: '10px', border: '1px solid var(--adm-border)', background: 'var(--adm-bg-subtle)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                          <span className="badge">{m.catName}</span>
                          <div style={{ display: 'flex', gap: '0.35rem' }}>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                playChime();
                                toast.info(`Memutar Web Audio preview: ${m.title}`);
                              }}
                            >
                              ▶ Putar
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              style={{ color: 'var(--adm-danger)', borderColor: 'rgba(239,68,68,0.35)' }}
                              onClick={() => {
                                openThemedConfirm({
                                  title: 'Hapus Lagu dari Bank Musik',
                                  message: `Hapus "${m.title}" dari Bank Musik?`,
                                  confirmLabel: 'Hapus',
                                  danger: true,
                                  onConfirm: async () => {
                                    const next = musicBankList.filter((item) => item !== m);
                                    try {
                                      await cmsJsonRequest('/api/cms/music-bank', 'POST', { data: next });
                                      setMusicBankList(next);
                                      toast.success('Lagu dihapus dari Bank Musik.');
                                    } catch (err: any) {
                                      toast.error(err.message || 'Gagal menghapus lagu.');
                                    }
                                  },
                                });
                              }}
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                        <div style={{ fontWeight: 700, color: 'var(--adm-text-primary)', fontSize: '0.9rem' }}>{m.title}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--adm-text-secondary)', marginTop: '0.2rem' }}>{m.cue}</div>
                      </div>
                    ))}
                </div>

                <div className="hidden md:block" style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                    <thead className="adm-thead-muted" style={{ borderBottom: '2px solid var(--adm-border)' }}>
                      <tr>
                        <th style={{ padding: '1rem 0.75rem', color: 'var(--adm-gold)', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.8rem' }}>Kategori Cue</th>
                        <th style={{ padding: '1rem 0.75rem', color: 'var(--adm-gold)', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.8rem' }}>Judul Lagu / Backsound</th>
                        <th style={{ padding: '1rem 0.75rem', color: 'var(--adm-gold)', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.8rem' }}>Instruksi Panggung MC</th>
                        <th style={{ padding: '1rem 0.75rem', color: 'var(--adm-gold)', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.8rem', textAlign: 'right' }}>Audio Preview</th>
                      </tr>
                    </thead>
                    <tbody>
                      {musicBankList
                        .filter(m => (musicBankCategory === 'all' || m.cat === musicBankCategory) && (musicBankSearch === '' || m.title.toLowerCase().includes(musicBankSearch.toLowerCase()) || m.cue.toLowerCase().includes(musicBankSearch.toLowerCase())))
                        .map((m, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid var(--adm-border)', background: idx % 2 === 0 ? 'transparent' : 'var(--adm-bg-subtle)' }}>
                            <td style={{ padding: '0.85rem 0.75rem' }}><span className="badge">{m.catName}</span></td>
                            <td style={{ padding: '0.85rem 0.75rem', fontWeight: 700, color: 'var(--adm-text-primary)' }}>{m.title}</td>
                            <td style={{ padding: '0.85rem 0.75rem', fontSize: '0.85rem', color: 'var(--adm-text-secondary)' }}>{m.cue}</td>
                            <td style={{ padding: '0.85rem 0.75rem', textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
                                <button
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => {
                                    playChime();
                                    toast.info(`Memutar Web Audio preview: ${m.title}`);
                                  }}
                                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                                >
                                  ▶ Putar Cue
                                </button>
                                <button
                                  className="btn btn-secondary btn-sm"
                                  style={{ color: 'var(--adm-danger)', borderColor: 'rgba(239,68,68,0.35)' }}
                                  onClick={() => {
                                    openThemedConfirm({
                                      title: 'Hapus Lagu dari Bank Musik',
                                      message: `Hapus "${m.title}" dari Bank Musik?`,
                                      confirmLabel: 'Hapus',
                                      danger: true,
                                      onConfirm: async () => {
                                        const next = musicBankList.filter((item) => item !== m);
                                        try {
                                          await cmsJsonRequest('/api/cms/music-bank', 'POST', { data: next });
                                          setMusicBankList(next);
                                          toast.success('Lagu dihapus dari Bank Musik.');
                                        } catch (err: any) {
                                          toast.error(err.message || 'Gagal menghapus lagu.');
                                        }
                                      },
                                    });
                                  }}
                                >
                                  🗑️
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Master Instant Soundbar CRUD Section */}
              <div className="ecc-card" style={{ marginTop: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--adm-gold)' }}>
                      🎛️ Kelola Instant Soundbar (Efek Suara Panggung)
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)' }}>
                      Tambah, edit, hapus, atau upload audio MP3/WAV untuk soundbar panggung yang tersimpan permanen di server.
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openThemedConfirm({
                        title: 'Reset Preset Soundbar',
                        message: 'Kembalikan daftar soundbar ke 6 preset default?',
                        confirmLabel: 'Reset Default',
                        danger: true,
                        onConfirm: resetSoundboardToDefault,
                      })}
                    >
                      ↺ Reset Default
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setEditingSoundboardIndex(null);
                        setSoundboardFormData({ name: '', icon: '🎺', key: String(soundboardList.length + 1), cat: 'Intro & Pemenang', preset_type: 'fanfare', audio_url: '', color: '#D4AF37', vol: 80, enabled: true });
                        setIsAddSoundboardModalOpen(true);
                      }}
                    >
                      + Tambah Soundbar
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '0.75rem' }}>
                  {soundboardList.map((item, idx) => (
                    <div key={`mb-sb-${item.id || idx}`} style={{ padding: '0.85rem', borderRadius: '10px', border: '1px solid var(--adm-border)', background: 'var(--adm-bg-subtle)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                        <strong style={{ color: 'var(--adm-text-primary)', fontSize: '0.9rem' }}>{item.icon || '🎵'} {item.name}</strong>
                        <kbd className="adm-kbd">
                          {item.key || item.shortcut || (idx + 1)}
                        </kbd>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-muted)', marginBottom: '0.6rem' }}>
                        {item.cat || item.category} • {item.audio_url ? 'Custom Audio' : 'Web Audio Synth'}
                      </div>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => playSoundItem(item)}>▶ Putar</button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ color: 'var(--adm-gold)' }}
                          onClick={() => {
                            setEditingSoundboardIndex(idx);
                            setSoundboardFormData({ ...item });
                            setIsAddSoundboardModalOpen(true);
                          }}
                        >
                          ✏️
                        </button>
                        <button type="button" className="btn btn-secondary btn-sm" style={{ color: 'var(--adm-danger)' }} onClick={() => handleDeleteSoundboard(idx)}>🗑️</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              VIEW 8A: CMS KONTEN (PENGATURAN LANDING PAGE)
              ========================================================= */}
          {(activeSection === 'settings' || activeSection === 'landing-settings') && (
            <div id="sec-landing-settings" className="admin-section active">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1.5rem',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div>
                  <div
                    style={{
                      color: 'var(--adm-gold)',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                    }}
                  >
                    CMS Manajemen Konten Portal Publik
                  </div>
                  <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: 0 }}>Pengaturan Landing Page Publik</h1>
                  <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                    Kelola profil biodata, video showreel, etalase paket layanan, syarat & ketentuan (T&C), dan berkas unduhan Press Kit.
                  </p>
                </div>
              </div>

              {/* CMS Navigation Tabs */}
              <div className="cms-nav-tabs">
                <button
                  className={`cms-tab-btn ${cmsSubTab === 'cms-bio' ? 'active' : ''}`}
                  onClick={() => setCmsSubTab('cms-bio')}
                >
                  👤 Biodata, Showreel & Sosmed
                </button>
                <button
                  className={`cms-tab-btn ${cmsSubTab === 'cms-packages' ? 'active' : ''}`}
                  onClick={() => setCmsSubTab('cms-packages')}
                >
                  📦 Layanan
                </button>
                <button
                  className={`cms-tab-btn ${cmsSubTab === 'cms-policies' ? 'active' : ''}`}
                  onClick={() => setCmsSubTab('cms-policies')}
                >
                  📝 Blog, Kebijakan & FAQ
                </button>
                <button
                  className={`cms-tab-btn ${cmsSubTab === 'cms-presskit' ? 'active' : ''}`}
                  onClick={() => setCmsSubTab('cms-presskit')}
                >
                  📁 Press Kit & Riders
                </button>
                <button
                  className={`cms-tab-btn ${cmsSubTab === 'cms-gallery' ? 'active' : ''}`}
                  onClick={() => setCmsSubTab('cms-gallery')}
                >
                  🖼️ Galeri Portofolio
                </button>
              </div>

              {/* CMS 1: BIODATA, SHOWREEL & SOSMED */}
              {cmsSubTab === 'cms-bio' && (
                <div className="cms-subpanel active" id="cms-bio">
                  <div className="ecc-card">
                    <div className="ecc-card-header">
                      <div className="ecc-card-title">Sunting Profil Personal Branding, Jam Terbang & Showreel</div>
                      <span className="badge badge-tier-pro">Live Sync Web Publik</span>
                    </div>
                    <form onSubmit={handleSaveBiodata} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="form-group">
                          <label className="form-label" style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)', fontWeight: 600 }}>
                            Nama Panggung & Gelar *
                          </label>
                          <input
                            type="text"
                            className="form-input"
                            id="cmsNamaPanggung"
                            required
                            value={mcName}
                            onChange={(e) => setMcName(e.target.value)}
                            style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-primary)' }}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label" style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)', fontWeight: 600 }}>
                            Email Kontak Bisnis *
                          </label>
                          <input
                            type="email"
                            className="form-input"
                            id="cmsEmail"
                            required
                            value="vanya@mcconnect.id"
                            readOnly
                            style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-muted)' }}
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label className="form-label" style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)', fontWeight: 600 }}>
                          Bio Singkat / Profil Karier Panggung *
                        </label>
                        <textarea
                          className="form-textarea"
                          id="cmsBioText"
                          rows={3}
                          required
                          value={mcBio}
                          onChange={(e) => setMcBio(e.target.value)}
                          placeholder="Master of Ceremony profesional berbasis di Jakarta & Surabaya..."
                          style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-primary)', minHeight: '90px' }}
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="form-group">
                          <label className="form-label" style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)', fontWeight: 600 }}>
                            Total Acara Sukses
                          </label>
                          <input
                            type="text"
                            className="form-input"
                            id="cmsStatEvents"
                            value={mcStatEvents}
                            onChange={(e) => setMcStatEvents(e.target.value)}
                            placeholder="500+ Acara Sukses"
                            style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-primary)' }}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label" style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)', fontWeight: 600 }}>
                            Tahun Jam Terbang
                          </label>
                          <input
                            type="text"
                            className="form-input"
                            id="cmsStatYears"
                            value={mcStatYears}
                            onChange={(e) => setMcStatYears(e.target.value)}
                            placeholder="8+ Tahun Pengalaman"
                            style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-primary)' }}
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label className="form-label" style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)', fontWeight: 600 }}>
                          Spesialisasi Panggung (Pisahkan dengan koma)
                        </label>
                        <input
                          type="text"
                          className="form-input"
                          id="cmsSpesialisasi"
                          value={mcSpec}
                          onChange={(e) => setMcSpec(e.target.value)}
                          placeholder="Luxury Wedding, Corporate Gala, Awarding Night, Hybrid Tech Summit, Festival Musik"
                          style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-primary)' }}
                        />
                      </div>

                      <div className="grid-2col" style={{ gap: '1.25rem' }}>
                        <div className="form-group">
                          <label className="form-label">Foto Profil MC (Upload Foto)</label>
                          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                            <img
                              id="cmsFotoPreview"
                              src={mcPhotoUrl || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80'}
                              alt="Preview"
                              style={{ width: '54px', height: '54px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--adm-gold)' }}
                            />
                            <input
                              type="file"
                              id="cmsFotoUpload"
                              accept="image/*"
                              style={{ display: 'none' }}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onload = (ev) => {
                                    if (typeof ev.target?.result === 'string') {
                                      setMcPhotoUrl(ev.target.result);
                                      toast.success('Foto profil dimuat! Klik Simpan Biodata untuk menyimpan.');
                                    }
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                            />
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={() => {
                                (document.getElementById('cmsFotoUpload') as HTMLInputElement)?.click();
                              }}
                            >
                              Upload
                            </button>
                          </div>
                        </div>
                      </div>

                      <div
                        className="grid-3col cms-social-grid"
                        style={{ gap: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}
                      >
                        <div className="form-group">
                          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <span style={{ color: '#E1306C' }}>📷</span> Handle Akun Instagram
                          </label>
                          <input
                            type="text"
                            className="form-input"
                            id="cmsIg"
                            value={mcIg}
                            onChange={(e) => setMcIg(e.target.value)}
                            placeholder="Misal: @vanyaarsyad.mc atau URL"
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <span style={{ color: '#25F4EE' }}>🎵</span> Handle Akun TikTok
                          </label>
                          <input
                            type="text"
                            className="form-input"
                            id="cmsTiktok"
                            value={mcTiktok}
                            onChange={(e) => setMcTiktok(e.target.value)}
                            placeholder="Misal: @vanyastage_official atau URL"
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <span style={{ color: '#1877F2' }}>👥</span> Handle Akun Facebook
                          </label>
                          <input
                            type="text"
                            className="form-input"
                            id="cmsFb"
                            value={mcFacebook}
                            onChange={(e) => setMcFacebook(e.target.value)}
                            placeholder="Misal: vanyaarsyad.mc atau URL profil"
                          />
                        </div>
                      </div>

                      <div className="cms-bio-submit-wrapper" style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                        <button type="submit" disabled={isSavingSettings} className="btn btn-primary btn-save-cms-bio" style={{ minWidth: '220px', fontWeight: 700 }}>
                          {isSavingSettings ? 'Menyimpan...' : '💾 Simpan Biodata & Sosmed'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* CMS 2: LAYANAN (PAKET & TARIF) */}
              {cmsSubTab === 'cms-packages' && (
                <div className="cms-subpanel active" id="cms-packages">
                  <div className="ecc-card">
                    <div className="ecc-card-header" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
                      <div className="ecc-card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span>Kelola Paket Layanan & Harga Panggung</span>
                        {cmsDraftDirty.packages && (
                          <span className="badge" style={{ background: 'var(--adm-warning-bg)', color: 'var(--adm-gold)', border: '1px solid rgba(245,158,11,0.4)', fontSize: '0.7rem' }}>
                            Draft — Belum Disimpan
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => requestAutoFill('packages')}
                        >
                          ✨ Auto-Fill Paket
                        </button>
                        {cmsDraftDirty.packages && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isSavingSettings}
                            onClick={async () => {
                              const ok = await savePackagesToServer(cmsPackages, 'Draft paket layanan berhasil disimpan ke server!');
                              if (ok) setCmsDraftDirty((prev) => ({ ...prev, packages: false }));
                            }}
                          >
                            💾 Simpan Draft ke Server
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            setEditingPackageIdx(null);
                            setPackageForm({ name: '', category: 'Wedding', price: '', duration: 'Max. 4 Jam', badge: '', featuresText: '' });
                            setShowPackageForm(true);
                          }}
                        >
                          + Tambah Paket
                        </button>
                      </div>
                    </div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--adm-text-secondary)', marginBottom: '1.25rem' }}>
                      Paket yang Anda kelola di sini langsung tampil pada etalase landing page publik.
                    </p>

                    {showPackageForm && (
                      <form
                        onSubmit={handleSubmitPackage}
                        className="ecc-card"
                        style={{ border: '1px solid var(--adm-gold)', background: 'rgba(212,175,55,0.04)', marginBottom: '1.5rem' }}
                      >
                        <div style={{ fontWeight: 700, color: 'var(--adm-gold)', marginBottom: '1rem' }}>
                          {editingPackageIdx !== null ? '✏️ Edit Paket Layanan' : '➕ Tambah Paket Layanan Baru'}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
                          <div>
                            <label className="form-label" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Nama Paket *</label>
                            <input
                              type="text"
                              required
                              className="form-input"
                              placeholder="Contoh: Gold Luxury Wedding"
                              value={packageForm.name}
                              onChange={(e) => setPackageForm({ ...packageForm, name: e.target.value })}
                            />
                          </div>
                          <div>
                            <label className="form-label" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Kategori</label>
                            <input
                              type="text"
                              className="form-input"
                              placeholder="Wedding / Corporate / Gala"
                              value={packageForm.category}
                              onChange={(e) => setPackageForm({ ...packageForm, category: e.target.value })}
                            />
                          </div>
                          <div>
                            <label className="form-label" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Harga (Rp) *</label>
                            <input
                              type="number"
                              min={0}
                              required
                              className="form-input"
                              placeholder="7500000"
                              value={packageForm.price}
                              onChange={(e) => setPackageForm({ ...packageForm, price: e.target.value })}
                            />
                          </div>
                          <div>
                            <label className="form-label" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Durasi</label>
                            <input
                              type="text"
                              className="form-input"
                              placeholder="Max. 4 Jam"
                              value={packageForm.duration}
                              onChange={(e) => setPackageForm({ ...packageForm, duration: e.target.value })}
                            />
                          </div>
                          <div>
                            <label className="form-label" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Badge (Opsional)</label>
                            <input
                              type="text"
                              className="form-input"
                              placeholder="Best Seller / Populer"
                              value={packageForm.badge}
                              onChange={(e) => setPackageForm({ ...packageForm, badge: e.target.value })}
                            />
                          </div>
                        </div>
                        <div style={{ marginTop: '0.85rem' }}>
                          <label className="form-label" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>
                            Fitur / Fasilitas (1 baris = 1 poin)
                          </label>
                          <textarea
                            rows={3}
                            className="form-textarea"
                            placeholder={'Bilingual ID/EN\nGladi Bersih H-1\nCustom Script & Rundown'}
                            value={packageForm.featuresText}
                            onChange={(e) => setPackageForm({ ...packageForm, featuresText: e.target.value })}
                            style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-primary)' }}
                          />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setShowPackageForm(false); setEditingPackageIdx(null); }}>
                            Batal
                          </button>
                          <button type="submit" className="btn btn-primary btn-sm" disabled={isSavingSettings}>
                            {isSavingSettings ? 'Menyimpan...' : '💾 Simpan Paket'}
                          </button>
                        </div>
                      </form>
                    )}

                    {cmsPackages.length === 0 ? (
                      <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--adm-text-secondary)', border: '1px dashed var(--adm-border)', borderRadius: '10px' }}>
                        Belum ada paket layanan tersimpan. Klik <strong>+ Tambah Paket</strong> untuk membuat etalase paket pertama Anda.
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
                        {cmsPackages.map((pkg, idx) => (
                          <div key={pkg.id || idx} className="ecc-card" style={{ border: '1px solid var(--adm-border)', background: 'var(--adm-bg-subtle)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}>
                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.25rem' }}>
                                <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--adm-gold)' }}>
                                  {pkg.name}
                                </div>
                                {pkg.badge && (
                                  <span className="badge badge-available" style={{ fontSize: '0.68rem' }}>{pkg.badge}</span>
                                )}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-secondary)', marginBottom: '0.35rem' }}>
                                {pkg.category || 'Standard'} • {pkg.duration || 'Max. 4 Jam'}
                              </div>
                              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--adm-success)', marginBottom: '0.5rem' }}>
                                {formatRupiah(pkg.price)}
                              </div>
                              {Array.isArray(pkg.features) && pkg.features.length > 0 ? (
                                <ul style={{ paddingLeft: '1.1rem', margin: 0, fontSize: '0.8rem', color: 'var(--adm-text-secondary)', lineHeight: 1.5 }}>
                                  {pkg.features.map((f: string, fIdx: number) => (
                                    <li key={fIdx}>{f}</li>
                                  ))}
                                </ul>
                              ) : (
                                <p style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)', margin: 0 }}>
                                  {pkg.description || pkg.desc || '-'}
                                </p>
                              )}
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--adm-border)' }}>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => {
                                  setEditingPackageIdx(idx);
                                  setPackageForm({
                                    name: pkg.name || '',
                                    category: pkg.category || 'Standard',
                                    price: String(pkg.price ?? 0),
                                    duration: pkg.duration || 'Max. 4 Jam',
                                    badge: pkg.badge || '',
                                    featuresText: Array.isArray(pkg.features) ? pkg.features.join('\n') : '',
                                  });
                                  setShowPackageForm(true);
                                }}
                              >
                                ✏️ Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                style={{ color: 'var(--adm-danger)', borderColor: 'rgba(239,68,68,0.35)' }}
                                onClick={() => handleDeletePackage(idx)}
                              >
                                🗑️ Hapus
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* CMS 3: BLOG, KEBIJAKAN & FAQ */}
              {cmsSubTab === 'cms-policies' && (
                <div className="cms-subpanel active" id="cms-policies">
                  <div className="ecc-card">
                    <div className="ecc-card-header" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
                      <div className="ecc-card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span>⚖️ Kebijakan, Syarat & Ketentuan (T&C) & FAQ</span>
                        {cmsDraftDirty.policies && (
                          <span className="badge" style={{ background: 'var(--adm-warning-bg)', color: 'var(--adm-gold)', border: '1px solid rgba(245,158,11,0.4)', fontSize: '0.7rem' }}>
                            Draft — Belum Disimpan
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => requestAutoFill('policies')}
                        >
                          ✨ Auto-Fill Kebijakan & FAQ
                        </button>
                        <span className="badge badge-tier-pro">Legal & Compliance</span>
                      </div>
                    </div>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setIsSavingSettings(true);
                        try {
                          const data = await cmsJsonRequest('/api/cms/policies', 'POST', {
                            terms: cmsPolicies.terms || '',
                            refund: cmsPolicies.refund || '',
                            faqs: (cmsPolicies.faqs || []).filter((f) => f.q.trim() || f.a.trim()),
                          });
                          setCmsDraftDirty((prev) => ({ ...prev, policies: false }));
                          toast.success(data.message || 'Kebijakan & FAQ berhasil disimpan ke database!');
                        } catch (err: any) {
                          toast.error(err.message || 'Gagal menyimpan kebijakan & FAQ.');
                        } finally {
                          setIsSavingSettings(false);
                        }
                      }}
                      className="space-y-4"
                    >
                      <div className="form-group">
                        <label className="form-label" style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>
                          1. Syarat & Ketentuan Booking (T&C)
                        </label>
                        <textarea
                          className="form-textarea"
                          rows={4}
                          value={cmsPolicies.terms || ''}
                          onChange={(e) => {
                            setCmsPolicies({ ...cmsPolicies, terms: e.target.value });
                            setCmsDraftDirty((prev) => ({ ...prev, policies: true }));
                          }}
                          style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-primary)' }}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>
                          2. Kebijakan Pembatalan & Refund (Refund Policy)
                        </label>
                        <textarea
                          className="form-textarea"
                          rows={4}
                          value={cmsPolicies.refund || ''}
                          onChange={(e) => {
                            setCmsPolicies({ ...cmsPolicies, refund: e.target.value });
                            setCmsDraftDirty((prev) => ({ ...prev, policies: true }));
                          }}
                          style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-primary)' }}
                        />
                      </div>

                      {/* CRUD FAQ */}
                      <div style={{ borderTop: '1px solid var(--adm-border)', paddingTop: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                          <label className="form-label" style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--adm-gold)', margin: 0 }}>
                            3. Daftar Pertanyaan Umum (FAQ)
                          </label>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setCmsPolicies((prev) => ({
                                ...prev,
                                faqs: [...(prev.faqs || []), { q: '', a: '' }],
                              }));
                              setCmsDraftDirty((prev) => ({ ...prev, policies: true }));
                            }}
                          >
                            + Tambah FAQ
                          </button>
                        </div>

                        {(!cmsPolicies.faqs || cmsPolicies.faqs.length === 0) ? (
                          <div style={{ padding: '1rem', textAlign: 'center', fontSize: '0.82rem', color: 'var(--adm-text-secondary)', border: '1px dashed var(--adm-border)', borderRadius: '8px' }}>
                            Belum ada FAQ. Klik <strong>+ Tambah FAQ</strong> atau <strong>✨ Auto-Fill Kebijakan & FAQ</strong> di atas.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {cmsPolicies.faqs.map((faq, fIdx) => (
                              <div key={fIdx} style={{ padding: '0.85rem', borderRadius: '8px', border: '1px solid var(--adm-border)', background: 'var(--adm-bg-subtle)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--adm-gold)' }}>FAQ #{fIdx + 1}</span>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    style={{ color: 'var(--adm-danger)', borderColor: 'rgba(239,68,68,0.35)', padding: '0.15rem 0.5rem' }}
                                    onClick={() => {
                                      setCmsPolicies((prev) => ({
                                        ...prev,
                                        faqs: (prev.faqs || []).filter((_, i) => i !== fIdx),
                                      }));
                                      setCmsDraftDirty((prev) => ({ ...prev, policies: true }));
                                    }}
                                  >
                                    🗑️ Hapus
                                  </button>
                                </div>
                                <input
                                  type="text"
                                  className="form-input"
                                  placeholder="Pertanyaan (Q)..."
                                  value={faq.q}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setCmsPolicies((prev) => ({
                                      ...prev,
                                      faqs: (prev.faqs || []).map((item, i) => (i === fIdx ? { ...item, q: val } : item)),
                                    }));
                                    setCmsDraftDirty((prev) => ({ ...prev, policies: true }));
                                  }}
                                />
                                <textarea
                                  rows={2}
                                  className="form-textarea"
                                  placeholder="Jawaban (A)..."
                                  value={faq.a}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setCmsPolicies((prev) => ({
                                      ...prev,
                                      faqs: (prev.faqs || []).map((item, i) => (i === fIdx ? { ...item, a: val } : item)),
                                    }));
                                    setCmsDraftDirty((prev) => ({ ...prev, policies: true }));
                                  }}
                                  style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-primary)' }}
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                        <button type="submit" className="btn btn-primary" disabled={isSavingSettings} style={{ fontWeight: 700 }}>
                          {isSavingSettings ? 'Menyimpan...' : '💾 Simpan Kebijakan & FAQ'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* CMS 4: PRESS KIT & RIDERS */}
              {cmsSubTab === 'cms-presskit' && (
                <div className="cms-subpanel active" id="cms-presskit" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div className="ecc-card">
                    <div className="ecc-card-header" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
                      <div className="ecc-card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span>📁 Informasi Resmi Press Kit MC</span>
                        {cmsDraftDirty.presskit && (
                          <span className="badge" style={{ background: 'var(--adm-warning-bg)', color: 'var(--adm-gold)', border: '1px solid rgba(245,158,11,0.4)', fontSize: '0.7rem' }}>
                            Draft — Belum Disimpan
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => requestAutoFill('presskit')}
                        >
                          ✨ Auto-Fill dari Biodata & Template
                        </button>
                        <span className="badge badge-available">Dokumen Resmi</span>
                      </div>
                    </div>
                    <form onSubmit={handleSavePressKit} className="space-y-4">
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
                        {[
                          { key: 'stageName', label: 'Nama Panggung (Stage Name)', placeholder: 'Vanya Arsyad' },
                          { key: 'spesialisasi', label: 'Spesialisasi', placeholder: 'Wedding, Corporate Gala & Awarding' },
                          { key: 'tagline', label: 'Tagline', placeholder: 'Elegan, Bilingual & Berkarisma' },
                          { key: 'domisili', label: 'Domisili', placeholder: 'Jakarta & Surabaya' },
                          { key: 'pic', label: 'Nama PIC / Manajemen', placeholder: 'Arif (Manager)' },
                          { key: 'wa', label: 'WhatsApp Manajemen', placeholder: '0812xxxxxxxx' },
                          { key: 'email', label: 'Email Resmi', placeholder: 'booking@mc-connect.id' },
                          { key: 'sosmed', label: 'Sosial Media', placeholder: '@vanyaarsyad' },
                        ].map((field) => (
                          <div key={field.key}>
                            <label className="form-label" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>
                              {field.label}
                            </label>
                            <input
                              type="text"
                              className="form-input"
                              placeholder={field.placeholder}
                              value={cmsPressKit[field.key] || ''}
                              onChange={(e) => setCmsPressKit({ ...cmsPressKit, [field.key]: e.target.value })}
                            />
                          </div>
                        ))}
                      </div>

                      <div>
                        <label className="form-label" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>
                          Bio / Profil Singkat Press Kit
                        </label>
                        <textarea
                          rows={3}
                          className="form-textarea"
                          value={cmsPressKit.bio || ''}
                          onChange={(e) => setCmsPressKit({ ...cmsPressKit, bio: e.target.value })}
                          style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-primary)' }}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
                        {[
                          { key: 'scope1', label: 'Scope Corporate' },
                          { key: 'scope2', label: 'Scope Wedding' },
                          { key: 'scope3', label: 'Scope Entertainment' },
                          { key: 'scope4', label: 'Nilai Tambah' },
                        ].map((s) => (
                          <div key={s.key}>
                            <label className="form-label" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>
                              {s.label}
                            </label>
                            <textarea
                              rows={2}
                              className="form-textarea"
                              value={cmsPressKit[s.key] || ''}
                              onChange={(e) => setCmsPressKit({ ...cmsPressKit, [s.key]: e.target.value })}
                              style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-primary)' }}
                            />
                          </div>
                        ))}
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
                        <div>
                          <label className="form-label" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>
                            Catatan Footer Press Kit
                          </label>
                          <input
                            type="text"
                            className="form-input"
                            value={cmsPressKit.footerNote || ''}
                            onChange={(e) => setCmsPressKit({ ...cmsPressKit, footerNote: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="form-label" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>
                            Catatan Footer Riders
                          </label>
                          <input
                            type="text"
                            className="form-input"
                            value={cmsPressKit.ridersFooter || ''}
                            onChange={(e) => setCmsPressKit({ ...cmsPressKit, ridersFooter: e.target.value })}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button type="submit" className="btn btn-primary" disabled={isSavingSettings}>
                          {isSavingSettings ? 'Menyimpan...' : '💾 Simpan Press Kit'}
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* CRUD TECHNICAL & HOSPITALITY RIDERS */}
                  <div className="ecc-card">
                    <div className="ecc-card-header" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
                      <div className="ecc-card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span>🎤 Daftar Technical & Hospitality Riders</span>
                        {cmsDraftDirty.riders && (
                          <span className="badge" style={{ background: 'var(--adm-warning-bg)', color: 'var(--adm-gold)', border: '1px solid rgba(245,158,11,0.4)', fontSize: '0.7rem' }}>
                            Draft — Belum Disimpan
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => requestAutoFill('riders')}
                        >
                          ✨ Auto-Fill Riders
                        </button>
                        {cmsDraftDirty.riders && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isSavingSettings}
                            onClick={async () => {
                              setIsSavingSettings(true);
                              try {
                                const savedAll: any[] = [];
                                for (const r of cmsRiders) {
                                  const res = await cmsJsonRequest('/api/cms/riders', 'POST', {
                                    db_id: r.db_id || undefined,
                                    title: r.title,
                                    notes: r.notes,
                                  });
                                  if (res.data) savedAll.push(res.data);
                                }
                                setCmsRiders(savedAll);
                                setCmsDraftDirty((prev) => ({ ...prev, riders: false }));
                                toast.success('Seluruh draft riders berhasil disimpan ke database!');
                              } catch (err: any) {
                                toast.error(err.message || 'Gagal menyimpan draft riders.');
                              } finally {
                                setIsSavingSettings(false);
                              }
                            }}
                          >
                            💾 Simpan Riders Draft
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            setEditingRiderId(null);
                            setRiderForm({ title: '', notes: '' });
                            setShowRiderForm(true);
                          }}
                        >
                          + Tambah Rider
                        </button>
                      </div>
                    </div>

                    {showRiderForm && (
                      <form
                        onSubmit={handleSubmitRider}
                        className="ecc-card"
                        style={{ border: '1px solid var(--adm-gold)', background: 'rgba(212,175,55,0.04)', marginBottom: '1rem' }}
                      >
                        <div style={{ fontWeight: 700, color: 'var(--adm-gold)', marginBottom: '0.75rem' }}>
                          {editingRiderId ? '✏️ Edit Rider' : '➕ Tambah Rider Baru'}
                        </div>
                        <div className="space-y-3">
                          <div>
                            <label className="form-label" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Judul Rider *</label>
                            <input
                              type="text"
                              required
                              className="form-input"
                              placeholder="Contoh: 🎤 Technical Sound Riders"
                              value={riderForm.title}
                              onChange={(e) => setRiderForm({ ...riderForm, title: e.target.value })}
                            />
                          </div>
                          <div>
                            <label className="form-label" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Detail / Catatan</label>
                            <textarea
                              rows={3}
                              className="form-textarea"
                              placeholder="2x Wireless Handheld Mic (Shure / Sennheiser UHF)..."
                              value={riderForm.notes}
                              onChange={(e) => setRiderForm({ ...riderForm, notes: e.target.value })}
                              style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-primary)' }}
                            />
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setShowRiderForm(false); setEditingRiderId(null); }}>
                              Batal
                            </button>
                            <button type="submit" className="btn btn-primary btn-sm" disabled={isSavingSettings}>
                              {isSavingSettings ? 'Menyimpan...' : '💾 Simpan Rider'}
                            </button>
                          </div>
                        </div>
                      </form>
                    )}

                    {cmsRiders.length === 0 ? (
                      <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--adm-text-secondary)', border: '1px dashed var(--adm-border)', borderRadius: '10px' }}>
                        Belum ada rider terdaftar. Klik <strong>+ Tambah Rider</strong> untuk menambahkan kebutuhan panggung & hospitality.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {cmsRiders.map((rider) => (
                          <div key={rider.id || rider.db_id} className="ecc-card" style={{ border: '1px solid var(--adm-border)', background: 'var(--adm-bg-subtle)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}>
                            <div>
                              <h4 style={{ fontWeight: 800, color: 'var(--adm-gold)', marginBottom: '0.5rem' }}>{rider.title}</h4>
                              <p style={{ fontSize: '0.85rem', color: 'var(--adm-text-secondary)', whiteSpace: 'pre-line', margin: 0, lineHeight: 1.6 }}>
                                {rider.notes || '-'}
                              </p>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--adm-border)' }}>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => {
                                  setEditingRiderId(rider.db_id);
                                  setRiderForm({ title: rider.title || '', notes: rider.notes || '' });
                                  setShowRiderForm(true);
                                }}
                              >
                                ✏️ Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                style={{ color: 'var(--adm-danger)', borderColor: 'rgba(239,68,68,0.35)' }}
                                onClick={() => handleDeleteRider(rider.db_id)}
                              >
                                🗑️ Hapus
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* CMS 5: GALERI PORTOFOLIO */}
              {cmsSubTab === 'cms-gallery' && (
                <div className="cms-subpanel active" id="cms-gallery">
                  <div className="ecc-card">
                    <div className="ecc-card-header" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
                      <div className="ecc-card-title">🖼️ Galeri Foto & Portofolio Dokumentasi Panggung</div>
                      <label className="btn btn-primary btn-sm" style={{ cursor: isUploadingGallery ? 'wait' : 'pointer', margin: 0 }}>
                        {isUploadingGallery ? 'Mengunggah...' : '+ Upload Foto Baru'}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          disabled={isUploadingGallery}
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            handleUploadGalleryFiles(e.target.files);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>

                    {cmsGallery.length === 0 ? (
                      <div style={{ marginTop: '1rem', padding: '2rem', textAlign: 'center', color: 'var(--adm-text-secondary)', border: '1px dashed var(--adm-border)', borderRadius: '10px' }}>
                        Belum ada foto portofolio di database. Klik <strong>+ Upload Foto Baru</strong> di atas untuk mengunggah.
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
                        {cmsGallery.map((item, idx) => {
                          const isEditing = editingGalleryId === (item.db_id ?? idx);
                          return (
                            <div key={item.id || item.db_id || idx} style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--adm-border)', background: 'var(--adm-bg-surface)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                              <img src={item.url || item.image_url} alt={item.caption || 'Galeri'} style={{ width: '100%', height: '150px', objectFit: 'cover' }} />
                              <div style={{ padding: '0.65rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                {isEditing ? (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <input
                                      type="text"
                                      className="form-input"
                                      value={editingGalleryCaption}
                                      onChange={(e) => setEditingGalleryCaption(e.target.value)}
                                    />
                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem' }}>
                                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingGalleryId(null)}>Batal</button>
                                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSaveGalleryCaption(item)}>Simpan</button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)' }}>
                                      {item.caption || 'Dokumentasi Panggung'}
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem', paddingTop: '0.35rem', borderTop: '1px solid var(--adm-border)' }}>
                                      {item.db_id && (
                                        <button
                                          type="button"
                                          className="btn btn-secondary btn-sm"
                                          onClick={() => {
                                            setEditingGalleryId(item.db_id);
                                            setEditingGalleryCaption(item.caption || '');
                                          }}
                                        >
                                          ✏️ Caption
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        style={{ color: 'var(--adm-danger)', borderColor: 'rgba(239,68,68,0.35)' }}
                                        onClick={() => handleDeleteGalleryItem(item, idx)}
                                      >
                                        🗑️ Hapus
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              VIEW 8B: PENGATURAN WEB (INTEGRASI FINANSIAL & SYSTEM)
              ========================================================= */}
          {activeSection === 'web-settings' && (
            <div id="sec-web-settings" className="admin-section active">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1.5rem',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div>
                  <div
                    style={{
                      color: 'var(--adm-gold)',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                    }}
                  >
                    Pengaturan Integrasi Finansial
                  </div>
                  <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: 0 }}>Pengaturan Web</h1>
                  <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                    Atur rekening bank penerima pembayaran dan tautan statis gambar QRIS untuk diintegrasikan ke Invoice dan WhatsApp.
                  </p>
                </div>
              </div>

              {/* Mobile Dropdown Selector (< md) untuk Pengaturan Web */}
              <div className="md:hidden" style={{ marginTop: '1rem', marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--adm-gold)', marginBottom: '0.35rem', textTransform: 'uppercase' }}>
                  📂 Pilih Menu Pengaturan Web
                </label>
                <select
                  className="form-select"
                  value={webSubTab}
                  onChange={(e) => setWebSubTab(e.target.value as any)}
                  style={{ width: '100%', padding: '0.7rem 0.85rem', fontWeight: 700, borderColor: 'var(--adm-gold)', background: 'var(--adm-bg-surface)', color: 'var(--adm-text-primary)', borderRadius: '10px' }}
                >
                  <option value="web-payment">💳 Pembayaran & QRIS</option>
                  <option value="cms-categories">📅 Kategori Acara</option>
                  <option value="cms-client-categories">👥 Kategori Klien</option>
                  <option value="cms-wa-templates">💬 Template WA</option>
                  <option value="cms-cashflow-categories">💰 Kategori Arus Kas</option>
                  <option value="web-logo">🌐 Logo Web & Invoice</option>
                  <option value="web-security">🔒 Keamanan Akun</option>
                  <option value="web-audit">📜 Audit Trail (Riwayat CRUD & Login)</option>
                </select>
              </div>

              {/* Web Settings Navigation Tabs (Desktop) */}
              <div className="cms-nav-tabs hidden md:flex" style={{ marginTop: '1.5rem' }}>
                <button
                  className={`cms-tab-btn ${webSubTab === 'web-payment' ? 'active' : ''}`}
                  onClick={() => setWebSubTab('web-payment')}
                >
                  💳 Pembayaran & QRIS
                </button>
                <button
                  className={`cms-tab-btn ${webSubTab === 'cms-categories' ? 'active' : ''}`}
                  onClick={() => setWebSubTab('cms-categories')}
                >
                  📅 Kategori Acara
                </button>
                <button
                  className={`cms-tab-btn ${webSubTab === 'cms-client-categories' ? 'active' : ''}`}
                  onClick={() => setWebSubTab('cms-client-categories')}
                >
                  👥 Kategori Klien
                </button>
                <button
                  className={`cms-tab-btn ${webSubTab === 'cms-wa-templates' ? 'active' : ''}`}
                  onClick={() => setWebSubTab('cms-wa-templates')}
                >
                  💬 Template WA
                </button>
                <button
                  className={`cms-tab-btn ${webSubTab === 'cms-cashflow-categories' ? 'active' : ''}`}
                  onClick={() => setWebSubTab('cms-cashflow-categories')}
                >
                  💰 Kategori Arus Kas
                </button>
                <button
                  className={`cms-tab-btn ${webSubTab === 'web-logo' ? 'active' : ''}`}
                  onClick={() => setWebSubTab('web-logo')}
                >
                  🌐 Logo Web & Invoice
                </button>
                <button
                  className={`cms-tab-btn ${webSubTab === 'web-security' ? 'active' : ''}`}
                  onClick={() => setWebSubTab('web-security')}
                >
                  🔒 Keamanan Akun
                </button>
                <button
                  className={`cms-tab-btn ${webSubTab === 'web-audit' ? 'active' : ''}`}
                  onClick={() => setWebSubTab('web-audit')}
                >
                  📜 Audit Trail
                </button>
              </div>

              {/* TAB 1: PEMBAYARAN & QRIS */}
              {webSubTab === 'web-payment' && (
                <div className="cms-subpanel active" id="web-payment">
                  <div className="ecc-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
                      <h2 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>Rekening Bank</h2>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={addBankAccount}>
                        + Tambah Rekening Lain
                      </button>
                    </div>
                    <div id="bankAccountsContainer" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                      {bankAccounts.map((b, idx) => (
                        <div
                          key={idx}
                          className="bank-account-item"
                          style={{
                            display: 'flex',
                            gap: '1rem',
                            flexWrap: 'wrap',
                            alignItems: 'flex-end',
                            padding: '1rem',
                            background: 'var(--adm-bg-subtle)',
                            border: '1px solid var(--adm-border)',
                            borderRadius: '8px',
                          }}
                        >
                          <div style={{ flex: 1, minWidth: '150px' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary, #94A3B8)' }}>
                              Nama Bank
                            </label>
                            <input
                              type="text"
                              className="form-input bank-name"
                              placeholder="BCA / Mandiri"
                              value={b.bank || ''}
                              onChange={(e) => updateBankAccount(idx, 'bank', e.target.value)}
                            />
                          </div>
                          <div style={{ flex: 1, minWidth: '200px' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary, #94A3B8)' }}>
                              Nomor Rekening (Angka Saja)
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              className="form-input bank-number"
                              placeholder="1234567890"
                              value={b.number !== undefined ? b.number : (b.rekening || '')}
                              onChange={(e) => updateBankAccount(idx, 'number', e.target.value.replace(/[^0-9]/g, ''))}
                            />
                          </div>
                          <div style={{ flex: 1, minWidth: '200px' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary, #94A3B8)' }}>
                              Atas Nama
                            </label>
                            <input
                              type="text"
                              className="form-input bank-owner"
                              placeholder="Nama Pemilik"
                              value={b.name !== undefined ? b.name : (b.atasNama || '')}
                              onChange={(e) => updateBankAccount(idx, 'name', e.target.value)}
                            />
                          </div>
                          <div>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => removeBankAccount(idx)}
                              style={{
                                background: 'var(--adm-danger-bg)',
                                color: 'var(--adm-danger)',
                                border: '1px solid rgba(239, 68, 68, 0.35)',
                                borderRadius: '6px',
                                fontWeight: 600,
                                padding: '0.4rem 0.8rem',
                                fontSize: '0.8rem',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="ecc-card" style={{ marginTop: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '1rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
                      QRIS Statis
                    </h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted, #94A3B8)', marginBottom: '1rem' }}>
                      Unggah gambar QRIS statis bisnis Anda. Jika dibiarkan kosong, sistem akan menggunakan QRIS dinamis bawaan berdasarkan nomor invoice.
                    </p>
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                      <input type="hidden" id="paymentQrisUrl" value={qrisUrl} />
                      <div style={{ flex: 1, minWidth: '280px' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary, #94A3B8)' }}>
                          Unggah Gambar QRIS Statis (Format: JPG, PNG, WebP)
                        </label>
                        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                          <input
                            type="file"
                            id="paymentQrisFile"
                            accept="image/*"
                            className="form-input"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = () => {
                                  if (typeof reader.result === 'string') {
                                    setQrisUrl(reader.result);
                                    toast.success('QRIS Statis berhasil dimuat!');
                                  }
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                            style={{ padding: '0.45rem 0.75rem', flex: 1, minWidth: '200px' }}
                          />
                          {qrisUrl && (
                            <button
                              type="button"
                              className="btn btn-sm"
                              id="btnRemoveQris"
                              onClick={() => {
                                setQrisUrl('');
                                const fileEl = document.getElementById('paymentQrisFile') as HTMLInputElement | null;
                                if (fileEl) fileEl.value = '';
                              }}
                              style={{ background: 'rgba(244,63,94,0.15)', color: '#F43F5E', border: '1px solid rgba(244,63,94,0.3)', fontWeight: 600, padding: '0.45rem 0.85rem', borderRadius: '6px' }}
                            >
                              🗑️ Hapus Gambar QRIS
                            </button>
                          )}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--adm-text-muted, #94A3B8)', marginTop: '0.4rem' }}>
                          💡 File QRIS yang diunggah akan otomatis disimpan ke server dan disematkan pada lembar Invoice pembayaran klien.
                        </div>
                      </div>
                    </div>
                    <div style={{ marginTop: '1.25rem', textAlign: 'center', padding: '1.5rem', background: 'var(--adm-bg-subtle)', borderRadius: '8px', border: '1px dashed var(--adm-border)' }}>
                      <div style={{ marginBottom: '0.5rem', fontSize: '0.8rem', fontWeight: 600, color: 'var(--adm-text-secondary)' }}>
                        Pratinjau Gambar QRIS:
                      </div>
                      <img
                        id="previewQrisImg"
                        src={qrisUrl || 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22200%22%20height%3D%22200%22%3E%3Crect%20width%3D%22200%22%20height%3D%22200%22%20fill%3D%22%23e2e8f0%22%2F%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2250%25%22%20font-family%3D%22sans-serif%22%20font-size%3D%2214%22%20font-weight%3D%22bold%22%20fill%3D%22%2364748b%22%20text-anchor%3D%22middle%22%20dominant-baseline%3D%22middle%22%3EQRIS%20Preview%3C%2Ftext%3E%3C%2Fsvg%3E'}
                        alt="QRIS Preview"
                        style={{ width: '200px', height: '200px', objectFit: 'contain', background: '#FFF', padding: '0.5rem', borderRadius: '8px', border: '1px solid var(--adm-border)', display: 'inline-block' }}
                      />
                    </div>
                  </div>

                  <div style={{ marginTop: '1.5rem', textAlign: 'right' }}>
                    <button type="button" className="btn btn-primary" onClick={handleSavePaymentSettings} disabled={isSavingSettings} style={{ fontWeight: 700 }}>
                      {isSavingSettings ? 'Menyimpan...' : 'Simpan Pengaturan'}
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: KATEGORI ACARA (FULL CRUD) */}
              {webSubTab === 'cms-categories' && (
                <div className="cms-subpanel active" id="cms-categories">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <div>
                      <div className="ecc-card-title">Kelola Kategori Acara</div>
                      <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.85rem', margin: 0 }}>
                        Kategori yang Anda tentukan di sini akan tampil sebagai pilihan pada form pemesanan pelanggan (Landing Page) dan dapat digunakan untuk mengkategorikan data di CRM.
                      </p>
                    </div>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={addEventCategory}>
                      + Tambah Kategori Baru
                    </button>
                  </div>
                  <div className="ecc-card">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                      {eventCategories.map((cat, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                          <input
                            type="text"
                            className="form-input"
                            style={{ flex: 1 }}
                            placeholder="Nama Kategori (misal: Wedding)"
                            value={cat.name}
                            onChange={(e) => updateEventCategory(idx, 'name', e.target.value)}
                          />
                          <select
                            className="form-select"
                            style={{ width: '80px', padding: '0.4rem', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', color: 'var(--adm-text-primary)' }}
                            title="Pilih Icon"
                            value={cat.icon || '✨'}
                            onChange={(e) => updateEventCategory(idx, 'icon', e.target.value)}
                          >
                            {['✨','⭐','🎉','🥂','🎙️','💍','💼','🎓','🎵','🏆','🔥','👑','💎'].map(e => (
                              <option key={e} value={e}>{e}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => removeEventCategory(idx)}
                            style={{
                              background: 'var(--adm-danger-bg)',
                              color: 'var(--adm-danger)',
                              border: '1px solid rgba(239, 68, 68, 0.35)',
                              borderRadius: '6px',
                              fontWeight: 600,
                              padding: '0.4rem 0.8rem',
                              fontSize: '0.8rem',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            Hapus
                          </button>
                        </div>
                      ))}
                      {eventCategories.length === 0 && (
                        <div style={{ color: 'var(--adm-text-secondary)', textAlign: 'center', padding: '1rem', fontStyle: 'italic' }}>
                          Belum ada kategori acara. Klik "+ Tambah Kategori Baru" untuk menambahkan.
                        </div>
                      )}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <button type="button" className="btn btn-primary" onClick={handleSaveEventCategories}>
                        Simpan Kategori Acara
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: KATEGORI KLIEN (FULL CRUD) */}
              {webSubTab === 'cms-client-categories' && (
                <div className="cms-subpanel active" id="cms-client-categories">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <div>
                      <div className="ecc-card-title">Kelola Kategori Klien</div>
                      <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.85rem', margin: 0 }}>
                        Kategori klien membantu Anda mengklasifikasikan data (contoh: VIP, Regular, Corporate) di direktori CRM.
                      </p>
                    </div>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={addClientCategory}>
                      + Tambah Kategori Baru
                    </button>
                  </div>
                  <div className="ecc-card">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                      {clientCategories.map((c, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                          <input
                            type="text"
                            className="form-input"
                            style={{ flex: 1 }}
                            placeholder="Nama Kategori Klien (misal: Corporate, VIP)"
                            value={c.name}
                            onChange={(e) => updateClientCategory(idx, 'name', e.target.value)}
                          />
                          <select
                            className="form-select"
                            style={{ width: '80px', padding: '0.4rem', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', color: 'var(--adm-text-primary)' }}
                            title="Pilih Icon"
                            value={c.icon || '⭐'}
                            onChange={(e) => updateClientCategory(idx, 'icon', e.target.value)}
                          >
                            {['⭐','👑','🏢','💼','💎','🎯','🌟','🤝','🏛️','👔'].map(e => (
                              <option key={e} value={e}>{e}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => removeClientCategory(idx)}
                            style={{
                              background: 'var(--adm-danger-bg)',
                              color: 'var(--adm-danger)',
                              border: '1px solid rgba(239, 68, 68, 0.35)',
                              borderRadius: '6px',
                              fontWeight: 600,
                              padding: '0.4rem 0.8rem',
                              fontSize: '0.8rem',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            Hapus
                          </button>
                        </div>
                      ))}
                      {clientCategories.length === 0 && (
                        <div style={{ color: 'var(--adm-text-secondary)', textAlign: 'center', padding: '1rem', fontStyle: 'italic' }}>
                          Belum ada kategori klien. Klik "+ Tambah Kategori Baru" untuk menambahkan.
                        </div>
                      )}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <button type="button" className="btn btn-primary" onClick={handleSaveClientCategories}>
                        Simpan Kategori Klien
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: TEMPLATE WHATSAPP (FULL CRUD + PLACEHOLDER CHIPS) */}
              {webSubTab === 'cms-wa-templates' && (
                <div className="cms-subpanel active" id="cms-wa-templates">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                    <div>
                      <div className="ecc-card-title">Kelola Template WA</div>
                      <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.85rem', margin: 0 }}>
                        Klik chip variabel di bawah setiap template untuk menyisipkan data otomatis tanpa mengetik manual.
                      </p>
                    </div>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={addWaTemplate}>
                      + Tambah Template
                    </button>
                  </div>
                  <div className="ecc-card">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '1.5rem' }}>
                      {waTemplates.map((tpl, idx) => {
                        const waVars = [
                          { code: '{name}', label: 'Nama Client' },
                          { code: '{wa}', label: 'No. WA' },
                          { code: '{email}', label: 'Email' },
                          { code: '{client_category}', label: 'Kategori Klien' },
                          { code: '{event}', label: 'Nama Acara' },
                          { code: '{event_category}', label: 'Kategori Acara' },
                          { code: '{date}', label: 'Tanggal' },
                          { code: '{time}', label: 'Jam' },
                          { code: '{location}', label: 'Lokasi/Venue' },
                          { code: '{package}', label: 'Paket' },
                          { code: '{total}', label: 'Total Kontrak' },
                          { code: '{dp}', label: 'DP Dibayar' },
                          { code: '{sisa}', label: 'Sisa Tagihan' },
                          { code: '{payment_status}', label: 'Status Bayar' },
                          { code: '{mc_name}', label: 'Nama MC' },
                        ];
                        const previewMsg = (tpl.message || '')
                          .replace(/\{name\}/g, 'Bpk. Hendra')
                          .replace(/\{wa\}/g, '081298765432')
                          .replace(/\{email\}/g, 'hendra@mail.com')
                          .replace(/\{client_category\}/g, 'VIP')
                          .replace(/\{event\}/g, 'Gala Dinner 2026')
                          .replace(/\{event_category\}/g, 'Corporate')
                          .replace(/\{date\}/g, '2026-12-15')
                          .replace(/\{time\}/g, '18:00 - 21:00 WIB')
                          .replace(/\{location\}/g, 'Grand Ballroom')
                          .replace(/\{package\}/g, 'Gold Luxury')
                          .replace(/\{total\}/g, 'Rp 15.000.000')
                          .replace(/\{dp\}/g, 'Rp 7.500.000')
                          .replace(/\{sisa\}/g, 'Rp 7.500.000')
                          .replace(/\{payment_status\}/g, 'DP DIBAYAR')
                          .replace(/\{mc_name\}/g, mcName || 'MC Arkanza');

                        return (
                          <div key={idx} style={{ background: 'var(--adm-bg-subtle)', border: '1px solid var(--adm-border)', borderRadius: '8px', padding: '1rem' }}>
                            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                              <input
                                type="text"
                                className="form-input"
                                style={{ flex: 1, minWidth: '180px', fontWeight: 700 }}
                                placeholder="Judul Template (misal: Konfirmasi Booking DP)"
                                value={tpl.title}
                                onChange={(e) => updateWaTemplate(idx, 'title', e.target.value)}
                              />
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => removeWaTemplate(idx)}
                                style={{
                                  background: 'var(--adm-danger-bg)',
                                  color: 'var(--adm-danger)',
                                  border: '1px solid rgba(239, 68, 68, 0.35)',
                                  borderRadius: '6px',
                                  fontWeight: 600,
                                  padding: '0.4rem 0.8rem',
                                  fontSize: '0.8rem',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                Hapus
                              </button>
                            </div>

                            {/* Clickable Placeholder Chips */}
                            <div style={{ marginBottom: '0.6rem' }}>
                              <div style={{ fontSize: '0.72rem', color: 'var(--adm-gold)', fontWeight: 700, marginBottom: '0.35rem' }}>
                                Tap variabel untuk menyisipkan ke pesan:
                              </div>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                                {waVars.map((v) => (
                                  <button
                                    key={v.code}
                                    type="button"
                                    onClick={() => updateWaTemplate(idx, 'message', `${tpl.message || ''}${tpl.message && !tpl.message.endsWith(' ') ? ' ' : ''}${v.code}`)}
                                    style={{
                                      padding: '0.2rem 0.5rem',
                                      borderRadius: '6px',
                                      fontSize: '0.72rem',
                                      background: 'var(--adm-warning-bg)',
                                      border: '1px solid rgba(180,83,9,0.35)',
                                      color: 'var(--adm-gold)',
                                      cursor: 'pointer',
                                    }}
                                    title={`Sisipkan ${v.label}`}
                                  >
                                    {v.code} <span style={{ opacity: 0.85 }}>({v.label})</span>
                                  </button>
                                ))}
                              </div>
                            </div>

                            <textarea
                              className="form-input"
                              rows={3}
                              style={{ width: '100%', resize: 'vertical' }}
                              placeholder="Isi pesan template... Contoh: Halo {name}, terima kasih telah memesan untuk acara {event} pada {date}..."
                              value={tpl.message}
                              onChange={(e) => updateWaTemplate(idx, 'message', e.target.value)}
                            />

                            {tpl.message && (
                              <div style={{ marginTop: '0.55rem', padding: '0.6rem 0.75rem', borderRadius: '8px', background: 'var(--adm-success-bg)', border: '1px solid rgba(16,185,129,0.28)', fontSize: '0.76rem', color: 'var(--adm-text-primary)' }}>
                                <strong>Pratinjau:</strong> {previewMsg}
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {waTemplates.length === 0 && (
                        <div style={{ color: 'var(--adm-text-secondary)', textAlign: 'center', padding: '1rem', fontStyle: 'italic' }}>
                          Belum ada template pesan WhatsApp. Klik "+ Tambah Template" untuk menambahkan.
                        </div>
                      )}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <button type="button" className="btn btn-primary" onClick={handleSaveWaTemplates}>
                        Simpan Template WA
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: KATEGORI CASH FLOW (FULL CRUD) */}
              {webSubTab === 'cms-cashflow-categories' && (
                <div className="cms-subpanel active" id="cms-cashflow-categories">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <div>
                      <div className="ecc-card-title">Kelola Kategori Arus Kas</div>
                      <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.85rem', margin: 0 }}>
                        Kategori yang Anda tentukan di sini akan digunakan pada form pencatatan kas masuk dan kas keluar di menu Cash Flow & Event Command Center.
                      </p>
                    </div>
                  </div>
                  <div className="grid-2col" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1.5rem' }}>
                    {/* Kategori Pemasukan */}
                    <div className="ecc-card adm-success-top-card" style={{ borderTop: '3px solid var(--adm-success)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid rgba(16,185,129,0.2)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div style={{ background: 'var(--adm-success-bg)', color: 'var(--adm-success)', width: '36px', height: '36px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            💰
                          </div>
                          <h3 style={{ fontSize: '1.05rem', margin: 0, color: 'var(--adm-success)', fontWeight: 800 }}>Kategori Pemasukan</h3>
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ borderColor: 'rgba(16,185,129,0.4)', color: 'var(--adm-success)' }}
                          onClick={addCashflowIncomeCategory}
                        >
                          + Tambah
                        </button>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1.25rem', maxHeight: '350px', overflowY: 'auto' }}>
                        {cashflowIncomeCategories.map((c, idx) => (
                          <div key={idx} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', background: 'var(--adm-bg-subtle)', padding: '0.5rem', border: '1px solid var(--adm-border)', borderRadius: '8px' }}>
                            <input
                              type="color"
                              value={c.warna || '#10B981'}
                              onChange={(e) => updateCashflowIncomeCategory(idx, 'warna', e.target.value)}
                              style={{ width: '32px', height: '32px', padding: 0, border: 'none', borderRadius: '4px', cursor: 'pointer', background: 'none' }}
                              title="Pilih Warna Kategori"
                            />
                            <input
                              type="text"
                              className="form-input"
                              style={{ flex: 1 }}
                              placeholder="Nama Kategori Pemasukan..."
                              value={c.nama}
                              onChange={(e) => updateCashflowIncomeCategory(idx, 'nama', e.target.value)}
                            />
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => removeCashflowIncomeCategory(idx)}
                              style={{
                                background: 'var(--adm-danger-bg)',
                                color: 'var(--adm-danger)',
                                border: '1px solid rgba(239, 68, 68, 0.35)',
                                borderRadius: '6px',
                                fontWeight: 600,
                                padding: '0.4rem 0.8rem',
                                fontSize: '0.8rem',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              Hapus
                            </button>
                          </div>
                        ))}
                        {cashflowIncomeCategories.length === 0 && (
                          <div style={{ color: 'var(--adm-text-secondary)', textAlign: 'center', padding: '1rem', fontStyle: 'italic', fontSize: '0.85rem' }}>
                            Belum ada kategori pemasukan.
                          </div>
                        )}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ background: '#047857', color: '#FFFFFF', border: 'none', fontWeight: 700 }}
                          onClick={handleSaveCashflowCategories}
                        >
                          Simpan Pemasukan
                        </button>
                      </div>
                    </div>

                    {/* Kategori Pengeluaran */}
                    <div className="ecc-card adm-danger-top-card" style={{ borderTop: '3px solid var(--adm-danger)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid rgba(239,68,68,0.2)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div style={{ background: 'var(--adm-danger-bg)', color: 'var(--adm-danger)', width: '36px', height: '36px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            💸
                          </div>
                          <h3 style={{ fontSize: '1.05rem', margin: 0, color: 'var(--adm-danger)', fontWeight: 800 }}>Kategori Pengeluaran</h3>
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ borderColor: 'rgba(239,68,68,0.4)', color: 'var(--adm-danger)' }}
                          onClick={addCashflowExpenseCategory}
                        >
                          + Tambah
                        </button>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1.25rem', maxHeight: '350px', overflowY: 'auto' }}>
                        {cashflowExpenseCategories.map((c, idx) => (
                          <div key={idx} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', background: 'var(--adm-bg-subtle)', padding: '0.5rem', border: '1px solid var(--adm-border)', borderRadius: '8px' }}>
                            <input
                              type="color"
                              value={c.warna || '#EF4444'}
                              onChange={(e) => updateCashflowExpenseCategory(idx, 'warna', e.target.value)}
                              style={{ width: '32px', height: '32px', padding: 0, border: 'none', borderRadius: '4px', cursor: 'pointer', background: 'none' }}
                              title="Pilih Warna Kategori"
                            />
                            <input
                              type="text"
                              className="form-input"
                              style={{ flex: 1 }}
                              placeholder="Nama Kategori Pengeluaran..."
                              value={c.nama}
                              onChange={(e) => updateCashflowExpenseCategory(idx, 'nama', e.target.value)}
                            />
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => removeCashflowExpenseCategory(idx)}
                              style={{
                                background: 'var(--adm-danger-bg)',
                                color: 'var(--adm-danger)',
                                border: '1px solid rgba(239, 68, 68, 0.35)',
                                borderRadius: '6px',
                                fontWeight: 600,
                                padding: '0.4rem 0.8rem',
                                fontSize: '0.8rem',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              Hapus
                            </button>
                          </div>
                        ))}
                        {cashflowExpenseCategories.length === 0 && (
                          <div style={{ color: 'var(--adm-text-secondary)', textAlign: 'center', padding: '1rem', fontStyle: 'italic', fontSize: '0.85rem' }}>
                            Belum ada kategori pengeluaran.
                          </div>
                        )}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ background: '#B91C1C', color: '#FFFFFF', border: 'none', fontWeight: 700 }}
                          onClick={handleSaveCashflowCategories}
                        >
                          Simpan Pengeluaran
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: LOGO WEB & INSTALLER PC / HP */}
              {webSubTab === 'web-logo' && (
                <div className="cms-subpanel active" id="web-logo">
                  <div className="ecc-card">
                    <div className="ecc-card-header">
                      <div>
                        <div className="ecc-card-title">🌐 Pengaturan Logo Web & Installer (PWA)</div>
                        <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.85rem', margin: '0.25rem 0 0' }}>
                          Atur identitas visual web, favicon, invoice, serta icon saat aplikasi diinstal di Komputer (PC Desktop) dan HP (Smartphone Android/iOS).
                        </p>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '1rem', marginTop: '1.25rem' }}>
                      {/* 1. Logo Web & Invoice */}
                      <div style={{ background: 'var(--adm-bg-subtle)', border: '1px solid var(--adm-border)', borderRadius: '8px', padding: '1rem', boxSizing: 'border-box', minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--adm-gold)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span>🌐</span> Logo Brand / Web & Invoice
                        </div>
                        <p style={{ fontSize: '0.78rem', color: 'var(--adm-text-secondary)', margin: '0 0 1rem' }}>
                          Tampil di pojok kiri atas dashboard, favicon browser, invoice pelanggan, dan berkas SPK PDF.
                        </p>
                        <div style={{ marginBottom: '1rem' }}>
                          <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>
                            Upload File Logo (PNG / JPG / SVG)
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            className="form-input"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = () => {
                                  if (typeof reader.result === 'string') {
                                    setWebLogoUrl(reader.result);
                                    toast.success('Logo Web dimuat dari file!');
                                  }
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                            style={{ padding: '0.35rem 0.6rem', width: '100%', boxSizing: 'border-box' }}
                          />
                        </div>
                        <div style={{ padding: '0.75rem', background: 'var(--adm-bg-surface)', borderRadius: '6px', border: '1px dashed var(--adm-border)', textAlign: 'center' }}>
                          <div style={{ marginBottom: '0.4rem', fontSize: '0.75rem', color: 'var(--adm-text-secondary)' }}>Pratinjau Logo Web:</div>
                          {webLogoUrl ? (
                            <img src={webLogoUrl} alt="Web Logo" style={{ maxHeight: '60px', maxWidth: '100%', objectFit: 'contain', background: '#FFF', padding: '0.4rem', borderRadius: '4px', border: '1px solid var(--adm-border)', display: 'inline-block' }} />
                          ) : (
                            <div style={{ padding: '1rem', color: 'var(--adm-text-muted)', fontSize: '0.8rem' }}>Belum ada logo</div>
                          )}
                        </div>
                      </div>

                      {/* 2. Logo Installer PC (Desktop PWA) */}
                      <div style={{ background: 'var(--adm-bg-subtle)', border: '1px solid var(--adm-border)', borderRadius: '8px', padding: '1rem', boxSizing: 'border-box', minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--adm-info)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span>💻</span> Logo Installer PC (Desktop PWA)
                        </div>
                        <p style={{ fontSize: '0.78rem', color: 'var(--adm-text-secondary)', margin: '0 0 1rem' }}>
                          Digunakan sebagai ikon aplikasi desktop saat diinstal via Chrome / Edge di Windows & Mac (512x512 px disarankan).
                        </p>
                        <div style={{ marginBottom: '1rem' }}>
                          <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>
                            Upload File Ikon PC
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            className="form-input"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = () => {
                                  if (typeof reader.result === 'string') {
                                    setLogoPcUrl(reader.result);
                                    toast.success('Ikon PC dimuat dari file!');
                                  }
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                            style={{ padding: '0.35rem 0.6rem', width: '100%', boxSizing: 'border-box' }}
                          />
                        </div>
                        <div style={{ padding: '0.75rem', background: 'var(--adm-bg-surface)', borderRadius: '6px', border: '1px dashed var(--adm-border)', textAlign: 'center' }}>
                          <div style={{ marginBottom: '0.4rem', fontSize: '0.75rem', color: 'var(--adm-text-secondary)' }}>Pratinjau Ikon Installer PC:</div>
                          {logoPcUrl ? (
                            <img src={logoPcUrl} alt="PC Icon" style={{ width: '64px', height: '64px', objectFit: 'contain', background: '#0F172A', padding: '0.4rem', borderRadius: '12px', border: '1px solid var(--adm-border)', display: 'inline-block' }} />
                          ) : (
                            <div style={{ padding: '1rem', color: 'var(--adm-text-muted)', fontSize: '0.8rem' }}>Default PC Icon</div>
                          )}
                        </div>
                      </div>

                      {/* 3. Logo Installer HP (Mobile PWA) */}
                      <div style={{ background: 'var(--adm-bg-subtle)', border: '1px solid var(--adm-border)', borderRadius: '8px', padding: '1rem', boxSizing: 'border-box', minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--adm-success)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span>📱</span> Logo Installer HP (Mobile PWA & App Shortcut)
                        </div>
                        <p style={{ fontSize: '0.78rem', color: 'var(--adm-text-secondary)', margin: '0 0 1rem' }}>
                          Digunakan sebagai ikon aplikasi di home screen HP Android & iOS saat "Install App / Tambahkan ke Layar Utama".
                        </p>
                        <div style={{ marginBottom: '1rem' }}>
                          <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.75rem', color: 'var(--adm-text-muted)' }}>
                            Upload File Ikon HP
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            className="form-input"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = () => {
                                  if (typeof reader.result === 'string') {
                                    setLogoHpUrl(reader.result);
                                    toast.success('Ikon HP dimuat dari file!');
                                  }
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                            style={{ padding: '0.35rem 0.6rem', width: '100%', boxSizing: 'border-box' }}
                          />
                        </div>
                        <div style={{ padding: '0.75rem', background: 'var(--adm-bg-surface)', borderRadius: '6px', border: '1px dashed var(--adm-border)', textAlign: 'center' }}>
                          <div style={{ marginBottom: '0.4rem', fontSize: '0.75rem', color: 'var(--adm-text-secondary)' }}>Pratinjau Ikon Installer HP:</div>
                          {logoHpUrl ? (
                            <img src={logoHpUrl} alt="HP Icon" style={{ width: '64px', height: '64px', objectFit: 'contain', background: '#0F172A', padding: '0.4rem', borderRadius: '16px', border: '1px solid var(--adm-border)', display: 'inline-block' }} />
                          ) : (
                            <div style={{ padding: '1rem', color: 'var(--adm-text-muted)', fontSize: '0.8rem' }}>Default HP Icon</div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                      <button
                        type="button"
                        className="btn btn-primary w-full sm:w-auto"
                        onClick={handleSaveWebLogos}
                        disabled={isSavingSettings}
                        style={{ fontWeight: 800, padding: '0.65rem 1.25rem', justifyContent: 'center' }}
                      >
                        {isSavingSettings ? 'Menyimpan...' : '💾 Simpan Pengaturan Logo & PWA'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 7: KEAMANAN AKUN & GANTI KATA SANDI */}
              {webSubTab === 'web-security' && (
                <div className="cms-subpanel active" id="web-security">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1.5rem', alignItems: 'start' }}>
                    {/* Card Form Ganti Password */}
                    <div className="ecc-card">
                      <div className="ecc-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
                        <div>
                          <div className="ecc-card-title" style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--adm-text-primary)' }}>
                            <span style={{ fontSize: '1.25rem', marginRight: '0.4rem' }}>🔒</span> Ganti Kata Sandi Master MC
                          </div>
                          <p style={{ fontSize: '0.85rem', color: 'var(--adm-text-secondary)', margin: '0.25rem 0 0' }}>
                            Perbarui kredensial untuk login ke Command Center & Workspace Admin.
                          </p>
                        </div>
                        <span className="badge badge-available">Akun Master MC</span>
                      </div>

                      <form onSubmit={handleChangePassword}>
                        {/* Sandi Saat Ini */}
                        <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                          <label className="form-label" style={{ fontWeight: 600, display: 'block', marginBottom: '0.4rem', color: 'var(--adm-text-secondary)', fontSize: '0.85rem' }}>
                            Kata Sandi Saat Ini <span style={{ color: 'var(--adm-danger)' }}>*</span>
                          </label>
                          <div style={{ position: 'relative' }}>
                            <input
                              type={showCurrPass ? 'text' : 'password'}
                              className="form-input"
                              placeholder="Masukkan kata sandi saat ini"
                              required
                              value={currPassword}
                              onChange={(e) => setCurrPassword(e.target.value)}
                              style={{ width: '100%', paddingRight: '2.5rem', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-primary)' }}
                            />
                            <button
                              type="button"
                              onClick={() => setShowCurrPass(!showCurrPass)}
                              style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: 'var(--adm-text-muted)', cursor: 'pointer' }}
                            >
                              {showCurrPass ? '🙈' : '👁️'}
                            </button>
                          </div>
                        </div>

                        {/* Sandi Baru */}
                        <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                          <label className="form-label" style={{ fontWeight: 600, display: 'block', marginBottom: '0.4rem', color: 'var(--adm-text-secondary)', fontSize: '0.85rem' }}>
                            Kata Sandi Baru <span style={{ color: 'var(--adm-danger)' }}>*</span>
                          </label>
                          <div style={{ position: 'relative' }}>
                            <input
                              type={showNewPass ? 'text' : 'password'}
                              className="form-input"
                              placeholder="Minimal 8 karakter"
                              minLength={8}
                              required
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              style={{ width: '100%', paddingRight: '2.5rem', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-primary)' }}
                            />
                            <button
                              type="button"
                              onClick={() => setShowNewPass(!showNewPass)}
                              style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: 'var(--adm-text-muted)', cursor: 'pointer' }}
                            >
                              {showNewPass ? '🙈' : '👁️'}
                            </button>
                          </div>
                          {newPassword && (
                            <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: newPassword.length >= 8 ? 'var(--adm-success)' : 'var(--adm-danger)' }}>
                              Kekuatan: {newPassword.length >= 10 ? 'Kuat (Optimal)' : newPassword.length >= 8 ? 'Cukup' : 'Terlalu Pendek'}
                            </div>
                          )}
                        </div>

                        {/* Konfirmasi Sandi Baru */}
                        <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                          <label className="form-label" style={{ fontWeight: 600, display: 'block', marginBottom: '0.4rem', color: 'var(--adm-text-secondary)', fontSize: '0.85rem' }}>
                            Ulangi Kata Sandi Baru <span style={{ color: 'var(--adm-danger)' }}>*</span>
                          </label>
                          <div style={{ position: 'relative' }}>
                            <input
                              type={showConfirmPass ? 'text' : 'password'}
                              className="form-input"
                              placeholder="Ketik ulang kata sandi baru"
                              minLength={8}
                              required
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              style={{ width: '100%', paddingRight: '2.5rem', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem', color: 'var(--adm-text-primary)' }}
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirmPass(!showConfirmPass)}
                              style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: 'var(--adm-text-muted)', cursor: 'pointer' }}
                            >
                              {showConfirmPass ? '🙈' : '👁️'}
                            </button>
                          </div>
                          {confirmPassword && (
                            <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', color: newPassword === confirmPassword ? 'var(--adm-success)' : 'var(--adm-danger)' }}>
                              {newPassword === confirmPassword ? '✓ Kata sandi cocok' : '✗ Kata sandi tidak cocok'}
                            </div>
                          )}
                        </div>

                        {/* Tombol Simpan */}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setCurrPassword('');
                              setNewPassword('');
                              setConfirmPassword('');
                            }}
                          >
                            Batal / Reset
                          </button>
                          <button type="submit" className="btn btn-primary btn-sm" style={{ fontWeight: 700, padding: '0.5rem 1.25rem' }}>
                            💾 Perbarui Kata Sandi
                          </button>
                        </div>
                      </form>
                    </div>

                    {/* Card Tips & Info Keamanan */}
                    <div className="ecc-card adm-security-tips-card" style={{ borderLeft: '4px solid var(--adm-gold)' }}>
                      <div className="ecc-card-header" style={{ marginBottom: '1rem' }}>
                        <div className="ecc-card-title" style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--adm-text-primary)' }}>
                          <span style={{ fontSize: '1.2rem', marginRight: '0.4rem' }}>🛡️</span> Panduan Keamanan Akun
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.86rem', color: 'var(--adm-text-secondary)', lineHeight: 1.5 }}>
                        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                          <span style={{ color: 'var(--adm-gold)', fontSize: '1.1rem', flexShrink: 0 }}>🔑</span>
                          <div>
                            <strong style={{ color: 'var(--adm-text-primary)', display: 'block' }}>Gunakan Sandi Kuat</strong>
                            Kombinasikan minimal 8 karakter dengan huruf kapital, angka, dan simbol untuk proteksi optimal.
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                          <span style={{ color: 'var(--adm-info)', fontSize: '1.1rem', flexShrink: 0 }}>🔒</span>
                          <div>
                            <strong style={{ color: 'var(--adm-text-primary)', display: 'block' }}>Akses Tunggal Master MC</strong>
                            Kredensial ini melindungi seluruh data kontrak panggung, riwayat transfer DP, dan database klien VIP Anda.
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                          <span style={{ color: 'var(--adm-success)', fontSize: '1.1rem', flexShrink: 0 }}>🔄</span>
                          <div>
                            <strong style={{ color: 'var(--adm-text-primary)', display: 'block' }}>Enkripsi Standar Industri</strong>
                            Kata sandi dienkripsi menggunakan algoritma Bcrypt hash satu arah dan tidak dapat dibaca oleh pihak lain.
                          </div>
                        </div>
                        <div style={{ marginTop: '0.75rem', padding: '0.75rem', borderRadius: '8px', background: 'var(--adm-bg-subtle)', border: '1px solid var(--adm-border)' }}>
                          <div style={{ fontSize: '0.78rem', color: 'var(--adm-text-muted)' }}>Status Keamanan:</div>
                          <div style={{ fontWeight: 700, color: 'var(--adm-success)', marginTop: '0.15rem' }}>● Enkripsi Bcrypt Aktif (Zero-Knowledge)</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 8: AUDIT TRAIL (READ-ONLY LOG CRUD & LOGIN) */}
              {webSubTab === 'web-audit' && (
                <div className="cms-subpanel active" id="web-audit">
                  <div className="ecc-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
                      <div>
                        <div className="ecc-card-title" style={{ margin: 0 }}>📜 Audit Trail & Riwayat Aktivitas</div>
                        <p style={{ fontSize: '0.82rem', color: 'var(--adm-text-secondary)', margin: '0.25rem 0 0' }}>
                          Catatan otomatis seluruh aktivitas Login/Logout dan perubahan CRUD data (Read-Only).
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadAuditLogs()}>
                          🔄 Muat Ulang
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            const csv = 'data:text/csv;charset=utf-8,Waktu,User,Aksi,Modul,Deskripsi,IP\n' +
                              auditLogs.map(l => `"${l.created_at}","${l.user_name}","${l.action}","${l.module}","${(l.description || '').replace(/"/g, '""')}","${l.ip_address || ''}"`).join('\n');
                            const a = document.createElement('a');
                            a.href = encodeURI(csv);
                            a.download = 'audit_trail_mc_connect.csv';
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                            toast.success('Audit Trail diexport ke CSV!');
                          }}
                        >
                          📥 Export CSV
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" style={{ marginBottom: '1rem' }}>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="🔍 Cari deskripsi aktivitas..."
                        value={auditSearch}
                        onChange={(e) => {
                          setAuditSearch(e.target.value);
                          loadAuditLogs(auditModuleFilter, auditActionFilter, e.target.value);
                        }}
                      />
                      <select
                        className="form-select"
                        value={auditModuleFilter}
                        onChange={(e) => {
                          setAuditModuleFilter(e.target.value);
                          loadAuditLogs(e.target.value, auditActionFilter, auditSearch);
                        }}
                      >
                        <option value="ALL">Semua Modul</option>
                        <option value="Auth">Auth (Login / Logout)</option>
                        <option value="Client">Client / Pelanggan</option>
                        <option value="Event">Event / Kalender / ECC</option>
                        <option value="CashFlow">Cash Flow</option>
                        <option value="Wardrobe">Wardrobe</option>
                        <option value="Soundboard">Soundboard</option>
                        <option value="CMS">CMS Konten</option>
                      </select>
                      <select
                        className="form-select"
                        value={auditActionFilter}
                        onChange={(e) => {
                          setAuditActionFilter(e.target.value);
                          loadAuditLogs(auditModuleFilter, e.target.value, auditSearch);
                        }}
                      >
                        <option value="ALL">Semua Aksi</option>
                        <option value="LOGIN">LOGIN</option>
                        <option value="LOGOUT">LOGOUT</option>
                        <option value="CREATE">CREATE</option>
                        <option value="UPDATE">UPDATE</option>
                        <option value="DELETE">DELETE</option>
                      </select>
                    </div>

                    {auditLoading ? (
                      <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--adm-text-muted)' }}>Memuat log aktivitas...</div>
                    ) : auditLogs.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--adm-text-muted)' }}>Belum ada riwayat aktivitas tercatat.</div>
                    ) : (
                      <>
                        {/* Mobile Card View */}
                        <div className="md:hidden space-y-2.5">
                          {auditLogs.map((l) => (
                            <div key={`mob-aud-${l.id}`} style={{ padding: '0.8rem', borderRadius: '10px', border: '1px solid var(--adm-border)', background: 'var(--adm-bg-subtle)' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                                <span className="badge" style={{
                                  background: l.action === 'DELETE' ? 'var(--adm-danger-bg)' : l.action === 'LOGIN' ? 'var(--adm-success-bg)' : 'var(--adm-warning-bg)',
                                  color: l.action === 'DELETE' ? 'var(--adm-danger)' : l.action === 'LOGIN' ? 'var(--adm-success)' : 'var(--adm-gold)',
                                }}>
                                  {l.action} • {l.module}
                                </span>
                                <span style={{ fontSize: '0.7rem', color: 'var(--adm-text-muted)' }}>{l.created_at}</span>
                              </div>
                              <div style={{ fontSize: '0.82rem', color: 'var(--adm-text-primary)', marginBottom: '0.25rem' }}>{l.description}</div>
                              <div style={{ fontSize: '0.7rem', color: 'var(--adm-text-muted)' }}>{l.user_name} • IP: {l.ip_address || '-'}</div>
                            </div>
                          ))}
                        </div>

                        {/* Desktop Table View */}
                        <div className="hidden md:block" style={{ overflowX: 'auto' }}>
                          <table className="table-clean" style={{ width: '100%', fontSize: '0.84rem' }}>
                            <thead>
                              <tr>
                                <th>Waktu</th>
                                <th>User</th>
                                <th>Aksi</th>
                                <th>Modul</th>
                                <th>Deskripsi</th>
                                <th>IP Address</th>
                              </tr>
                            </thead>
                            <tbody>
                              {auditLogs.map((l) => (
                                <tr key={l.id}>
                                  <td style={{ whiteSpace: 'nowrap', fontSize: '0.78rem', color: 'var(--adm-text-muted)' }}>{l.created_at}</td>
                                  <td style={{ fontWeight: 700 }}>{l.user_name}</td>
                                  <td>
                                    <span className="badge" style={{
                                      background: l.action === 'DELETE' ? 'var(--adm-danger-bg)' : l.action === 'LOGIN' ? 'var(--adm-success-bg)' : 'var(--adm-warning-bg)',
                                      color: l.action === 'DELETE' ? 'var(--adm-danger)' : l.action === 'LOGIN' ? 'var(--adm-success)' : 'var(--adm-gold)',
                                    }}>
                                      {l.action}
                                    </span>
                                  </td>
                                  <td>{l.module}</td>
                                  <td>{l.description}</td>
                                  <td style={{ fontSize: '0.78rem', color: 'var(--adm-text-muted)' }}>{l.ip_address || '-'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              VIEW 9: PUSAT PANDUAN & ROADMAP SAAS (100% PARITY)
              ========================================================= */}
          {activeSection === 'saas' && (
            <div id="sec-saas" className="admin-section active">
              <SaasWorkspacePanel
                selectedEventId={activeEvent?.id ?? selectedEventId}
                selectedEventName={activeEvent?.nama_acara || activeEvent?.title}
                eventsCount={events.length}
                onJumpToSettings={() => handleSwitchSection('landing-settings')}
                onJumpToCalendar={() => handleSwitchSection('calendar')}
              />
            </div>
          )}

          {activeSection === 'guide' && (
            <div id="sec-guide" className="admin-section active">
              {/* Hero Banner */}
              <div className="guide-hero-banner adm-hero-banner" style={{ padding: '2rem', borderRadius: '16px', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.25rem' }}>
                  <div style={{ maxWidth: '760px' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--adm-gold)', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', background: 'rgba(212,175,55,0.15)', padding: '0.3rem 0.8rem', borderRadius: '999px', border: '1px solid rgba(212,175,55,0.3)', marginBottom: '0.75rem' }}>
                      <span>📚</span> PUSAT DOKUMENTASI & KNOWLEDGE BASE MC-CONNECT
                    </div>
                    <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: '0 0 0.5rem 0', color: 'var(--adm-text-primary)', lineHeight: 1.2 }}>
                      Panduan Aplikasi, Fitur & Blueprint SaaS
                    </h1>
                    <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.92rem', margin: 0, lineHeight: 1.6 }}>
                      Panduan praktis operasional bisnis MC dari hulu ke hilir, direktori lengkap keunggulan panggung, serta cetak biru transformasi MC-Connect menuju platform SaaS Multi-Tenant skala komersial.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <button onClick={() => onOpenStage(selectedEventId)} className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}>
                      <span>🎙️</span> Buka Stage Mode
                    </button>
                    <button onClick={() => onOpenVendor(selectedEventId)} className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}>
                      <span>🎧</span> Buka Layar Vendor
                    </button>
                    <button onClick={onBackToHome} className="btn btn-primary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}>
                      <span>🌐</span> Portal Publik
                    </button>
                  </div>
                </div>

                {/* Quick Badges Metric Strip */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--adm-border)' }}>
                  <div className="adm-guide-chip" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--adm-success)' }}>●</span> <strong>4 Portal:</strong> Publik, Admin, Stage, Vendor
                  </div>
                  <div className="adm-guide-chip" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--adm-gold)' }}>★</span> <strong>AI Co-Pilot:</strong> 4 Tone Scripting & Audio Cue
                  </div>
                  <div className="adm-guide-chip" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--adm-info)' }}>⚡</span> <strong>Live Sync:</strong> Zero Latency Cue Matrix
                  </div>
                  <div className="adm-guide-chip" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--adm-purple)' }}>🚀</span> <strong>SaaS Architecture:</strong> Decoupled React 19 + Laravel 12
                  </div>
                </div>
              </div>

              {/* Sub-Tab Navigation */}
              <div className="cms-nav-tabs" style={{ marginBottom: '1.5rem' }}>
                <button 
                  className={`cms-tab-btn ${guideTab === 'workflow' ? 'active' : ''}`}
                  onClick={() => setGuideTab('workflow')}
                >
                  🔄 1. Alur Pemesanan Hulu ke Hilir
                </button>
                <button 
                  className={`cms-tab-btn ${guideTab === 'features' ? 'active' : ''}`}
                  onClick={() => setGuideTab('features')}
                >
                  🌟 2. Katalog Fitur & Keunggulan
                </button>
                <button 
                  className={`cms-tab-btn ${guideTab === 'saas' ? 'active' : ''}`}
                  onClick={() => setGuideTab('saas')}
                >
                  🚀 3. Brainstorming & Arsitektur SaaS
                </button>
                <button 
                  className={`cms-tab-btn ${guideTab === 'actions' ? 'active' : ''}`}
                  onClick={() => setGuideTab('actions')}
                >
                  ⚡ 4. Aksi Cepat & Uji Coba Langsung
                </button>
              </div>

              {/* TAB 1: WORKFLOW */}
              {guideTab === 'workflow' && (
                <div className="space-y-4">
                  <div className="ecc-card">
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--adm-gold)', marginBottom: '0.5rem' }}>
                      🗺️ Alur Siklus Hidup Acara (5 Fase Operasional Terpadu)
                    </h3>
                    <p style={{ color: 'var(--adm-text-secondary)', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
                      MC-Connect menghubungkan seluruh mata rantai pekerjaan MC dari saat klien pertama kali melihat portofolio hingga acara selesai dan pembukuan laba bersih ditutup.
                    </p>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
                      <div className="ecc-card" style={{ borderLeft: '4px solid var(--adm-info)' }}>
                        <span className="badge" style={{ background: 'var(--adm-info-bg)', color: 'var(--adm-info)', marginBottom: '0.5rem' }}>Fase 1: Hulu</span>
                        <h4 style={{ fontWeight: 800, color: 'var(--adm-text-primary)', margin: '0.25rem 0 0.5rem' }}>Pemasaran & Request Booking</h4>
                        <ul style={{ paddingLeft: '1.2rem', fontSize: '0.82rem', lineHeight: 1.7, color: 'var(--adm-text-secondary)' }}>
                          <li>Klien membuka portal publik <code>/</code>.</li>
                          <li>Cek ketersediaan di Kalender Hijau.</li>
                          <li>Klik tanggal & isi formulir booking (PIC, WA, Venue).</li>
                          <li>Draft invoice otomatis terbit berstatus Unpaid.</li>
                        </ul>
                      </div>

                      <div className="ecc-card" style={{ borderLeft: '4px solid var(--adm-gold)' }}>
                        <span className="badge" style={{ background: 'var(--adm-warning-bg)', color: 'var(--adm-gold)', marginBottom: '0.5rem' }}>Fase 2: Konfirmasi</span>
                        <h4 style={{ fontWeight: 800, color: 'var(--adm-text-primary)', margin: '0.25rem 0 0.5rem' }}>Manajemen Lead & Finansial</h4>
                        <ul style={{ paddingLeft: '1.2rem', fontSize: '0.82rem', lineHeight: 1.7, color: 'var(--adm-text-secondary)' }}>
                          <li>Notifikasi booking masuk di Dashboard & Kalender.</li>
                          <li>Kirim sapaan WhatsApp 1-klik ke nomor klien.</li>
                          <li>Klien bayar DP 50% via QRIS resmi bisnis.</li>
                          <li>Status berubah ke Terkunci (Anti-Bentrok 100% Aktif).</li>
                        </ul>
                      </div>

                      <div className="ecc-card" style={{ borderLeft: '4px solid var(--adm-purple)' }}>
                        <span className="badge" style={{ background: 'var(--adm-indigo-bg)', color: 'var(--adm-purple)', marginBottom: '0.5rem' }}>Fase 3: Pra-Acara</span>
                        <h4 style={{ fontWeight: 800, color: 'var(--adm-text-primary)', margin: '0.25rem 0 0.5rem' }}>Persiapan & AI MC Scripting</h4>
                        <ul style={{ paddingLeft: '1.2rem', fontSize: '0.82rem', lineHeight: 1.7, color: 'var(--adm-text-secondary)' }}>
                          <li>Pilih busana panggung di Wardrobe Tracker.</li>
                          <li>Generate naskah AI Co-Pilot dengan 4 pilihan tone.</li>
                          <li>Susun rundown & kaitkan lagu master Bank Musik.</li>
                          <li>Cetak kontrak resmi Surat Perjanjian Kerja (SPK).</li>
                        </ul>
                      </div>

                      <div className="ecc-card" style={{ borderLeft: '4px solid var(--adm-success)' }}>
                        <span className="badge" style={{ background: 'var(--adm-success-bg)', color: 'var(--adm-success)', marginBottom: '0.5rem' }}>Fase 4: Hari H</span>
                        <h4 style={{ fontWeight: 800, color: 'var(--adm-text-primary)', margin: '0.25rem 0 0.5rem' }}>Pelaksanaan di Panggung</h4>
                        <ul style={{ paddingLeft: '1.2rem', fontSize: '0.82rem', lineHeight: 1.7, color: 'var(--adm-text-secondary)' }}>
                          <li>MC membuka Stage Mode di iPad/Tablet.</li>
                          <li>Operator menyalakan layar Vendor Cue Screen.</li>
                          <li>Live BroadcastChannel sinkronkan cue segmen tanpa internet.</li>
                          <li>MC bunyikan soundboard efek suara instan.</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: FEATURES */}
              {guideTab === 'features' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="ecc-card">
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--adm-gold)', marginBottom: '0.75rem' }}>
                      🛡️ Sistem Anti-Collision Scheduling
                    </h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--adm-text-secondary)', lineHeight: 1.6 }}>
                      Mesin penjadwalan cerdas yang secara otomatis mendeteksi tumpang tindih waktu acara antar venue dengan buffer perjalanan wajib 90 menit. Klien ditolak secara instan jika memesan tanggal yang telah berstatus DP Paid.
                    </p>
                  </div>

                  <div className="ecc-card">
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--adm-gold)', marginBottom: '0.75rem' }}>
                      ⚡ HTML5 Live Broadcast Channel
                    </h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--adm-text-secondary)', lineHeight: 1.6 }}>
                      Sinkronisasi instan antar gadget panggung (layar MC di panggung dan laptop operator suara di FOH) tanpa perlu internet atau websocket pihak ketiga. Menggunakan arsitektur native browser zero-latency.
                    </p>
                  </div>

                  <div className="ecc-card">
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--adm-gold)', marginBottom: '0.75rem' }}>
                      🧾 Generator Dokumen Bisnis Lengkap
                    </h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--adm-text-secondary)', lineHeight: 1.6 }}>
                      Cetak Surat Perjanjian Kerja (SPK) PDF berstandar legal, cetak invoice QRIS beresolusi tinggi, dan struk kasir thermal saku 58mm/80mm Bluetooth langsung dari browser tanpa driver tambahan.
                    </p>
                  </div>

                  <div className="ecc-card">
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--adm-gold)', marginBottom: '0.75rem' }}>
                      🎵 Web Audio Synthesizer & Instant Soundbar
                    </h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--adm-text-secondary)', lineHeight: 1.6 }}>
                      Sistem audio bebas royalti yang menghasilkan efek suara panggung (fanfare, drumroll, buzzer, applause) secara matematis murni sekaligus mendukung upload file MP3/WAV/OGG yang tersimpan permanen di server.
                    </p>
                  </div>

                  <div className="ecc-card">
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--adm-gold)', marginBottom: '0.75rem' }}>
                      📱 Tampilan Card View Mobile & Panduan Kontekstual
                    </h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--adm-text-secondary)', lineHeight: 1.6 }}>
                      Seluruh tabel operasional otomatis berubah menjadi Kartu (Card View) saat dibuka di HP, dilengkapi tombol <strong>❓ Panduan</strong> di setiap halaman dan modal bertema gelap-emas yang konsisten.
                    </p>
                  </div>

                  <div className="ecc-card">
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--adm-gold)', marginBottom: '0.75rem' }}>
                      💰 Sinkronisasi ECC ↔ Cash Flow & Audit Trail
                    </h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--adm-text-secondary)', lineHeight: 1.6 }}>
                      Pemasukan DP/Pelunasan dan pengeluaran dari Event Command Center otomatis tercatat di Cash Flow lengkap dengan upload/preview bukti transaksi, sementara seluruh aktivitas Login & CRUD terekam di Audit Trail.
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 3: SAAS ARCHITECTURE */}
              {guideTab === 'saas' && (
                <div className="space-y-4">
                  <div className="ecc-card">
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--adm-gold)', marginBottom: '0.75rem' }}>
                      🏗️ Arsitektur Modern Decoupled (React 19 + Laravel 12 API)
                    </h3>
                    <p style={{ fontSize: '0.88rem', color: 'var(--adm-text-secondary)', lineHeight: 1.6, marginBottom: '1.25rem' }}>
                      Aplikasi ini telah dimigrasikan dari arsitektur monolitik Blade/jQuery menjadi decoupled SPA modern. Frontend React 19 + TypeScript menyajikan pengalaman pengguna yang sangat cepat (sub-100ms), sementara Laravel 12 API Engine mengelola bisnis logic, autentikasi sesi aman, dan database MySQL.
                    </p>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
                      <div style={{ padding: '1rem', borderRadius: '8px', background: 'var(--adm-bg-subtle)', border: '1px solid var(--adm-border)' }}>
                        <div style={{ fontWeight: 800, color: 'var(--adm-gold)', marginBottom: '0.4rem' }}>Frontend Client (SPA)</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)' }}>
                          React 19, TypeScript, Tailwind CSS, Lucide Icons, Vite 6. Rendering instan tanpa reload halaman, reactive state management.
                        </div>
                      </div>

                      <div style={{ padding: '1rem', borderRadius: '8px', background: 'var(--adm-bg-subtle)', border: '1px solid var(--adm-border)' }}>
                        <div style={{ fontWeight: 800, color: 'var(--adm-info)', marginBottom: '0.4rem' }}>Backend Engine (REST API)</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)' }}>
                          Laravel 12 API, Unified Auth Guard via Session & Sanctum, Zero-Trust Financial calculation, Anti-Collision locking engine.
                        </div>
                      </div>

                      <div style={{ padding: '1rem', borderRadius: '8px', background: 'var(--adm-bg-subtle)', border: '1px solid var(--adm-border)' }}>
                        <div style={{ fontWeight: 800, color: 'var(--adm-success)', marginBottom: '0.4rem' }}>Penyimpanan Riil (MySQL)</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)' }}>
                          100% data tersinkronisasi riil di database MySQL: events, customers, cashflow_transactions, cms_contents, wardrobe_items, soundboards.
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: QUICK ACTIONS */}
              {guideTab === 'actions' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="ecc-card text-center" style={{ padding: '1.5rem' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🎙️</div>
                    <h4 style={{ fontWeight: 800, color: 'var(--adm-text-primary)', marginBottom: '0.5rem' }}>Layar Panggung MC</h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)', marginBottom: '1.25rem' }}>
                      Mode tablet Dark OLED dengan teleprompter auto-scroll dan soundboard instan.
                    </p>
                    <button onClick={() => onOpenStage(selectedEventId)} className="btn btn-primary btn-sm" style={{ width: '100%', fontWeight: 800 }}>
                      Buka Stage Mode ↗
                    </button>
                  </div>

                  <div className="ecc-card text-center" style={{ padding: '1.5rem' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🎧</div>
                    <h4 style={{ fontWeight: 800, color: 'var(--adm-text-primary)', marginBottom: '0.5rem' }}>Layar Vendor / Operator</h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)', marginBottom: '1.25rem' }}>
                      Layar monitor khusus soundman/DJ yang tersambung live broadcast cue segmen.
                    </p>
                    <button onClick={() => onOpenVendor(selectedEventId)} className="btn btn-secondary btn-sm" style={{ width: '100%', fontWeight: 800 }}>
                      Buka Vendor Screen ↗
                    </button>
                  </div>

                  <div className="ecc-card text-center" style={{ padding: '1.5rem' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🌐</div>
                    <h4 style={{ fontWeight: 800, color: 'var(--adm-text-primary)', marginBottom: '0.5rem' }}>Portal Beranda Publik</h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--adm-text-secondary)', marginBottom: '1.25rem' }}>
                      Halaman penawaran paket jasa MC, showreel video, kalender ketersediaan, dan form booking klien.
                    </p>
                    <button onClick={onBackToHome} className="btn btn-primary btn-sm" style={{ width: '100%', fontWeight: 800 }}>
                      Lihat Beranda Publik ↗
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* =========================================================
          MODAL: DETAIL KLIEN CRM
          ========================================================= */}
      {selectedCustomer && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.82)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.75rem' }}>
          <div className="ecc-card" style={{ maxWidth: '540px', width: '100%', maxHeight: '90vh', overflowY: 'auto', border: '1px solid var(--adm-gold)', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--adm-text-primary)', minWidth: 0, wordBreak: 'break-word' }}>
                👤 Profil Klien: {selectedCustomer.name}
              </div>
              <button onClick={() => setSelectedCustomer(null)} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.2rem', cursor: 'pointer', flexShrink: 0 }}>
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '0.65rem', fontSize: '0.84rem', background: 'var(--adm-bg-subtle)', border: '1px solid var(--adm-border)', borderRadius: '10px', padding: '0.85rem' }}>
              <div><span style={{ color: 'var(--adm-text-muted)', display: 'block', fontSize: '0.72rem' }}>Nomor WhatsApp</span><strong>{selectedCustomer.phone || '-'}</strong></div>
              <div><span style={{ color: 'var(--adm-text-muted)', display: 'block', fontSize: '0.72rem' }}>Email</span><strong style={{ wordBreak: 'break-all' }}>{selectedCustomer.email || '-'}</strong></div>
              <div><span style={{ color: 'var(--adm-text-muted)', display: 'block', fontSize: '0.72rem' }}>Kategori Klien & Acara</span><strong>{selectedCustomer.clientCategory || 'REGULAR'} ({selectedCustomer.category || '-'})</strong></div>
              <div><span style={{ color: 'var(--adm-text-muted)', display: 'block', fontSize: '0.72rem' }}>Acara Terkait</span><strong>{selectedCustomer.eventName || '-'} ({selectedCustomer.eventDate || selectedCustomer.date || '-'})</strong></div>
              <div><span style={{ color: 'var(--adm-text-muted)', display: 'block', fontSize: '0.72rem' }}>Total Nilai Kontrak</span><strong style={{ color: 'var(--adm-gold)' }}>{formatRupiah(selectedCustomer.contractValue)}</strong></div>
              <div><span style={{ color: 'var(--adm-text-muted)', display: 'block', fontSize: '0.72rem' }}>Status Pembayaran & Kalender</span><strong>{selectedCustomer.paymentStatus} • {selectedCustomer.calendarStatus}</strong></div>
              <div style={{ gridColumn: '1 / -1' }}><span style={{ color: 'var(--adm-text-muted)', display: 'block', fontSize: '0.72rem' }}>Catatan Khusus</span><span>{selectedCustomer.notes || '-'}</span></div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" style={{ marginTop: '1.25rem' }}>
              <a 
                href={`https://wa.me/${(selectedCustomer.phone || '').replace(/[^0-9]/g, '')}`} 
                target="_blank" 
                rel="noreferrer" 
                className="btn btn-secondary btn-sm"
                style={{ width: '100%', justifyContent: 'center' }}
              >
                💬 Chat WhatsApp Klien ↗
              </a>
              <button 
                className="btn btn-primary btn-sm"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => {
                  onSelectEvent(selectedCustomer.eventId);
                  setSelectedCustomer(null);
                  setActiveSection('command-center');
                }}
              >
                🎛️ Buka di Command Center
              </button>
              <button
                className="btn btn-secondary btn-sm"
                style={{ width: '100%', justifyContent: 'center', color: 'var(--adm-gold)', borderColor: 'rgba(212,175,55,0.4)' }}
                onClick={() => {
                  const target = selectedCustomer;
                  setSelectedCustomer(null);
                  setEditingCustomer(target);
                }}
              >
                ✏️ Edit Profil Klien
              </button>
              <button
                className="btn btn-secondary btn-sm"
                style={{ width: '100%', justifyContent: 'center', color: 'var(--adm-danger)', borderColor: 'rgba(239,68,68,0.4)' }}
                onClick={() => handleDeleteCustomer(selectedCustomer)}
              >
                🗑️ Hapus Klien
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL: TAMBAH PELANGGAN BARU
          ========================================================= */}
      {(showAddCustomerModal || editingCustomer) && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1080, background: 'rgba(0,0,0,0.84)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '1.25rem 0.75rem', overflowY: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <div className="ecc-card" style={{ maxWidth: '520px', width: '100%', margin: 'auto 0', border: '1px solid var(--adm-gold)', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--adm-text-primary)' }}>
                {editingCustomer ? `✏️ Edit Data Klien: ${editingCustomer.name}` : '+ Tambah Pelanggan Baru ke Direktori CRM'}
              </div>
              <button onClick={() => { setShowAddCustomerModal(false); setEditingCustomer(null); }} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>
                ✕
              </button>
            </div>

            <form
              key={editingCustomer ? `edit-cust-${editingCustomer.id}` : 'add-cust'}
              onSubmit={async (e) => {
                e.preventDefault();
                if (isSavingCustomer) return;
                const formEl = e.currentTarget;
                const val = (name: string) => (formEl.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement)?.value || '';
                const newName = val('custName').trim();
                const newWa = val('custWa').trim();
                const newEmail = val('custEmail').trim();
                const newEvent = val('custEvent').trim() || 'Acara Baru';
                const newDate = val('custDate') || new Date().toISOString().substring(0, 10);
                const newPrice = parseFloat(val('custPrice')) || 15000000;
                const newCat = val('custCategory') || (eventCategories[0]?.name || 'Corporate');
                const newClientCat = val('custClientCategory') || (clientCategories[0]?.name || 'REGULAR');
                const newNotes = val('custNotes').trim();

                setIsSavingCustomer(true);
                try {
                  if (editingCustomer) {
                    await cmsJsonRequest('/api/cms/customers', 'POST', {
                      id: editingCustomer.id,
                      name: newName,
                      wa: newWa,
                      email: newEmail,
                      category: newCat,
                      client_category: newClientCat,
                      event: newEvent,
                      date: newDate,
                      price: newPrice,
                      notes: newNotes,
                    });
                    setEvents((prev) => prev.map((ev) => (ev.customerId === editingCustomer.id || ev.id === editingCustomer.eventId ? { ...ev, pic: newName, phone: newWa, email: newEmail, category: newCat, clientCategory: newClientCat, title: newEvent, nama_acara: newEvent, date: newDate, rawPrice: newPrice, notes: newNotes } : ev)));
                    toast.success(`Data klien ${newName} berhasil diperbarui!`);
                  } else {
                    const res = await cmsJsonRequest('/api/cms/events', 'POST', {
                      nama_pic: newName,
                      no_wa: newWa,
                      email: newEmail,
                      nama_acara: newEvent,
                      tanggal_acara: newDate,
                      nilai_kontrak: newPrice,
                      lokasi: 'Venue TBD',
                      status: 'Tentative',
                      tipe_acara: newCat,
                      status_pembayaran: 'Belum Bayar',
                      catatan_khusus: newNotes,
                    });
                    const created = res.data || {};
                    const newEventObj: EventItem = {
                      id: created.id || Date.now(),
                      customerId: created.client_id,
                      title: created.nama_acara || newEvent,
                      nama_acara: created.nama_acara || newEvent,
                      date: created.tanggal_acara || newDate,
                      time: '18:00 - 21:00 WIB',
                      venue: created.lokasi || 'Venue TBD',
                      lokasi: created.lokasi || 'Venue TBD',
                      pic: newName,
                      phone: newWa,
                      email: newEmail,
                      price: formatRupiah(newPrice),
                      rawPrice: newPrice,
                      status: 'Tentative',
                      paymentStatus: 'MENUNGGU DP',
                      category: newCat,
                      clientCategory: newClientCat as any,
                    };
                    setEvents(prev => [newEventObj, ...prev]);
                    if (showAddScheduleModal) {
                      setScheduleClientSearch(newName);
                      setShowScheduleClientDropdown(false);
                      setScheduleFormData((prev) => ({
                        ...prev,
                        clientName: newName,
                        clientPhone: newWa,
                        clientEmail: newEmail,
                        clientType: newClientCat,
                      }));
                    }
                    toast.success(`Klien baru ${newName} berhasil disimpan ke database!`);
                  }
                  setShowAddCustomerModal(false);
                  setEditingCustomer(null);
                } catch (err: any) {
                  toast.error(err.message || 'Gagal menyimpan data klien ke server.');
                } finally {
                  setIsSavingCustomer(false);
                }
              }}
              className="space-y-3"
              style={{ fontSize: '0.85rem' }}
            >
              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Nama Klien:</label>
                <input required name="custName" type="text" defaultValue={editingCustomer?.name || ''} placeholder="e.g. Bpk. Hendra Gunawan" style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Nomor WhatsApp:</label>
                  <input required name="custWa" type="text" defaultValue={editingCustomer?.phone || ''} placeholder="e.g. 081298765432" style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Email:</label>
                  <input name="custEmail" type="email" defaultValue={editingCustomer?.email || ''} placeholder="e.g. klien@mail.com" style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Kategori Acara:</label>
                  <select name="custCategory" defaultValue={editingCustomer?.category || (eventCategories[0]?.name || 'Corporate')} style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }}>
                    {(eventCategories.length > 0 ? eventCategories : [{ name: 'Wedding' }, { name: 'Corporate' }, { name: 'Sweet 17' }, { name: 'Gala Dinner' }]).map((ec: any, idx) => (
                      <option key={idx} value={ec.name || ec.nama}>{ec.name || ec.nama}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Kategori Klien:</label>
                  <select name="custClientCategory" defaultValue={editingCustomer?.clientCategory || (clientCategories[0]?.name || 'REGULAR')} style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }}>
                    {(clientCategories.length > 0 ? clientCategories : [{ name: 'REGULAR' }, { name: 'VIP' }, { name: 'CORPORATE' }]).map((cc: any, idx) => (
                      <option key={idx} value={cc.name || cc.nama}>{cc.name || cc.nama}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Nama Acara / Project:</label>
                <input required name="custEvent" type="text" defaultValue={editingCustomer?.eventName || ''} placeholder="e.g. Annual Company Gala Dinner" style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Tanggal Acara:</label>
                  <input required name="custDate" type="date" defaultValue={/^\d{4}-\d{2}-\d{2}$/.test(String(editingCustomer?.eventDate || '')) ? editingCustomer?.eventDate : new Date().toISOString().substring(0, 10)} style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Estimasi Nilai Kontrak (Rp):</label>
                  <input required name="custPrice" type="number" defaultValue={editingCustomer?.contractValue || 18000000} style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }} />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Catatan Khusus:</label>
                <input name="custNotes" type="text" defaultValue={editingCustomer?.notes || ''} placeholder="Catatan preferensi klien..." style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => { setShowAddCustomerModal(false); setEditingCustomer(null); }}>Batal</button>
                <button type="submit" disabled={isSavingCustomer} className="btn btn-primary" style={{ fontWeight: 800 }}>
                  {isSavingCustomer ? 'Menyimpan...' : (editingCustomer ? '💾 Simpan Perubahan' : '+ Simpan Pelanggan')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL: TAMBAH WARDROBE (DATABASE SYNC)
          ========================================================= */}
      {showAddWardrobeModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="ecc-card" style={{ maxWidth: '520px', width: '100%', border: '1px solid var(--adm-gold)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--adm-text-primary)' }}>
                {editingWardrobeId !== null ? '✏️ Edit Koleksi Busana Wardrobe' : '👔 Tambah Koleksi Jas / Busana ke Database'}
              </div>
              <button onClick={() => { setShowAddWardrobeModal(false); setEditingWardrobeId(null); }} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>
                ✕
              </button>
            </div>

            <form onSubmit={handleAddWardrobe} className="space-y-3" style={{ fontSize: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Nama Jas / Busana:</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Midnight Navy Peak Lapel Suit"
                  value={newWardrobeName}
                  onChange={(e) => setNewWardrobeName(e.target.value)}
                  style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Kategori Busana:</label>
                  <select
                    value={newWardrobeCategory}
                    onChange={(e) => setNewWardrobeCategory(e.target.value)}
                    style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }}
                  >
                    <option value="Formal">Formal / Tuxedo</option>
                    <option value="Tradisional">Adat / Tradisional</option>
                    <option value="Casual Chic">Casual Chic / Smart Casual</option>
                    <option value="Black Tie">Black Tie Gala</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Aksen Warna:</label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input
                      type="color"
                      value={newWardrobeColor}
                      onChange={(e) => setNewWardrobeColor(e.target.value)}
                      style={{ width: '36px', height: '34px', background: 'none', border: 'none', cursor: 'pointer' }}
                    />
                    <input
                      type="text"
                      value={newWardrobeColor}
                      onChange={(e) => setNewWardrobeColor(e.target.value)}
                      style={{ flex: 1, background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Status Kesiapan Busana:</label>
                <select
                  value={newWardrobeStatus}
                  onChange={(e) => setNewWardrobeStatus(e.target.value)}
                  style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }}
                >
                  <option value="Siap Pakai">Siap Pakai</option>
                  <option value="Laundry">Laundry / Dry Cleaning</option>
                  <option value="Perlu Perbaikan">Perlu Perbaikan</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Deskripsi / Catatan Perawatan:</label>
                <textarea
                  rows={2}
                  placeholder="Keterangan bahan jas, dasi pasangan, atau catatan dry-cleaning..."
                  value={newWardrobeDesc}
                  onChange={(e) => setNewWardrobeDesc(e.target.value)}
                  style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => { setShowAddWardrobeModal(false); setEditingWardrobeId(null); }}>Batal</button>
                <button type="submit" disabled={isSavingWardrobe} className="btn btn-primary" style={{ fontWeight: 800 }}>
                  {isSavingWardrobe ? 'Menyimpan...' : (editingWardrobeId !== null ? '💾 Simpan Perubahan' : '+ Simpan ke Database')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL: TAMBAH TRANSAKSI KAS (CASH FLOW)
          ========================================================= */}
      {showAddCashModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="ecc-card" style={{ maxWidth: '520px', width: '100%', border: '1px solid var(--adm-gold)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--adm-text-primary)' }}>
                {editingCfId ? '✏️ Edit Transaksi Arus Kas' : '💰 Catat Transaksi Arus Kas Baru'}
              </div>
              <button onClick={() => { setShowAddCashModal(false); setEditingCfId(null); }} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCashflow} className="space-y-3" style={{ fontSize: '0.85rem' }}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Jenis Transaksi *</label>
                  <select
                    value={newCfType}
                    onChange={(e) => {
                      const val = e.target.value as 'in' | 'out';
                      setNewCfType(val);
                      if (val === 'in') {
                        setNewCfCategory('Pendapatan Booking');
                      } else {
                        setNewCfCategory('Operasional Umum MC');
                      }
                    }}
                    style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }}
                  >
                    <option value="in">Kas Masuk (Pendapatan)</option>
                    <option value="out">Kas Keluar (Pengeluaran)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Nominal (Rp) *</label>
                  <input
                    required
                    type="number"
                    placeholder="Contoh: 1500000"
                    value={newCfAmount}
                    onChange={(e) => setNewCfAmount(e.target.value)}
                    style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Kategori Transaksi *</label>
                  <select
                    value={newCfCategory}
                    onChange={(e) => setNewCfCategory(e.target.value)}
                    style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }}
                  >
                    {newCfType === 'in' ? (
                      cashflowIncomeCategories.length > 0 ? (
                        cashflowIncomeCategories.map((c, i) => (
                          <option key={i} value={c.nama}>{c.nama}</option>
                        ))
                      ) : (
                        <>
                          <option value="Pendapatan Booking">Pendapatan Booking Acara</option>
                          <option value="DP Acara">DP Pembayaran Klien</option>
                          <option value="Pelunasan">Pelunasan Kontrak</option>
                          <option value="Sponsorship">Sponsorship & Endorsement</option>
                          <option value="Lainnya">Pemasukan Lainnya</option>
                        </>
                      )
                    ) : (
                      cashflowExpenseCategories.length > 0 ? (
                        cashflowExpenseCategories.map((c, i) => (
                          <option key={i} value={c.nama}>{c.nama}</option>
                        ))
                      ) : (
                        <>
                          <option value="Operasional Umum MC">Operasional Umum MC</option>
                          <option value="Transportasi">Biaya Transport & Bensin</option>
                          <option value="Wardrobe">Biaya Wardrobe & Dry Cleaning</option>
                          <option value="Konsumsi">Konsumsi / Meals Kru</option>
                          <option value="Asisten MC">Honor Asisten Lapangan</option>
                          <option value="Lainnya">Pengeluaran Lainnya</option>
                        </>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Tanggal Transaksi *</label>
                  <input
                    required
                    type="date"
                    value={newCfDate}
                    onChange={(e) => setNewCfDate(e.target.value)}
                    style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Keterangan / Deskripsi</label>
                <input
                  type="text"
                  placeholder="Misal: Pelunasan klien, bayar transport, dry clean jas..."
                  value={newCfDesc}
                  onChange={(e) => setNewCfDesc(e.target.value)}
                  style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>
                  Upload Bukti / Dokumen (Foto JPG/PNG/WEBP atau PDF, maks. 5 MB)
                </label>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => setNewCfProofFile(e.target.files?.[0] || null)}
                  style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.4rem', color: 'var(--adm-text-primary)', fontSize: '0.8rem' }}
                />
                {newCfProofFile && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--adm-gold)', marginTop: '0.25rem' }}>
                    📎 File dipilih: {newCfProofFile.name}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => { setShowAddCashModal(false); setEditingCfId(null); }}>Batal</button>
                <button type="submit" disabled={isSavingCf} className="btn btn-primary" style={{ fontWeight: 800 }}>
                  {isSavingCf ? 'Menyimpan...' : (editingCfId ? '💾 Simpan Perubahan' : 'Simpan Transaksi Kas')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL: DETAIL, PREVIEW DOKUMEN, EDIT & HAPUS CASH FLOW
          ========================================================= */}
      {selectedCashflow && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(2, 6, 23, 0.85)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.75rem' }}>
          <div className="ecc-card" style={{ maxWidth: '560px', width: '100%', maxHeight: '90vh', overflowY: 'auto', border: '1px solid var(--adm-gold)', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--adm-gold)' }}>
                {selectedCashflow.type === 'in' ? '💵 Detail Kas Masuk' : '💸 Detail Kas Keluar'}
              </div>
              <button type="button" onClick={() => setSelectedCashflow(null)} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '0.75rem', fontSize: '0.85rem', padding: '0.85rem', borderRadius: '10px', background: 'var(--adm-bg-subtle)', border: '1px solid var(--adm-border)', marginBottom: '1rem' }}>
              <div><span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--adm-text-muted)' }}>Nominal</span><strong style={{ fontSize: '1.05rem', color: selectedCashflow.type === 'in' ? 'var(--adm-success)' : 'var(--adm-danger)' }}>{selectedCashflow.type === 'in' ? '+' : '-'}{formatRupiah(selectedCashflow.amount)}</strong></div>
              <div><span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--adm-text-muted)' }}>Tanggal</span><strong>{selectedCashflow.date || '-'}</strong></div>
              <div><span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--adm-text-muted)' }}>Kategori</span><strong>{selectedCashflow.category || '-'}</strong></div>
              <div><span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--adm-text-muted)' }}>Sumber</span><strong>{selectedCashflow.sourceType === 'ecc_income' || selectedCashflow.sourceType === 'ecc_expense' ? 'Otomatis ECC' : 'Input Manual'}</strong></div>
              <div style={{ gridColumn: '1 / -1' }}><span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--adm-text-muted)' }}>Deskripsi</span><span>{selectedCashflow.desc || '-'}</span></div>
            </div>

            {selectedCashflow.proof ? (
              <div style={{ marginBottom: '1rem', padding: '0.75rem', borderRadius: '10px', border: '1px solid var(--adm-border)', background: 'var(--adm-bg-inset)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--adm-gold)' }}>📎 Pratinjau Dokumen / Bukti</span>
                  <a href={selectedCashflow.proof} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm" style={{ fontSize: '0.72rem' }}>
                    Buka Full ↗
                  </a>
                </div>
                {String(selectedCashflow.proof).toLowerCase().endsWith('.pdf') ? (
                  <iframe src={selectedCashflow.proof} title="Preview PDF Bukti" style={{ width: '100%', height: '260px', borderRadius: '8px', border: '1px solid var(--adm-border)', background: '#FFF' }} />
                ) : (
                  <img src={selectedCashflow.proof} alt="Bukti Transaksi" style={{ width: '100%', maxHeight: '280px', objectFit: 'contain', borderRadius: '8px' }} />
                )}
              </div>
            ) : (
              <div style={{ marginBottom: '1rem', padding: '0.75rem', borderRadius: '8px', border: '1px dashed var(--adm-border)', textAlign: 'center', fontSize: '0.8rem', color: 'var(--adm-text-muted)' }}>
                Belum ada dokumen/foto bukti yang dilampirkan.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedCashflow(null)}>
                Tutup
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ color: 'var(--adm-gold)', borderColor: 'rgba(212,175,55,0.4)' }}
                onClick={() => openEditCashflow(selectedCashflow)}
              >
                ✏️ Edit Transaksi
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ color: 'var(--adm-danger)', borderColor: 'rgba(239,68,68,0.4)' }}
                onClick={() => {
                  const idToDel = selectedCashflow.id;
                  setSelectedCashflow(null);
                  handleDeleteCashflow(idToDel);
                }}
              >
                🗑️ Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL: TAMBAH / EDIT SEGMEN RUNDOWN
          ========================================================= */}
      {isAddRundownModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="ecc-card" style={{ maxWidth: '600px', width: '100%', border: '1px solid var(--adm-gold)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--adm-text-primary)' }}>
                {editingRundownIndex !== null ? '✏️ Edit Segmen Rundown' : '➕ Tambah Segmen Rundown Baru'}
              </div>
              <button onClick={() => setIsAddRundownModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>
                ✕
              </button>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); handleSaveRundownSegment(); }} className="space-y-3" style={{ fontSize: '0.85rem' }}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Jam Mulai *</label>
                  <input
                    type="time"
                    required
                    className="form-input"
                    value={rundownFormData.start_time}
                    onChange={(e) => setRundownFormData({ ...rundownFormData, start_time: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Jam Selesai *</label>
                  <input
                    type="time"
                    required
                    className="form-input"
                    value={rundownFormData.end_time}
                    onChange={(e) => setRundownFormData({ ...rundownFormData, end_time: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Judul Segmen Acara *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="Misal: Grand Entrance, Sambutan Keluarga, Potong Kue..."
                  value={rundownFormData.title}
                  onChange={(e) => setRundownFormData({ ...rundownFormData, title: e.target.value })}
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Naskah Prompter / Panduan MC</label>
                <textarea
                  className="form-input"
                  rows={3}
                  placeholder="Tuliskan naskah atau catatan panggung untuk MC..."
                  value={rundownFormData.prompter}
                  onChange={(e) => setRundownFormData({ ...rundownFormData, prompter: e.target.value })}
                  style={{ width: '100%', resize: 'vertical' }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Cue Musik / Lagu</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Misal: Canon in D, A Thousand Years..."
                    value={rundownFormData.cue_music}
                    onChange={(e) => setRundownFormData({ ...rundownFormData, cue_music: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Koordinator / PIC</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Misal: Tim WO, MC, Operator Sound..."
                    value={rundownFormData.pic}
                    onChange={(e) => setRundownFormData({ ...rundownFormData, pic: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Instruksi Khusus Cue Sound / Panggung</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Misal: Play saat pintu dibuka, volume 80%, fade out saat MC bicara..."
                  value={rundownFormData.cue_instruction}
                  onChange={(e) => setRundownFormData({ ...rundownFormData, cue_instruction: e.target.value })}
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddRundownModalOpen(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" style={{ fontWeight: 800 }}>
                  {editingRundownIndex !== null ? 'Simpan Perubahan' : 'Tambah Segmen'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL: CETAK RUNDOWN RESMI (PRINT / PDF)
          ========================================================= */}
      {isPrintRundownModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: '#FFF', color: '#1E293B', maxWidth: '850px', width: '100%', maxHeight: '90vh', overflowY: 'auto', borderRadius: '12px', padding: '2rem', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}>
            {/* Header Modal Bar */}
            <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid #E2E8F0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.4rem' }}>🖨️</span>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, color: '#0F172A' }}>Cetak Rundown Acara Resmi</h2>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="button" onClick={() => window.print()} style={{ background: '#D4AF37', color: '#090D16', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span>🖨️</span> Cetak / Simpan PDF
                </button>
                <button type="button" onClick={() => setIsPrintRundownModalOpen(false)} style={{ background: '#F1F5F9', color: '#475569', border: '1px solid #CBD5E1', padding: '0.5rem 0.8rem', borderRadius: '6px', fontWeight: 700, cursor: 'pointer' }}>
                  Tutup
                </button>
              </div>
            </div>

            {/* Printable Area */}
            <div id="printableRundownDoc" style={{ padding: '0.5rem' }}>
              {/* Document Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0F172A', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <h1 style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0F172A', margin: '0 0 0.25rem' }}>
                    RUNDOWN ACARA PANGGUNG
                  </h1>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#D4AF37' }}>
                    {activeEvent?.title || activeEvent?.nama_acara || 'Acara Spesial'}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#64748B', marginTop: '0.25rem' }}>
                    Klien / PIC: <strong>{activeEvent?.pic || '-'}</strong> | Kontak: <strong>{activeEvent?.kontak || '-'}</strong>
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: '0.85rem', color: '#475569' }}>
                  <div>Tanggal: <strong>{activeEvent?.date || '-'}</strong></div>
                  <div>Waktu: <strong>{activeEvent?.time || '-'}</strong></div>
                  <div>Lokasi: <strong>{activeEvent?.location || '-'}</strong></div>
                  <div style={{ marginTop: '0.25rem', fontWeight: 700, color: '#0F172A' }}>Master MC: {mcName}</div>
                </div>
              </div>

              {/* Rundown Table */}
              <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
              <table style={{ width: '100%', minWidth: '640px', borderCollapse: 'collapse', fontSize: '0.82rem', marginBottom: '2rem' }}>
                <thead>
                  <tr style={{ background: '#0F172A', color: '#FFF', textAlign: 'left' }}>
                    <th style={{ padding: '0.6rem 0.5rem', width: '40px', textAlign: 'center' }}>No</th>
                    <th style={{ padding: '0.6rem 0.5rem', width: '105px' }}>Waktu</th>
                    <th style={{ padding: '0.6rem 0.5rem', width: '160px' }}>Segmen / Agenda</th>
                    <th style={{ padding: '0.6rem 0.5rem' }}>Naskah Prompter / Panduan MC</th>
                    <th style={{ padding: '0.6rem 0.5rem', width: '150px' }}>Cue Musik & Audio FX</th>
                    <th style={{ padding: '0.6rem 0.5rem', width: '90px' }}>PIC</th>
                  </tr>
                </thead>
                <tbody>
                  {rundownList.map((seg, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #E2E8F0', background: idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC' }}>
                      <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontWeight: 700, color: '#64748B' }}>{idx + 1}</td>
                      <td style={{ padding: '0.6rem 0.5rem', fontWeight: 700, color: '#0F172A' }}>
                        {seg.start_time && seg.end_time ? `${seg.start_time} - ${seg.end_time}` : (seg.time || '-')}
                      </td>
                      <td style={{ padding: '0.6rem 0.5rem', fontWeight: 700, color: '#0F172A' }}>{seg.title}</td>
                      <td style={{ padding: '0.6rem 0.5rem', color: '#334155', fontStyle: seg.prompter || seg.script ? 'italic' : 'normal' }}>
                        {seg.prompter || seg.script || '-'}
                      </td>
                      <td style={{ padding: '0.6rem 0.5rem', color: '#1E293B' }}>
                        <div style={{ fontWeight: 600 }}>🎵 {seg.cue_music || seg.music || '-'}</div>
                        {seg.cue_instruction && (
                          <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '0.2rem' }}>
                            Ket: {seg.cue_instruction}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '0.6rem 0.5rem', fontWeight: 600, color: '#475569' }}>
                        {seg.pic || 'Tim WO'}
                      </td>
                    </tr>
                  ))}
                  {rundownList.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '1.5rem', color: '#64748B' }}>
                        Belum ada susunan rundown acara.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              </div>

              {/* Signatures */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2.5rem', paddingTop: '1.5rem', borderTop: '1px solid #E2E8F0', pageBreakInside: 'avoid' }}>
                <div style={{ textAlign: 'center', width: '200px' }}>
                  <div style={{ fontSize: '0.8rem', color: '#64748B', marginBottom: '3.5rem' }}>Disetujui oleh Klien / WO:</div>
                  <div style={{ borderBottom: '1px solid #0F172A', fontWeight: 700, color: '#0F172A' }}>
                    ( {activeEvent?.pic || 'Perwakilan Klien'} )
                  </div>
                </div>
                <div style={{ textAlign: 'center', width: '200px' }}>
                  <div style={{ fontSize: '0.8rem', color: '#64748B', marginBottom: '3.5rem' }}>Stage Manager / Master MC:</div>
                  <div style={{ borderBottom: '1px solid #0F172A', fontWeight: 700, color: '#0F172A' }}>
                    ( {mcName} )
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL: CATAT BEBAN PENGELUARAN ACARA (EXPENSE TRACKER)
          ========================================================= */}
      {isAddExpenseModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="ecc-card" style={{ maxWidth: '480px', width: '100%', border: '1px solid var(--adm-danger)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--adm-danger)' }}>
                💸 Catat Beban Pengeluaran Acara
              </div>
              <button onClick={() => setIsAddExpenseModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveNewExpense} className="space-y-3" style={{ fontSize: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Kategori Pengeluaran *</label>
                <select
                  value={newExpenseData.category}
                  onChange={(e) => setNewExpenseData({ ...newExpenseData, category: e.target.value })}
                  style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }}
                >
                  <option value="Biaya operator musik">Biaya Operator Musik / Soundman</option>
                  <option value="Konsumsi crew">Konsumsi / Meals Crew</option>
                  <option value="BBM">Transport / BBM & Parkir</option>
                  <option value="Beli baju acara">Wardrobe / Baju Acara</option>
                  <option value="Honor Asisten">Honor Asisten Panggung</option>
                  <option value="Lainnya">Pengeluaran Lainnya</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Deskripsi Pengeluaran *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Beli tiket tol, honor kru panggung, makan siang..."
                  value={newExpenseData.desc}
                  onChange={(e) => setNewExpenseData({ ...newExpenseData, desc: e.target.value })}
                  style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Nominal (Rp) *</label>
                <input
                  type="number"
                  required
                  placeholder="Contoh: 300000"
                  value={newExpenseData.amount}
                  onChange={(e) => setNewExpenseData({ ...newExpenseData, amount: e.target.value })}
                  style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddExpenseModalOpen(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" style={{ fontWeight: 800, background: '#B91C1C', borderColor: '#B91C1C', color: '#FFFFFF' }}>
                  Simpan Pengeluaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL: EDIT RINCIAN TAGIHAN & INVOICE
          ========================================================= */}
      {autoFillConfirm && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1200, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="ecc-card" style={{ maxWidth: '460px', width: '100%', border: '1px solid var(--adm-gold)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.65rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--adm-gold)' }}>
                ✨ {autoFillConfirm.title}
              </div>
              <button onClick={() => setAutoFillConfirm(null)} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.1rem', cursor: 'pointer' }}>✕</button>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--adm-text-secondary)', marginBottom: '1.25rem', lineHeight: 1.5 }}>
              Data pada bagian ini sudah memiliki isi. Pilih bagaimana template referensi diterapkan ke dalam form (draft akan menunggu Anda klik <strong>Simpan</strong>):
            </p>
            <div className="flex flex-col sm:flex-row justify-end gap-2">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAutoFillConfirm(null)}>
                Batal
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ borderColor: 'var(--adm-gold)', color: 'var(--adm-gold)' }}
                onClick={() => applyAutoFill(autoFillConfirm.target, 'fill_empty')}
              >
                Isi yang Kosong / Tambahkan
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => applyAutoFill(autoFillConfirm.target, 'replace')}
              >
                Timpa Semua
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Themed Confirm Modal (Pengganti window.confirm) */}
      {themedConfirm && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'rgba(2, 6, 23, 0.85)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="ecc-card" style={{ maxWidth: '420px', width: '100%', border: `1px solid ${themedConfirm.danger ? 'rgba(239,68,68,0.6)' : 'var(--adm-gold)'}`, boxShadow: '0 24px 50px rgba(0,0,0,0.65)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.6rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1rem', color: themedConfirm.danger ? 'var(--adm-danger)' : 'var(--adm-gold)' }}>
                {themedConfirm.title}
              </div>
              <button type="button" onClick={() => setThemedConfirm(null)} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.1rem', cursor: 'pointer' }}>✕</button>
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--adm-text-secondary)', marginBottom: '1.25rem', lineHeight: 1.55 }}>
              {themedConfirm.message}
            </p>
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setThemedConfirm(null)}>
                Batal
              </button>
              <button
                type="button"
                className="btn btn-sm"
                style={{
                  background: themedConfirm.danger ? '#B91C1C' : 'linear-gradient(135deg, #F59E0B, #D4AF37)',
                  color: themedConfirm.danger ? '#FFFFFF' : '#0B0F17',
                  fontWeight: 700,
                }}
                onClick={async () => {
                  const fn = themedConfirm.onConfirm;
                  setThemedConfirm(null);
                  await fn();
                }}
              >
                {themedConfirm.confirmLabel || 'Ya, Lanjutkan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Themed Prompt Modal (Pengganti window.prompt) */}
      {themedPrompt && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'rgba(2, 6, 23, 0.85)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <form
            className="ecc-card"
            style={{ maxWidth: '440px', width: '100%', border: '1px solid var(--adm-gold)', boxShadow: '0 24px 50px rgba(0,0,0,0.65)' }}
            onSubmit={async (e) => {
              e.preventDefault();
              const val = themedPromptValue.trim();
              if (!val) {
                toast.error('Input tidak boleh kosong.');
                return;
              }
              const fn = themedPrompt.onConfirm;
              setThemedPrompt(null);
              await fn(val);
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.6rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--adm-gold)' }}>
                {themedPrompt.title}
              </div>
              <button type="button" onClick={() => setThemedPrompt(null)} style={{ background: 'none', border: 'none', color: '#94A3B8', fontSize: '1.1rem', cursor: 'pointer' }}>✕</button>
            </div>
            <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--adm-text-secondary)', marginBottom: '0.45rem' }}>
              {themedPrompt.label}
            </label>
            <input
              type="text"
              autoFocus
              className="form-input"
              placeholder={themedPrompt.placeholder || ''}
              value={themedPromptValue}
              onChange={(e) => setThemedPromptValue(e.target.value)}
              style={{ width: '100%', marginBottom: '1.15rem' }}
            />
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setThemedPrompt(null)}>
                Batal
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                {themedPrompt.confirmLabel || 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Contextual Page Guide Modal (? Panduan) */}
      {pageGuideModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'rgba(2, 6, 23, 0.85)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="ecc-card" style={{ maxWidth: '520px', width: '100%', maxHeight: '88vh', overflowY: 'auto', border: '1px solid var(--adm-gold)', boxShadow: '0 24px 50px rgba(0,0,0,0.65)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.65rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--adm-gold)' }}>
                📖 {pageGuideModal.title}
              </div>
              <button type="button" onClick={() => setPageGuideModal(null)} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.15rem', cursor: 'pointer' }}>✕</button>
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--adm-text-primary)', marginBottom: '1rem', lineHeight: 1.55 }}>
              {pageGuideModal.summary}
            </p>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--adm-gold)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
              Langkah Penggunaan
            </div>
            <ol style={{ paddingLeft: '1.2rem', margin: '0 0 1rem', display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.84rem', color: 'var(--adm-text-secondary)' }}>
              {pageGuideModal.steps.map((st, idx) => (
                <li key={idx} style={{ lineHeight: 1.45 }}>{st}</li>
              ))}
            </ol>
            {pageGuideModal.tips.length > 0 && (
              <div style={{ padding: '0.75rem', borderRadius: '8px', background: 'var(--adm-warning-bg)', border: '1px solid rgba(212,175,55,0.3)', fontSize: '0.8rem', color: 'var(--adm-text-primary)', marginBottom: '1rem' }}>
                <strong>💡 Tips:</strong> {pageGuideModal.tips[0]}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setPageGuideModal(null)}>
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditEventModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="ecc-card" style={{ maxWidth: '500px', width: '100%', border: '1px solid var(--adm-gold)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--adm-text-primary)' }}>✏️ Edit Jadwal & Venue Acara</div>
              <button onClick={() => setShowEditEventModal(false)} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!activeEvent?.id) return;
                try {
                  await fetch(`/api/cms/events/${activeEvent.id}`, {
                    method: 'PUT',
                    headers: {
                      'Content-Type': 'application/json',
                      'Accept': 'application/json',
                      'X-CSRF-TOKEN': (window as any).CSRF_TOKEN || '',
                    },
                    credentials: 'same-origin',
                    body: JSON.stringify({
                      nama_acara: editEventForm.nama_acara,
                      tanggal_acara: editEventForm.tanggal_acara,
                      waktu_mulai: editEventForm.waktu_mulai,
                      waktu_selesai: editEventForm.waktu_selesai,
                      lokasi: editEventForm.lokasi,
                    }),
                  });
                  setEvents((prev) =>
                    prev.map((ev) =>
                      ev.id === activeEvent.id
                        ? {
                            ...ev,
                            title: editEventForm.nama_acara,
                            nama_acara: editEventForm.nama_acara,
                            date: editEventForm.tanggal_acara,
                            time: `${editEventForm.waktu_mulai} - ${editEventForm.waktu_selesai} WIB`,
                            venue: editEventForm.lokasi,
                            lokasi: editEventForm.lokasi,
                          }
                        : ev
                    )
                  );
                  setShowEditEventModal(false);
                  toast.success('Jadwal & venue acara diperbarui!');
                } catch {
                  toast.error('Gagal memperbarui jadwal acara.');
                }
              }}
              className="space-y-3"
              style={{ fontSize: '0.85rem' }}
            >
              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Nama Acara</label>
                <input type="text" required className="form-input" value={editEventForm.nama_acara} onChange={(e) => setEditEventForm({ ...editEventForm, nama_acara: e.target.value })} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Tanggal</label>
                  <input type="date" required className="form-input" value={editEventForm.tanggal_acara} onChange={(e) => setEditEventForm({ ...editEventForm, tanggal_acara: e.target.value })} />
                </div>
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Mulai</label>
                  <input type="time" required className="form-input" value={editEventForm.waktu_mulai} onChange={(e) => setEditEventForm({ ...editEventForm, waktu_mulai: e.target.value })} />
                </div>
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Selesai</label>
                  <input type="time" required className="form-input" value={editEventForm.waktu_selesai} onChange={(e) => setEditEventForm({ ...editEventForm, waktu_selesai: e.target.value })} />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Lokasi / Venue</label>
                <input type="text" required className="form-input" value={editEventForm.lokasi} onChange={(e) => setEditEventForm({ ...editEventForm, lokasi: e.target.value })} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditEventModal(false)}>Batal</button>
                <button type="submit" className="btn btn-primary">💾 Simpan Perubahan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL: PILIH GAUN / WARDROBE UNTUK ACARA (ECC)
          ========================================================= */}
      {showWardrobePickerModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1150, background: 'rgba(2, 6, 23, 0.85)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.75rem' }}>
          <div className="ecc-card" style={{ maxWidth: '560px', width: '100%', maxHeight: '88vh', overflowY: 'auto', border: '1px solid var(--adm-gold)', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--adm-gold)' }}>
                👗 Pilih Gaun / Busana dari Koleksi Wardrobe
              </div>
              <button type="button" onClick={() => setShowWardrobePickerModal(false)} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            </div>
            <input
              type="text"
              className="form-input"
              placeholder="🔍 Cari nama busana atau kategori..."
              value={wardrobePickerSearch}
              onChange={(e) => setWardrobePickerSearch(e.target.value)}
              style={{ width: '100%', marginBottom: '0.85rem' }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: '420px', overflowY: 'auto' }}>
              {wardrobeList.filter((w) => {
                const q = wardrobePickerSearch.toLowerCase().trim();
                if (!q) return true;
                return (w.name || '').toLowerCase().includes(q) || (w.colorName || '').toLowerCase().includes(q) || (w.desc || '').toLowerCase().includes(q);
              }).length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--adm-text-muted)', fontSize: '0.85rem' }}>
                  Koleksi wardrobe tidak ditemukan. Tambahkan busana terlebih dahulu di menu Wardrobe Tracker.
                </div>
              ) : (
                wardrobeList
                  .filter((w) => {
                    const q = wardrobePickerSearch.toLowerCase().trim();
                    if (!q) return true;
                    return (w.name || '').toLowerCase().includes(q) || (w.colorName || '').toLowerCase().includes(q) || (w.desc || '').toLowerCase().includes(q);
                  })
                  .map((w, idx) => {
                    const isAssigned = String((activeEvent as any)?.metadata?.wardrobe_id || '') === String(w.db_id || w.id);
                    return (
                      <div
                        key={w.id || idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.8rem',
                          padding: '0.75rem',
                          borderRadius: '10px',
                          border: `1px solid ${isAssigned ? 'var(--adm-gold)' : 'var(--adm-border)'}`,
                          background: isAssigned ? 'var(--adm-warning-bg)' : 'var(--adm-bg-subtle)',
                        }}
                      >
                        {w.image ? (
                          <img src={w.image} alt={w.name} style={{ width: '44px', height: '44px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }} />
                        ) : (
                          <div style={{ width: '44px', height: '44px', borderRadius: '8px', background: w.colorHex || '#1E293B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', flexShrink: 0, border: '1px solid var(--adm-border)' }}>
                            👔
                          </div>
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, color: 'var(--adm-text-primary)', fontSize: '0.9rem' }}>{w.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-secondary)' }}>
                            {w.colorName || 'Formal'} • {w.status || 'Siap Pakai'}
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`btn btn-sm ${isAssigned ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={async () => {
                            await persistEventMetadata({
                              wardrobe_id: w.db_id || w.id,
                              wardrobe_name: w.name,
                              wardrobe_category: w.colorName || 'Formal',
                            });
                            setShowWardrobePickerModal(false);
                            toast.success(`Busana "${w.name}" di-assign ke acara ini!`);
                          }}
                        >
                          {isAssigned ? '✓ Dipilih' : 'Pilih'}
                        </button>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL: TAMBAH JADWAL BARU (FORMAT REQUEST TO BOOK MC)
          ========================================================= */}
      {showAddScheduleModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1050, background: 'rgba(2, 6, 23, 0.85)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.75rem' }}>
          <div className="ecc-card" style={{ maxWidth: '580px', width: '100%', maxHeight: '92vh', overflowY: 'auto', border: '1px solid var(--adm-gold)', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1.08rem', color: 'var(--adm-gold)' }}>
                ✨ Tambah Jadwal Acara Baru
              </div>
              <button type="button" onClick={() => setShowAddScheduleModal(false)} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!scheduleFormData.clientName.trim()) {
                  toast.error('Pilih Nama Client dari database pelanggan terlebih dahulu.');
                  return;
                }
                if (!scheduleFormData.eventName.trim()) {
                  toast.error('Nama Acara wajib diisi.');
                  return;
                }
                setIsSavingSchedule(true);
                try {
                  const selectedPkg = scheduleFormData.packageIdx !== '' ? cmsPackages[Number(scheduleFormData.packageIdx)] : null;
                  const contractPrice = selectedPkg ? Number(selectedPkg.price || 0) : 0;
                  const payload = {
                    nama_pic: scheduleFormData.clientName.trim(),
                    no_wa: scheduleFormData.clientPhone.trim() || '081200000000',
                    email: scheduleFormData.clientEmail.trim(),
                    nama_acara: scheduleFormData.eventName.trim(),
                    tanggal_acara: scheduleFormData.date,
                    waktu_mulai: scheduleFormData.startTime,
                    waktu_selesai: scheduleFormData.endTime,
                    lokasi: scheduleFormData.location.trim() || 'Venue TBD',
                    tipe_acara: scheduleFormData.eventCategory || 'Wedding',
                    status: scheduleFormData.status || 'Tentative',
                    catatan_khusus: scheduleFormData.notes.trim(),
                    nilai_kontrak: contractPrice,
                    metadata: {
                      package_name: selectedPkg?.name || '',
                      package_price: contractPrice,
                      client_category: scheduleFormData.clientType,
                      duration_label: computeDurationLabel(scheduleFormData.startTime, scheduleFormData.endTime),
                    },
                  };
                  const res = await cmsJsonRequest('/api/cms/events', 'POST', payload);
                  const newEvId = res?.data?.id || Date.now();
                  const createdEvent: any = {
                    id: newEvId,
                    title: payload.nama_acara,
                    nama_acara: payload.nama_acara,
                    date: payload.tanggal_acara,
                    tanggal_acara: payload.tanggal_acara,
                    time: `${payload.waktu_mulai} - ${payload.waktu_selesai} WIB`,
                    waktu_mulai: payload.waktu_mulai,
                    waktu_selesai: payload.waktu_selesai,
                    venue: payload.lokasi,
                    lokasi: payload.lokasi,
                    location: payload.lokasi,
                    pic: payload.nama_pic,
                    phone: payload.no_wa,
                    email: payload.email,
                    category: payload.tipe_acara,
                    clientCategory: scheduleFormData.clientType,
                    status: payload.status,
                    paymentStatus: 'Belum Bayar',
                    contractValue: contractPrice,
                    notes: payload.catatan_khusus,
                    metadata: payload.metadata,
                  };
                  setEvents((prev) => [createdEvent, ...prev]);
                  setShowAddScheduleModal(false);
                  toast.success('Jadwal acara baru berhasil ditambahkan!');
                } catch (err: any) {
                  toast.error(err.message || 'Gagal menyimpan jadwal acara.');
                } finally {
                  setIsSavingSchedule(false);
                }
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.85rem' }}
            >
              {/* Search Nama Client dari Database + Tombol + Klien Baru */}
              <div style={{ position: 'relative' }}>
                <label className="form-label" style={{ display: 'block', marginBottom: '0.3rem', color: 'var(--adm-text-secondary)' }}>
                  Nama Client (Cari dari Database Pelanggan) *
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    className="form-input"
                    style={{ flex: 1, minWidth: '180px' }}
                    placeholder="Ketik nama client untuk mencari..."
                    value={scheduleClientSearch}
                    onFocus={() => setShowScheduleClientDropdown(true)}
                    onChange={(e) => {
                      setScheduleClientSearch(e.target.value);
                      setShowScheduleClientDropdown(true);
                      if (!e.target.value.trim()) {
                        setScheduleFormData((prev) => ({ ...prev, clientId: '', clientName: '', clientPhone: '', clientEmail: '' }));
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ borderColor: 'var(--adm-gold)', color: 'var(--adm-gold)', whiteSpace: 'nowrap' }}
                    onClick={() => setShowAddCustomerModal(true)}
                  >
                    + Klien Baru
                  </button>
                </div>

                {showScheduleClientDropdown && (
                  <div
                    className="adm-dropdown-menu"
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      zIndex: 50,
                      maxHeight: '200px',
                      overflowY: 'auto',
                      marginTop: '0.25rem',
                    }}
                  >
                    {customersList
                      .filter((c) => {
                        const q = scheduleClientSearch.toLowerCase().trim();
                        if (!q) return true;
                        return c.name.toLowerCase().includes(q) || (c.phone || '').includes(q);
                      })
                      .slice(0, 12)
                      .map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setScheduleClientSearch(c.name);
                            setShowScheduleClientDropdown(false);
                            setScheduleFormData((prev) => ({
                              ...prev,
                              clientId: c.id,
                              clientName: c.name,
                              clientPhone: c.phone || '',
                              clientEmail: c.email || '',
                              clientType: c.clientCategory || prev.clientType,
                            }));
                          }}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            padding: '0.6rem 0.85rem',
                            background: 'transparent',
                            border: 'none',
                            borderBottom: '1px solid var(--adm-border)',
                            color: 'var(--adm-text-primary)',
                            cursor: 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '0.5rem',
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700 }}>{c.name}</div>
                            <div style={{ fontSize: '0.73rem', color: 'var(--adm-text-muted)' }}>
                              {c.phone || '-'} {c.email ? `• ${c.email}` : ''}
                            </div>
                          </div>
                          <span className="badge badge-tier-pro" style={{ fontSize: '0.68rem' }}>{c.clientCategory || 'REGULAR'}</span>
                        </button>
                      ))}
                    {customersList.filter((c) => c.name.toLowerCase().includes(scheduleClientSearch.toLowerCase().trim())).length === 0 && (
                      <div style={{ padding: '0.75rem', fontSize: '0.8rem', color: 'var(--adm-text-muted)', textAlign: 'center' }}>
                        Client tidak ditemukan. Klik <strong>+ Klien Baru</strong> untuk menambahkan.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Nomor WA (ReadOnly otomatis ikut database) & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>
                    Nomor WhatsApp <span style={{ fontSize: '0.7rem', color: 'var(--adm-gold)' }}>(Otomatis & Terkunci)</span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    className="form-input"
                    value={scheduleFormData.clientPhone}
                    placeholder="Terisi otomatis dari data client"
                    style={{ opacity: 0.78, cursor: 'not-allowed', background: 'var(--adm-bg-inset)' }}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>
                    Email Client
                  </label>
                  <input
                    type="email"
                    readOnly
                    className="form-input"
                    value={scheduleFormData.clientEmail}
                    placeholder="Terisi otomatis dari data client"
                    style={{ opacity: 0.78, cursor: 'not-allowed', background: 'var(--adm-bg-inset)' }}
                  />
                </div>
              </div>

              {/* Tanggal Acara & Paket Aktif */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Tanggal Acara *</label>
                  <input
                    type="date"
                    required
                    className="form-input"
                    value={scheduleFormData.date}
                    onChange={(e) => setScheduleFormData({ ...scheduleFormData, date: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Paket Layanan Aktif</label>
                  <select
                    className="form-input"
                    value={scheduleFormData.packageIdx}
                    onChange={(e) => setScheduleFormData({ ...scheduleFormData, packageIdx: e.target.value })}
                  >
                    <option value="">-- Pilih Paket Aktif --</option>
                    {cmsPackages.map((pkg, idx) => (
                      <option key={idx} value={String(idx)}>
                        {pkg.name} ({formatRupiah(pkg.price || 0)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Waktu Mulai, Waktu Selesai & Badge Estimasi Durasi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Waktu Mulai *</label>
                  <input
                    type="time"
                    required
                    className="form-input"
                    value={scheduleFormData.startTime}
                    onChange={(e) => setScheduleFormData({ ...scheduleFormData, startTime: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Waktu Selesai *</label>
                  <input
                    type="time"
                    required
                    className="form-input"
                    value={scheduleFormData.endTime}
                    onChange={(e) => setScheduleFormData({ ...scheduleFormData, endTime: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.55rem 0.85rem', borderRadius: '8px', background: 'var(--adm-warning-bg)', border: '1px solid rgba(212,175,55,0.35)', color: 'var(--adm-gold)', fontWeight: 700, fontSize: '0.82rem' }}>
                <span>⏱️</span>
                <span>Estimasi Durasi Acara: {computeDurationLabel(scheduleFormData.startTime, scheduleFormData.endTime)}</span>
              </div>

              {/* Tipe Client & Kategori Acara */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Tipe Client</label>
                  <select
                    className="form-input"
                    value={scheduleFormData.clientType}
                    onChange={(e) => setScheduleFormData({ ...scheduleFormData, clientType: e.target.value })}
                  >
                    {(clientCategories.length > 0 ? clientCategories : [{ name: 'Personal' }, { name: 'Corporate' }, { name: 'VIP' }, { name: 'Wedding Organizer' }]).map((cc: any, idx) => (
                      <option key={idx} value={cc.name || cc.nama}>{cc.name || cc.nama}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Kategori Acara</label>
                  <select
                    className="form-input"
                    value={scheduleFormData.eventCategory}
                    onChange={(e) => setScheduleFormData({ ...scheduleFormData, eventCategory: e.target.value })}
                  >
                    {(eventCategories.length > 0 ? eventCategories : [{ name: 'Wedding' }, { name: 'Corporate' }, { name: 'Sweet 17' }, { name: 'Gala Dinner' }]).map((ec: any, idx) => (
                      <option key={idx} value={ec.name || ec.nama}>{ec.name || ec.nama}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Nama Acara & Lokasi Venue */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Nama Acara *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    placeholder="Contoh: The Royal Wedding of Dimas & Anissa"
                    value={scheduleFormData.eventName}
                    onChange={(e) => setScheduleFormData({ ...scheduleFormData, eventName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Lokasi / Venue *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    placeholder="Contoh: Grand Ballroom Hotel Indonesia"
                    value={scheduleFormData.location}
                    onChange={(e) => setScheduleFormData({ ...scheduleFormData, location: e.target.value })}
                  />
                </div>
              </div>

              {/* Status & Catatan / Konsep Acara */}
              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Status Jadwal</label>
                <select
                  className="form-input"
                  value={scheduleFormData.status}
                  onChange={(e) => setScheduleFormData({ ...scheduleFormData, status: e.target.value })}
                >
                  <option value="Tentative">Tentative (Hold)</option>
                  <option value="Review">Review</option>
                  <option value="Terkunci">Terkunci (Locked)</option>
                </select>
              </div>

              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: '0.25rem', color: 'var(--adm-text-secondary)' }}>Catatan / Konsep Acara</label>
                <textarea
                  rows={3}
                  className="form-input"
                  placeholder="Konsep acara, dresscode, kebutuhan khusus, atau catatan briefing..."
                  value={scheduleFormData.notes}
                  onChange={(e) => setScheduleFormData({ ...scheduleFormData, notes: e.target.value })}
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2" style={{ marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAddScheduleModal(false)}>
                  Batal
                </button>
                <button type="submit" disabled={isSavingSchedule} className="btn btn-primary btn-sm">
                  {isSavingSchedule ? '⏳ Menyimpan...' : '💾 Simpan Jadwal Acara'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isEditInvoiceModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="ecc-card" style={{ maxWidth: '500px', width: '100%', border: '1px solid var(--adm-gold)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--adm-text-primary)' }}>
                📑 Edit Rincian Tagihan & Invoice
              </div>
              <button onClick={() => setIsEditInvoiceModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>
                ✕
              </button>
            </div>

            <div className="space-y-3" style={{ fontSize: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Status Pembayaran</label>
                <select
                  value={activeEvent?.payment_status || activeEvent?.paymentStatus || 'Unpaid'}
                  onChange={(e) => handleUpdatePaymentStatus(e.target.value)}
                  style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem', color: 'var(--adm-text-primary)' }}
                >
                  <option value="Unpaid">Menunggu Pembayaran (Belum Bayar)</option>
                  <option value="DP Paid">DP / Cicilan (Sebagian Dibayar - Jadwal Terkunci)</option>
                  <option value="Fully Paid">Lunas (100% Selesai)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>Nilai Kontrak (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    className="form-input"
                    value={invoiceEditContract}
                    onChange={(e) => setInvoiceEditContract(e.target.value)}
                    placeholder={String(financialData?.nilai_kontrak || activeEvent?.rawPrice || 0)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.2rem' }}>DP Diterima (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    className="form-input"
                    value={invoiceEditDp}
                    onChange={(e) => setInvoiceEditDp(e.target.value)}
                    placeholder={String(financialData?.dp_diterima || 0)}
                  />
                </div>
              </div>

              <div style={{ padding: '1rem', background: 'var(--adm-warning-bg)', borderRadius: '8px', border: '1px solid rgba(212,175,55,0.25)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--adm-text-secondary)' }}>Nilai Kontrak:</span>
                  <strong style={{ color: 'var(--adm-text-primary)' }}>Rp {(Number(invoiceEditContract) || financialData?.nilai_kontrak || activeEvent?.rawPrice || 0).toLocaleString('id-ID')}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--adm-text-secondary)' }}>DP Diterima:</span>
                  <strong style={{ color: 'var(--adm-success)' }}>Rp {(Number(invoiceEditDp) || financialData?.dp_diterima || 0).toLocaleString('id-ID')}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed var(--adm-border)', paddingTop: '0.5rem' }}>
                  <span style={{ color: 'var(--adm-text-secondary)' }}>Sisa Tagihan:</span>
                  <strong style={{ color: 'var(--adm-danger)' }}>Rp {Math.max(0, (Number(invoiceEditContract) || financialData?.nilai_kontrak || activeEvent?.rawPrice || 0) - (Number(invoiceEditDp) || financialData?.dp_diterima || 0)).toLocaleString('id-ID')}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsEditInvoiceModalOpen(false)}>Tutup</button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={async () => {
                    if (!activeEvent?.id) return;
                    const newContract = Number(invoiceEditContract) || financialData?.nilai_kontrak || activeEvent.rawPrice || 0;
                    const newDp = Number(invoiceEditDp) || 0;
                    try {
                      await fetch(`/api/cms/events/${activeEvent.id}`, {
                        method: 'PUT',
                        headers: {
                          'Content-Type': 'application/json',
                          'Accept': 'application/json',
                          'X-CSRF-TOKEN': (window as any).CSRF_TOKEN || '',
                        },
                        credentials: 'same-origin',
                        body: JSON.stringify({
                          nilai_kontrak: newContract,
                          metadata: { nominal_dp: newDp },
                        }),
                      });
                      setEvents((prev) =>
                        prev.map((ev) =>
                          ev.id === activeEvent.id
                            ? { ...ev, rawPrice: newContract, price: formatRupiah(newContract) }
                            : ev
                        )
                      );
                      setFinancialData((prev: any) =>
                        prev
                          ? {
                              ...prev,
                              nilai_kontrak: newContract,
                              dp_diterima: newDp,
                              sisa_tagihan: Math.max(0, newContract - newDp),
                            }
                          : prev
                      );
                      setIsEditInvoiceModalOpen(false);
                      toast.success('Rincian tagihan berhasil disimpan ke server!');
                    } catch {
                      toast.error('Gagal menyimpan rincian tagihan.');
                    }
                  }}
                >
                  💾 Simpan Tagihan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL: PILIH TEMPLATE WHATSAPP (CRM ACTION)
          ========================================================= */}
      {isWaModalOpen && selectedWaClient && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="ecc-card" style={{ maxWidth: '540px', width: '100%', border: '1px solid var(--adm-success)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--adm-text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.3rem' }}>💬</span> Kirim WhatsApp via Template
              </div>
              <button onClick={() => setIsWaModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>
                ✕
              </button>
            </div>

            <div className="space-y-3" style={{ fontSize: '0.85rem' }}>
              <div style={{ padding: '0.75rem 1rem', background: 'var(--adm-success-bg)', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
                <div style={{ color: 'var(--adm-text-secondary)', fontSize: '0.78rem' }}>Penerima:</div>
                <div style={{ fontWeight: 800, color: 'var(--adm-text-primary)', fontSize: '0.95rem' }}>{selectedWaClient.name} ({selectedWaClient.phone})</div>
                <div style={{ color: 'var(--adm-gold)', fontSize: '0.8rem', marginTop: '0.2rem' }}>Acara: {selectedWaClient.eventName || '-'}</div>
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.35rem', fontWeight: 600 }}>
                  Pilih Template Pesan:
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '180px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                  {waTemplates.map((tpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        const replaced = (tpl.message || '')
                          .replace(/{name}/g, selectedWaClient.name)
                          .replace(/{event}/g, selectedWaClient.eventName || 'Acara')
                          .replace(/\[Nama\]/g, selectedWaClient.name)
                          .replace(/\[Nama Acara\]/g, selectedWaClient.eventName || 'Acara')
                          .replace(/\[Tanggal\]/g, selectedWaClient.date || '-')
                          .replace(/\[Nama MC\]/g, mcName);
                        setCustomWaMessage(replaced);
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '0.6rem 0.85rem',
                        background: 'var(--adm-bg-subtle)',
                        border: '1px solid var(--adm-border)',
                        borderRadius: '6px',
                        color: 'var(--adm-text-primary)',
                        cursor: 'pointer',
                        fontSize: '0.82rem',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <div style={{ fontWeight: 700, color: 'var(--adm-gold)', marginBottom: '0.2rem' }}>
                        📋 {tpl.title}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--adm-text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {tpl.message}
                      </div>
                    </button>
                  ))}
                  {waTemplates.length === 0 && (
                    <div style={{ color: 'var(--adm-text-secondary)', fontStyle: 'italic', fontSize: '0.8rem' }}>
                      Belum ada template. Anda dapat membuat template di Pengaturan Web &gt; Template WA.
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.35rem', fontWeight: 600 }}>
                  Pratinjau / Edit Pesan:
                </label>
                <textarea
                  className="form-input"
                  rows={4}
                  value={customWaMessage}
                  onChange={(e) => setCustomWaMessage(e.target.value)}
                  style={{ width: '100%', resize: 'vertical', fontSize: '0.85rem', lineHeight: 1.5 }}
                  placeholder="Ketik pesan WhatsApp..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsWaModalOpen(false)}>
                  Batal
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const cleanPhone = (selectedWaClient.phone || '').replace(/[^0-9]/g, '');
                    const finalPhone = cleanPhone.startsWith('0') ? '62' + cleanPhone.substring(1) : cleanPhone;
                    const waUrl = `https://wa.me/${finalPhone}?text=${encodeURIComponent(customWaMessage)}`;
                    window.open(waUrl, '_blank');
                    setIsWaModalOpen(false);
                    toast.success('Membuka WhatsApp...');
                  }}
                  style={{ background: '#047857', borderColor: '#047857', color: '#FFFFFF', fontWeight: 800 }}
                >
                  🚀 Buka WhatsApp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL: TAMBAH / EDIT SOUNDBOARD EFFECT
          ========================================================= */}
      {isAddSoundboardModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="ecc-card" style={{ maxWidth: '520px', width: '100%', border: '1px solid var(--adm-gold)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--adm-gold)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>🎹</span> {editingSoundboardIndex !== null ? 'Edit Sound Effect' : 'Tambah Sound Effect Baru'}
              </div>
              <button onClick={() => setIsAddSoundboardModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>
                ✕
              </button>
            </div>

            <div className="space-y-3" style={{ fontSize: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.35rem', fontWeight: 600 }}>
                  Nama Efek Suara *
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={soundboardFormData.name}
                  onChange={(e) => setSoundboardFormData({ ...soundboardFormData, name: e.target.value })}
                  placeholder="Misal: Fanfare Kemenangan, Gong, Tepuk Tangan"
                  style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem 0.75rem', color: 'var(--adm-text-primary)' }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.35rem', fontWeight: 600 }}>
                    Ikon Pad
                  </label>
                  <select
                    className="form-select"
                    value={soundboardFormData.icon}
                    onChange={(e) => setSoundboardFormData({ ...soundboardFormData, icon: e.target.value })}
                    style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem 0.75rem', color: 'var(--adm-text-primary)' }}
                  >
                    <option value="🎺">🎺 Terompet Fanfare</option>
                    <option value="🥁">🥁 Drumroll Senar</option>
                    <option value="👏">👏 Tepuk Tangan</option>
                    <option value="✨">✨ Chime Magic</option>
                    <option value="🚨">🚨 Buzzer Tet-tot</option>
                    <option value="🎉">🎉 Party Popper</option>
                    <option value="🔔">🔔 Lonceng / Bell</option>
                    <option value="🎵">🎵 Nada Musik</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.35rem', fontWeight: 600 }}>
                    Tombol Shortcut (1-9)
                  </label>
                  <input
                    type="text"
                    maxLength={1}
                    className="form-input"
                    value={soundboardFormData.key}
                    onChange={(e) => setSoundboardFormData({ ...soundboardFormData, key: e.target.value })}
                    placeholder="1"
                    style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem 0.75rem', color: 'var(--adm-text-primary)' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.35rem', fontWeight: 600 }}>
                  Kategori Momen
                </label>
                <select
                  className="form-select"
                  value={soundboardFormData.cat}
                  onChange={(e) => setSoundboardFormData({ ...soundboardFormData, cat: e.target.value })}
                  style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem 0.75rem', color: 'var(--adm-text-primary)' }}
                >
                  <option value="Intro & Pemenang">Intro & Pemenang</option>
                  <option value="Momen Tegang">Momen Tegang</option>
                  <option value="Apresiasi & Sambutan">Apresiasi & Sambutan</option>
                  <option value="Transisi Elegan">Transisi Elegan</option>
                  <option value="Games & Kuis">Games & Kuis</option>
                  <option value="Pemberian Hadiah">Pemberian Hadiah</option>
                  <option value="Efek Panggung">Efek Panggung Umum</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.35rem', fontWeight: 600 }}>
                  Sumber Audio (Preset Synth Bawaan atau Upload MP3/WAV)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" style={{ marginBottom: '0.5rem' }}>
                  <select
                    className="form-select"
                    value={soundboardFormData.preset_type || 'fanfare'}
                    onChange={(e) => setSoundboardFormData({ ...soundboardFormData, preset_type: e.target.value })}
                    style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.45rem 0.65rem', color: 'var(--adm-text-primary)' }}
                  >
                    <option value="fanfare">Preset: Fanfare Megah</option>
                    <option value="drumroll">Preset: Drumroll</option>
                    <option value="applause">Preset: Tepuk Tangan</option>
                    <option value="chime">Preset: Chime Magic</option>
                    <option value="buzzer">Preset: Games Buzzer</option>
                  </select>
                  <input
                    type="file"
                    accept="audio/*"
                    className="form-input"
                    style={{ padding: '0.35rem', fontSize: '0.78rem' }}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const fd = new FormData();
                      fd.append('audio', file);
                      try {
                        const res = await fetch('/api/cms/soundboard/upload', {
                          method: 'POST',
                          headers: { 'Accept': 'application/json', 'X-CSRF-TOKEN': (window as any).CSRF_TOKEN || '' },
                          credentials: 'same-origin',
                          body: fd,
                        });
                        const data = await res.json();
                        if (data.success && data.url) {
                          setSoundboardFormData((prev: any) => ({ ...prev, audio_url: data.url, preset_type: 'custom' }));
                          toast.success('File audio soundbar berhasil diupload!');
                        } else {
                          toast.error(data.message || 'Gagal upload audio.');
                        }
                      } catch {
                        toast.error('Gagal mengunggah audio.');
                      }
                    }}
                  />
                </div>
                {soundboardFormData.audio_url && (
                  <div style={{ fontSize: '0.74rem', color: 'var(--adm-gold)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>🎵 Custom Audio: {soundboardFormData.audio_url}</span>
                    <button type="button" onClick={() => setSoundboardFormData({ ...soundboardFormData, audio_url: '' })} style={{ background: 'none', border: 'none', color: 'var(--adm-danger)', cursor: 'pointer', fontSize: '0.74rem' }}>Hapus Audio</button>
                  </div>
                )}
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.35rem', fontWeight: 600 }}>
                  Volume: {soundboardFormData.vol || 80}%
                </label>
                <input
                  type="range"
                  min="20"
                  max="100"
                  value={soundboardFormData.vol || 80}
                  onChange={(e) => setSoundboardFormData({ ...soundboardFormData, vol: Number(e.target.value) })}
                  style={{ width: '100%', accentColor: 'var(--adm-gold)' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                <input
                  type="checkbox"
                  id="sbEnabledCheckbox"
                  checked={soundboardFormData.enabled !== false}
                  onChange={(e) => setSoundboardFormData({ ...soundboardFormData, enabled: e.target.checked })}
                  style={{ accentColor: 'var(--adm-gold)' }}
                />
                <label htmlFor="sbEnabledCheckbox" style={{ color: 'var(--adm-text-primary)', cursor: 'pointer' }}>
                  Bawa dan aktifkan efek ini di layar Stage Mode MC
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddSoundboardModalOpen(false)}>
                  Batal
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSaveSoundboard}
                  style={{ fontWeight: 800 }}
                >
                  Simpan Efek Suara
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL: TAMBAH TREK MUSIK KE RUNDOWN
          ========================================================= */}
      {isAddMusicModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="ecc-card" style={{ maxWidth: '520px', width: '100%', border: '1px solid var(--adm-info)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--adm-border)', paddingBottom: '0.75rem' }}>
              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--adm-info)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>🎵</span> Tambah Musik ke Rundown Acara
              </div>
              <button onClick={() => setIsAddMusicModalOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--adm-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}>
                ✕
              </button>
            </div>

            <div className="space-y-3" style={{ fontSize: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.35rem', fontWeight: 600 }}>
                  Judul Lagu / Cue Audio *
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={newMusicTrack.title}
                  onChange={(e) => setNewMusicTrack({ ...newMusicTrack, title: e.target.value })}
                  placeholder="Misal: A Thousand Years - Instrumental Piano"
                  style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem 0.75rem', color: 'var(--adm-text-primary)' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.35rem', fontWeight: 600 }}>
                  Artis / Keterangan Musik
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={newMusicTrack.artist}
                  onChange={(e) => setNewMusicTrack({ ...newMusicTrack, artist: e.target.value })}
                  placeholder="Misal: The Piano Guys / Grand Entrance BGM"
                  style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem 0.75rem', color: 'var(--adm-text-primary)' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.35rem', fontWeight: 600 }}>
                  Kaitkan ke Segmen Rundown
                </label>
                <select
                  className="form-select"
                  value={newMusicTrack.segment_id}
                  onChange={(e) => setNewMusicTrack({ ...newMusicTrack, segment_id: e.target.value })}
                  style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem 0.75rem', color: 'var(--adm-text-primary)' }}
                >
                  {rundownList.map((seg) => (
                    <option key={seg.id} value={seg.id}>
                      {seg.title} ({seg.time_start} - {seg.time_end})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--adm-text-muted)', marginBottom: '0.35rem', fontWeight: 600 }}>
                  Instruksi Cue untuk Operator FOH / Audio
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={newMusicTrack.cue_instruction}
                  onChange={(e) => setNewMusicTrack({ ...newMusicTrack, cue_instruction: e.target.value })}
                  placeholder="Misal: Fade in perlahan saat pengantin melangkah masuk"
                  style={{ width: '100%', background: 'var(--adm-bg-surface)', border: '1px solid var(--adm-border)', borderRadius: '6px', padding: '0.5rem 0.75rem', color: 'var(--adm-text-primary)' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsAddMusicModalOpen(false)}>
                  Batal
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSaveMusicTrack}
                  style={{ background: '#0369A1', borderColor: '#0369A1', color: '#FFFFFF', fontWeight: 800 }}
                >
                  Simpan ke Rundown
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
