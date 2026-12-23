import type { LinePricingSnapshot } from '../../shared/checkout-pricing.mjs';
import type { Claim,Verification } from './warranty';
import type { WarrantyPolicy, WarrantySnapshot } from '../../shared/warranty-policy.mjs';
import type { LeaseContract, LeaseMethod, Parts } from '../../shared/phone-leasing.mjs';
import type { CommissionConfig, CommissionQuote, ReloadNetwork } from '../../shared/reload-commission.mjs';

export type UserRole = 'admin' | 'manager' | 'cashier' | 'repairer';
export interface User { id: string; name: string; username: string; employeeId?: string; role: UserRole; active: boolean }
export type PriceType = 'cash' | 'credit' | 'discount';
export interface Product { warrantyPolicy?: WarrantyPolicy; id: string; name: string; category: string; serialized?: boolean; description?: string; brand?: string; model?: string; warranty?: string; imageId?: string; sku: string; barcode: string; unitPrice: number; creditPrice?: number; discountPrice?: number; minimumPrice?: number; pricingVersion?: number; costPrice: number; stock: number; lowStockAt: number; active: boolean }
export type StockUnitStatus = 'In stock' | 'Reserved' | 'Sold' | 'In repair' | 'Warranty issued' | 'Pending ownership' | 'Pending inspection' | 'Inspection failed' | 'Supplier return pending' | 'Returned to supplier';
export interface StockUnit { imei2?:string;purchaseId?:string;purchaseLineId?:string;purchasePricing?:Pick<Product,'unitPrice'|'creditPrice'|'discountPrice'|'minimumPrice'|'warrantyPolicy'>; id: string; productId: string; imei: string; serialNumber: string; color: string; condition: 'New' | 'Used' | 'Refurbished'; status: StockUnitStatus; costPrice: number; receivedAt: string }
export interface SaleLine { pricing?: LinePricingSnapshot; warranty?: WarrantySnapshot; categoryId?: string; categoryName?: string; subcategoryName?: string; serialNumber?: string; productId: string; productName: string; sku: string; unitId?: string; imei?: string; quantity: number; priceType?: PriceType; unitPrice: number; unitCost?: number; lineTotal: number }
export type PaymentMethod = 'Cash' | 'Card' | 'Credit';
export interface LossApproval {
  actor: string; reason: string; at: string;
  lines: { productId: string; unitId?: string; quantity: number; netAmount: number; totalCost: number; lossAmount: number }[];
}
export interface SaleRecord { pricing?: { actor: string; billPercentBps?: number; invoiceDiscount: number; grossProfit?: number }; origin?: "gunam-pos"; customerPhone?: string; lease?: LeaseContract; lossApproval?: LossApproval; id: string; invoiceNumber: string; soldAt: string; invoiceBrand?: InvoiceBrand; customerName: string; customerId?: string; items?: SaleLine[]; subtotal?: number; discount?: number; total: number; amountPaid: number; paymentMethod: PaymentMethod | 'Lease' }
export interface PaymentRecord { id: string; saleId?: string; customerId?: string; amount: number; method: LeaseMethod; kind: 'Sale payment' | 'Credit repayment' | 'Lease down payment' | 'Lease repayment' | 'Lease reversal'; receivedAt: string;
  actor?: string; at?: string; sequence?: number; reference?: string; notes?: string;
  components?: Parts; allocations?: {number:number; parts:Parts}[]; reverses?: string; reason?: string; reversalKind?: 'Correction' | 'Customer refund' }
