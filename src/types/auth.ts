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

export interface CreateBranchCommand {
  branchCode: string;
  branchName: string;
  address?: string;
  phoneNumber?: string;
}

export interface UpdateBranchCommand {
  branchName?: string;
  address?: string;
  phoneNumber?: string;
  status?: 'ACTIVE' | 'INACTIVE';
}

export interface CreateWarehouseCommand {
  branchId: string;
  warehouseCode: string;
  warehouseName: string;
  address?: string;
}

export interface UpdateWarehouseCommand {
  warehouseName?: string;
  address?: string;
  status?: 'ACTIVE' | 'INACTIVE';
}

export interface LocationAssignmentSpec {
  assignmentType: 'BRANCH' | 'WAREHOUSE';
  branchId?: string;
  warehouseId?: string;
}

export interface CompanyUserView {
  userId: string;
  membershipId: string;
  companyId: string;
  fullName: string | null;
  email: string | null;
  phoneNumber: string | null;
  accountStatus: string | null;
  membershipStatus: string;
  roles: string[];
  lastLoginAt: string | null;
}

export interface CreateCompanyAdministratorCommand {
  fullName: string;
  email: string;
  phoneNumber?: string;
  initialPassword?: string;
  sendActivationToken: boolean;
}

export interface CreateCompanyUserCommand {
  fullName: string;
  email: string;
  phoneNumber?: string;
  initialPassword?: string;
  sendActivationToken: boolean;
  roleIds: string[];
  locationAssignments?: LocationAssignmentSpec[];
}

export interface UpdateCompanyUserCommand {
  fullName?: string;
  phoneNumber?: string;
  membershipStatus?: 'ACTIVE' | 'INACTIVE';
}

export interface RoleView {
  id: string;
  companyId: string | null;
  roleCode: string;
  roleName: string;
  description: string | null;
  roleScope: string;
  systemDefined: boolean;
  status: string;
  permissions: string[];
}

export interface CompanyMembershipView {
  membershipId: string;
  userId: string;
  companyId: string;
  status: string;
  joinedAt: string;
  deactivatedAt: string | null;
  roles: string[];
}

export interface InviteEmployeeCommand {
  email: string;
  fullName?: string;
  roleIds: string[];
  locationAssignments?: LocationAssignmentSpec[];
}

export interface EmployeeInvitationView {
  id: string;
  companyId: string;
  invitedEmail: string;
  invitedFullName: string | null;
  status: string;
  roleIds: string[];
  locationAssignments: LocationAssignmentSpec[];
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
}

