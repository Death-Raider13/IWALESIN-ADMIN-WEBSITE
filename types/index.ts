export enum UserRole {
  SENIOR_MEMBER = "SENIOR_MEMBER",
  HIGHEST_MEMBER = "admin",
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phoneNumber: string;
  createdAt: string;
}

export interface Member {
  id: string;
  cardNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  address: string;
  dateOfBirth: string;
  dateJoined: string;
  nin: string;
  nextOfKin: string;
  nextOfKinPhone: string;
  nextOfKinNin: string;
  profilePhotoUrl?: string;
  savingsBalance: number;
  sharesBalance: number;
  loanBalance: number;
  depositsBalance?: number;
  status: "active" | "inactive" | "suspended";
  role: string;
  uid: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MemberUpdate {
  id: string;
  memberId: string;
  updateType: "edit" | "delete";
  previousData?: Partial<Member>;
  newData?: Partial<Member>;
  requestedBy: string;
  requestedAt: string;
  status: "pending" | "approved" | "rejected";
  approvedBy?: string;
  approvedAt?: string;
  reason?: string;
}

export interface LoanRequest {
  id: string;
  memberId: string;
  memberName: string;
  amount: number;
  purpose: string;
  duration: number;
  requestDate: string;
  status: "pending" | "approved" | "rejected" | "disbursed";
  requestedBy: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  amountPaid: number;
  amountOwing: number;
  disbursedDate?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  type: "general" | "meeting" | "event" | "urgent";
  eventDate?: string;
  eventLocation?: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalMembers: number;
  activeMembers: number;
  pendingApprovals: number;
  pendingLoans: number;
  totalSavings: number;
  totalShares: number;
  totalLoans: number;
  recentMembers: Member[];
}

export interface PendingAction {
  id: string;
  type: 'member_add' | 'member_update' | 'member_delete' | 'loan_approval';
  description: string;
  requestedBy: string;
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  data: any;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  type: 'meeting' | 'training' | 'social' | 'other';
  createdBy: string;
  createdAt: string;
  attendees: string[];
}

export interface DepositTransaction {
  id: string;
  memberId: string;
  memberName: string;
  cardNumber: string;
  amount: number;
  type: 'deposit' | 'withdrawal';
  status: 'pending' | 'completed' | 'rejected';
  date: string;
  receiptUrl?: string;
  notes?: string;
  processedBy?: string;
  processedAt?: string;
}

export interface LoanRepayment {
  id: string;
  loanId: string;
  userId: string;
  memberName: string;
  cardNumber: string;
  amount: number;
  receiptUrl: string;
  paymentDate: string;
  status: 'pending' | 'verified' | 'rejected';
  verifiedBy?: string;
  verifiedAt?: string;
  rejectionReason?: string;
}

export interface LoanWithDetails extends LoanRequest {
  durationWeeks: number;
  weeklyPayment: number;
  totalPaid: number;
  remainingBalance: number;
  missedPayments: number;
  consecutiveDefaults: number;
  nextPaymentDue?: string;
  lastPaymentDate?: string;
  collectedDate?: string;
  guarantors: Array<{
    name: string;
    cardNumber: string;
  }>;
  // Form Fee (₦500)
  formFeeAmount: number;
  formFeeStatus: 'pending' | 'verified' | 'rejected';
  formFeeReceiptUrl: string;
  formFeePaidAt?: string;
  formFeeVerifiedBy?: string;
  formFeeVerifiedAt?: string;
  // Processing Fee (₦1,000 per ₦20,000)
  processingFeeAmount: number;
  processingFeeStatus: 'not_paid' | 'pending' | 'verified' | 'rejected';
  processingFeeReceiptUrl?: string;
  processingFeePaidAt?: string;
  processingFeeVerifiedBy?: string;
  processingFeeVerifiedAt?: string;
}
