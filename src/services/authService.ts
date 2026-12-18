import type { ApiResponse } from '../types/api';
import type {
  AcceptInvitationCommand,
  AcceptInvitationResult,
  ActivateAccountCommand,
  ActiveCompanyContextView,
  AuthTokenResponse,
  CsrfTokenResponse,
  CurrentUserView,
  ForgotPasswordCommand,
  LoginCommand,
  MembershipSummaryView,
  RegisterOwnerCommand,
  ResetPasswordCommand,
  SwitchCompanyCommand,
  UserProfileView,
} from '../types/auth';
import { apiClient } from './apiClient';

export const authService = {
  async fetchCsrfToken(): Promise<CsrfTokenResponse> {
    const response = await apiClient.get<ApiResponse<CsrfTokenResponse>>('/auth/csrf');
    if (!response.data.data) {
      throw new Error('Missing CSRF token payload');
    }
    return response.data.data;
  },

  async registerOwner(command: RegisterOwnerCommand): Promise<UserProfileView> {
    const response = await apiClient.post<ApiResponse<UserProfileView>>(
      '/auth/register-owner',
      command
    );
    if (!response.data.data) {
      throw new Error('Missing owner registration payload');
    }
    return response.data.data;
  },

  async login(command: LoginCommand): Promise<AuthTokenResponse> {
    const response = await apiClient.post<ApiResponse<AuthTokenResponse>>('/auth/login', command, {
      headers: command.companyId ? { 'X-Company-Id': command.companyId } : undefined,
    });
    if (!response.data.data) {
      throw new Error('Missing login response payload');
    }
    return response.data.data;
  },

  async refresh(requestedCompanyId?: string | null): Promise<AuthTokenResponse> {
    const response = await apiClient.post<ApiResponse<AuthTokenResponse>>(
      '/auth/refresh',
      {},
      {
        headers: requestedCompanyId ? { 'X-Company-Id': requestedCompanyId } : undefined,
      }
    );
    if (!response.data.data) {
      throw new Error('Missing token refresh payload');
    }
    return response.data.data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout', {});
  },

  async logoutAll(): Promise<void> {
    await apiClient.post('/auth/logout-all', {});
  },

  async forgotPassword(command: ForgotPasswordCommand): Promise<string> {
    const response = await apiClient.post<ApiResponse<null>>('/auth/forgot-password', command);
    return response.data.message;
  },

  async resetPassword(command: ResetPasswordCommand): Promise<string> {
    const response = await apiClient.post<ApiResponse<null>>('/auth/reset-password', command);
    return response.data.message;
  },

  async activateAccount(command: ActivateAccountCommand): Promise<UserProfileView> {
    const response = await apiClient.post<ApiResponse<UserProfileView>>('/auth/activate', command);
    if (!response.data.data) {
      throw new Error('Missing activation response payload');
    }
    return response.data.data;
  },

  async acceptInvitation(command: AcceptInvitationCommand): Promise<AcceptInvitationResult> {
    const response = await apiClient.post<ApiResponse<AcceptInvitationResult>>(
      '/employees/invitations/accept',
      command
    );
    if (!response.data.data) {
      throw new Error('Missing invitation acceptance response payload');
    }
    return response.data.data;
  },

  async getCurrentUser(): Promise<CurrentUserView> {
    const response = await apiClient.get<ApiResponse<CurrentUserView>>('/me');
    if (!response.data.data) {
      throw new Error('Missing current user payload');
    }
    return response.data.data;
  },

  async listMyMemberships(): Promise<MembershipSummaryView[]> {
    const response = await apiClient.get<ApiResponse<MembershipSummaryView[]>>('/me/memberships');
    return response.data.data ?? [];
  },

  async switchActiveCompany(command: SwitchCompanyCommand): Promise<AuthTokenResponse> {
    const response = await apiClient.post<ApiResponse<AuthTokenResponse>>(
      '/me/active-company',
      command
    );
    if (!response.data.data) {
      throw new Error('Missing company switch response payload');
    }
    return response.data.data;
  },

  async getCurrentCompanyContext(): Promise<ActiveCompanyContextView> {
    const response = await apiClient.get<ApiResponse<ActiveCompanyContextView>>('/me/context');
    if (!response.data.data) {
      throw new Error('Missing active company context payload');
    }
    return response.data.data;
  },

  async getMyPermissions(): Promise<string[]> {
    const response = await apiClient.get<ApiResponse<string[]>>('/me/permissions');
    return response.data.data ?? [];
  },
};