export interface StockMovement { warrantyClaimId?: string; repairId?: string; id: string; productId: string; unitId?: string; type: 'Stock received' | 'Status changed' | 'Stock removed' | 'Sold' | 'Quantity adjusted' | 'Repair part consumed' | 'Warranty part consumed' | 'Warranty replacement' | 'Supplier return'; quantityChange?: number; occurredAt: string; note: string }
export interface FinancePartyRef { type: 'customer' | 'employee' | 'supplier'; id: string; name: string }
export interface FinanceMetadata { party?: FinancePartyRef; reference?: string; notes?: string }
export interface ExpenseRecord extends FinanceMetadata { id: string; date: string; category: string; description: string; amount: number; paymentMethod: 'Cash' | 'Card' | 'Bank transfer' }
export interface IncomeRecord extends FinanceMetadata { reloadId?: string; id: string; date: string; category: string; description: string; amount: number; paymentMethod: 'Cash' | 'Card' | 'Bank transfer' }
export interface ReloadRecord extends Partial<CommissionQuote> { commissionNote?: string; id: string; provider: ReloadNetwork; mobileNumber: string; amount: number; providerCost: number; chargedAmount: number; profit: number; status: 'Completed' | 'Failed'; createdAt: string; reference: string; paymentMethod: PaymentMethod; customerId?: string }
export interface Employee { id: string; name: string; phone: string; position: string; email?: string; monthlySalary: number; startDate: string; active: boolean }
export interface SalaryPayment { id: string; employeeId: string; employeeName: string; type: 'Salary' | 'Advance' | 'Advance repayment'; amount: number; date: string; note: string }
export interface Customer { id: string; active?: boolean; name: string; phone: string; email: string; address?: string; creditLimit: number; outstanding: number }
export type RepairStatus = 'Received' | 'Diagnosing' | 'Waiting for parts' | 'In progress' | 'Ready for pickup' | 'Collected';
export interface RepairPart {
  id: string; productId: string; productName: string; quantity: number; unitCost: number;
  consumedAt: string; saleId?: string;
}
export interface RepairJob { parts?: RepairPart[]; batteryReceived?: boolean; memoryCardReceived?: boolean; receivedAccessories?: string; collectedOn?: string; id: string; ticketNumber: string; customerId: string; customerName: string; customerPhone: string; device: string; imei?: string; issue: string; status: RepairStatus; receivedAt: string; dueDate: string; estimatedCost: number; actualCost: number; charge: number; amountPaid: number; paidAt?: string; notes: string }
export interface Category { id: string; parentId?: string; en: string; ta: string; order: number; active: boolean }
export interface Branding {
  logoId: string | null; backgrounds: string[]; activeBackground: string | null; enabled: boolean;
  opacity: number; blur: number; position: 'center' | 'top' | 'bottom'; overlay: number;
  primary: string; secondary: string; accent: string;
}
export interface InvoiceSettings {
  useShopLogo: boolean; logoId: string | null; footer: string; thanks: string;
  showPhone: boolean; showEmail: boolean; showAddress: boolean;
}
export interface InvoiceBrand { shopName: string; phones: string[]; email: string; address: string; logoId: string | null; footer: string; thanks: string }
export interface MediaRecord {
  id: string; storageProvider: 'local' | 'hybrid';
  syncStatus?: 'local-only' | 'pending' | 'synced' | 'failed';
  cloudinaryPublicId?: string; secureUrl?: string; storageKey: string; fileName: string; mimeType: string;
  size: number; purpose: 'shop-logo' | 'background' | 'product' | 'invoice-logo'; createdAt: string; updatedAt: string;
}
export interface ShopSettings { sticker?:import('../../shared/sticker-settings.mjs').StickerSettings; reloadCommissions?: Partial<Record<ReloadNetwork, CommissionConfig>>; shopName: string; address: string; phone: string; secondaryPhone: string; additionalPhones: string[]; email: string; branding: Branding; legacyInvoice?: InvoiceBrand; invoice: InvoiceSettings; currency: 'LKR'; timezone: string; defaultLanguage?: 'en' | 'ta' | 'dual'; defaultDisplaySize?: 'normal' | 'large' | 'extra-large' }
export interface Database { warrantyClaims?: Claim[]; warrantyVerifications?: Verification[]; schemaVersion: number; revision: number; settings: ShopSettings; categories: Category[]; media: MediaRecord[]; users: User[]; employees: Employee[]; customers: Customer[]; suppliers: unknown[]; products: Product[]; stockUnits: StockUnit[]; stockMovements: StockMovement[]; sales: SaleRecord[]; payments: PaymentRecord[]; returns: unknown[]; expenses: ExpenseRecord[]; incomes: IncomeRecord[]; repairs: RepairJob[]; reloads: ReloadRecord[]; salaryPayments: SalaryPayment[]; auditLogs: unknown[] }
