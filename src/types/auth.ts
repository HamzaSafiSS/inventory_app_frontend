export type ActorType = 'INTERNAL_USER' | 'SUPER_ADMIN' | 'CUSTOMER_PORTAL';

export interface UserProfileView {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  actorType: ActorType | string;
  accountStatus: string;
  emailVerified: boolean;
  companyOwner?: boolean;
}

export interface RegisterOwnerCommand {
  fullName: string;
  email: string;
  phoneNumber?: string;
  password: string;
}

export interface CompanyView {
  id: string;
  companyCode: string;
  companyName: string;
  legalName: string | null;
  businessRegistrationNumber: string | null;
  taxIdentificationNumber: string | null;
  email: string | null;
  phoneNumber: string | null;
  address: string | null;
  defaultCurrency: string;
  defaultLanguage: string;
  status: string;
  createdAt: string;
}

export interface CreateCompanyCommand {
  companyCode: string;
  companyName: string;
  legalName?: string;
  businessRegistrationNumber?: string;
  taxIdentificationNumber?: string;
  email?: string;
  phoneNumber?: string;
  address?: string;
  defaultCurrency?: string;
  defaultLanguage?: string;
}

export interface PlatformUserView {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  accountStatus: string;
  emailVerified: boolean;
  superAdmin: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface MembershipSummaryView {
  membershipId: string;
  companyId: string;
  companyCode: string;
  companyName: string;
  companyStatus: string;
  membershipStatus: string;
  joinedAt: string;
  roles: string[];
}

export interface ActiveCompanyContextView {
  companyId: string;
  companyCode: string;
  companyName: string;
  membershipId: string;
  roles: string[];
  permissions: string[];
  companyWideLocationAccess: boolean;
  allowedBranchIds: string[];
  allowedWarehouseIds: string[];
}

export interface AuthTokenResponse {
  tokenType: string;
  accessToken: string;
  expiresInSeconds: number;
  user: UserProfileView;
  activeCompany: ActiveCompanyContextView | null;
  memberships: MembershipSummaryView[];
  requiresCompanySelection: boolean;
}

export interface CurrentUserView {
  user: UserProfileView;
  activeCompany: ActiveCompanyContextView | null;
  memberships: MembershipSummaryView[];
}

export interface CsrfTokenResponse {
  token: string;
  headerName: string;
}

export interface LoginCommand {
  email: string;
  password: string;
  companyId?: string;
}

export interface ForgotPasswordCommand {
  email: string;
}

export interface ResetPasswordCommand {
  token: string;
  newPassword: string;
}

export interface ActivateAccountCommand {
  token: string;
  password?: string;
  fullName?: string;
}

export interface AcceptInvitationCommand {
  token: string;
  fullName?: string;
  password?: string;
  currentPassword?: string;
}

export interface AcceptInvitationResult {
  userId: string;
  companyId: string;
  membershipId: string;
  email: string;
  roles: string[];
}

export interface SwitchCompanyCommand {
  companyId: string;
}

export interface CustomerAccountView {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  accountStatus: string;
  emailVerified: boolean;
}

export interface LinkedCompanyView {
  companyId: string;
  companyCode: string;
  companyName: string;
  customerId: string;
  customerName: string;
  linkStatus: string;
  linkedAt: string;
}

export interface LinkedCustomerView {
  customerId: string;
  companyId: string;
  customerType: string;
  customerName: string;
  email: string | null;
  phoneNumber: string | null;
  status: string;
}

export interface LinkedCustomerAddressView {
  id: string;
  companyId: string;
  customerId: string;
  addressType: string;
  country: string | null;
  region: string | null;
  city: string | null;
  subCity: string | null;
  street: string | null;
  addressDescription: string | null;
  isDefault: boolean;
  status: string;
}

export interface CustomerPortalProfileView {
  account: CustomerAccountView;
  linkedCompanies: LinkedCompanyView[];
}

export interface CustomerAuthTokenResponse {
  tokenType: string;
  accessToken: string;
  expiresInSeconds: number;
  account: CustomerAccountView;
}

export interface RegisterCustomerAccountCommand {
  fullName: string;
  email: string;
  phoneNumber?: string;
  password: string;
}

export interface LoginCustomerAccountCommand {
  email: string;
  password: string;
}

export interface BranchView {
  id: string;
  companyId: string;
  branchCode: string;
  branchName: string;
  address: string | null;
  phoneNumber: string | null;
  status: string;
  createdAt: string;
}

export interface WarehouseView {
  id: string;
  companyId: string;
  branchId: string;
  warehouseCode: string;
  warehouseName: string;
  address: string | null;
  status: string;
  createdAt: string;
}

export interface OrganizationHierarchyBranchView {
  branch: BranchView;
  warehouses: WarehouseView[];
}

