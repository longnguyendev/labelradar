export const BRAND_STATUS_LABELS: Record<string, string> = {
  NEW: 'Mới',
  MAPPED: 'Đã map nhà máy',
  CONTACTED: 'Đã liên hệ',
  REPLIED: 'Đã phản hồi',
  RFQ: 'RFQ / Cơ hội',
  WON: 'Thắng đơn',
  PAUSED: 'Tạm dừng',
};

export const BRAND_STATUS_STYLES: Record<string, string> = {
  NEW: 'bg-slate-100 text-slate-700',
  MAPPED: 'bg-sky-50 text-sky-700',
  CONTACTED: 'bg-amber-50 text-amber-700',
  REPLIED: 'bg-violet-50 text-violet-700',
  RFQ: 'bg-orange-100 text-orange-800',
  WON: 'bg-moss-100 text-moss-800',
  PAUSED: 'bg-red-50 text-red-600',
};

export const BRAND_STATUS_DOT: Record<string, string> = {
  NEW: 'bg-slate-400',
  MAPPED: 'bg-sky-500',
  CONTACTED: 'bg-amber-500',
  REPLIED: 'bg-violet-500',
  RFQ: 'bg-orange-500',
  WON: 'bg-moss-500',
  PAUSED: 'bg-red-400',
};

export const PRIORITY_LABELS: Record<string, string> = {
  DIRECT_VENDOR_PORTAL: 'Direct Vendor Portal',
  FACTORY_FIRST_PITCH: 'Factory-First Pitch',
  WATCHLIST: 'Watchlist',
};

export const PRIORITY_SHORT: Record<string, string> = {
  DIRECT_VENDOR_PORTAL: 'Direct',
  FACTORY_FIRST_PITCH: 'Factory-First',
  WATCHLIST: 'Watchlist',
};

export const PRIORITY_STYLES: Record<string, string> = {
  DIRECT_VENDOR_PORTAL: 'bg-lime-300/70 text-ink-900',
  FACTORY_FIRST_PITCH: 'bg-orange-100 text-orange-800',
  WATCHLIST: 'bg-slate-100 text-slate-500',
};

export const INDUSTRY_LABELS: Record<string, string> = {
  APPAREL: 'May mặc',
  FOOTWEAR: 'Giày dép',
  BOTH: 'Cả hai',
};

export const PRESENCE_LABELS: Record<string, string> = {
  DIRECT_FACTORY: 'Nhà máy trực tiếp',
  OEM_ODM_OUTSOURCING: 'OEM/ODM Outsourcing',
  SOURCING_OFFICE: 'Văn phòng sourcing',
  UNVERIFIED: 'Chưa xác minh',
};

export const CONFIDENCE_LABELS: Record<string, string> = {
  HIGH: 'Cao',
  MEDIUM: 'Trung bình',
  LOW: 'Thấp',
};

export const CONFIDENCE_STYLES: Record<string, string> = {
  HIGH: 'bg-moss-100 text-moss-800',
  MEDIUM: 'bg-amber-50 text-amber-700',
  LOW: 'bg-slate-100 text-slate-600',
};

export const CHANNEL_LABELS: Record<string, string> = {
  EMAIL: 'Email',
  LINKEDIN: 'LinkedIn',
  PORTAL: 'Supplier portal',
  CALL: 'Cuộc gọi',
};

export const CHANNEL_STYLES: Record<string, string> = {
  EMAIL: 'bg-sky-50 text-sky-700',
  LINKEDIN: 'bg-blue-50 text-blue-700',
  PORTAL: 'bg-violet-50 text-violet-700',
  CALL: 'bg-emerald-50 text-emerald-700',
};

export const STAGE_LABELS: Record<string, string> = {
  PROSPECTING: 'Tìm hiểu',
  QUALIFIED: 'Đủ điều kiện',
  CONTACTED: 'Đã liên hệ',
  FOLLOW_UP: 'Follow-up',
  REPLIED: 'Đã phản hồi',
  MEETING_BOOKED: 'Đã đặt lịch hẹn',
  RFQ_SENT: 'Đã gửi RFQ',
  SAMPLE_SENT: 'Đã gửi mẫu',
  WON: 'Thắng đơn',
  LOST: 'Không phù hợp',
};

export const PORTAL_STATUS_LABELS: Record<string, string> = {
  NOT_STARTED: 'Chưa bắt đầu',
  PREPARING: 'Đang chuẩn bị',
  SUBMITTED: 'Đã nộp hồ sơ',
  UNDER_REVIEW: 'Đang được xem xét',
  APPROVED: 'Đã được duyệt',
  REJECTED: 'Bị từ chối',
};

export const PORTAL_STATUS_STYLES: Record<string, string> = {
  NOT_STARTED: 'bg-slate-100 text-slate-600',
  PREPARING: 'bg-amber-50 text-amber-700',
  SUBMITTED: 'bg-sky-50 text-sky-700',
  UNDER_REVIEW: 'bg-violet-50 text-violet-700',
  APPROVED: 'bg-moss-100 text-moss-800',
  REJECTED: 'bg-red-50 text-red-600',
};

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Quản lý',
  EXECUTIVE: 'Nhân viên',
};

export const FACTORY_STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Đang hoạt động',
  VERIFYING: 'Đang xác minh',
  PAUSED: 'Tạm dừng',
};

export const ACTIVITY_STAGES = [
  'PROSPECTING',
  'QUALIFIED',
  'CONTACTED',
  'FOLLOW_UP',
  'REPLIED',
  'MEETING_BOOKED',
  'RFQ_SENT',
  'SAMPLE_SENT',
  'WON',
  'LOST',
];
