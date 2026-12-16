import type { ApiResponse } from '../types/api';
import type {
  CustomerAccountView,
  CustomerAuthTokenResponse,
  CustomerPortalProfileView,
  ForgotPasswordCommand,
  LinkedCompanyView,
  LinkedCustomerAddressView,
  LinkedCustomerView,
  LoginCustomerAccountCommand,
  RegisterCustomerAccountCommand,
  ResetPasswordCommand,
} from '../types/auth';
import { apiClient } from './apiClient';

export const portalAuthService = {
  async register(command: RegisterCustomerAccountCommand): Promise<CustomerAccountView> {
    const response = await apiClient.post<ApiResponse<CustomerAccountView>>(
      '/customer-portal/auth/register',
      command
    );
    if (!response.data.data) {
      throw new Error('Missing customer registration payload');
    }
    return response.data.data;
  },

  async login(command: LoginCustomerAccountCommand): Promise<CustomerAuthTokenResponse> {
    const response = await apiClient.post<ApiResponse<CustomerAuthTokenResponse>>(
      '/customer-portal/auth/login',
      command
    );
    if (!response.data.data) {
      throw new Error('Missing customer portal login payload');
    }
    return response.data.data;
  },

  async refresh(): Promise<CustomerAuthTokenResponse> {
    const response = await apiClient.post<ApiResponse<CustomerAuthTokenResponse>>(
      '/customer-portal/auth/refresh',
      {}
    );
    if (!response.data.data) {
      throw new Error('Missing customer portal refresh payload');
    }
    return response.data.data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/customer-portal/auth/logout', {});
  },

  async forgotPassword(command: ForgotPasswordCommand): Promise<string> {
    const response = await apiClient.post<ApiResponse<null>>(
      '/customer-portal/auth/forgot-password',
      command
    );
    return response.data.message;
  },

  async resetPassword(command: ResetPasswordCommand): Promise<string> {
    const response = await apiClient.post<ApiResponse<null>>(
      '/customer-portal/auth/reset-password',
      command
    );
    return response.data.message;
  },

  async getPortalProfile(): Promise<CustomerPortalProfileView> {
    const response = await apiClient.get<ApiResponse<CustomerPortalProfileView>>('/customer-portal/me');
    if (!response.data.data) {
      throw new Error('Missing customer portal profile payload');
    }
    return response.data.data;
  },

  async listLinkedCompanies(): Promise<LinkedCompanyView[]> {
    const response = await apiClient.get<ApiResponse<LinkedCompanyView[]>>(
      '/customer-portal/companies'
    );
    return response.data.data ?? [];
  },

  async getLinkedCustomer(customerId: string): Promise<LinkedCustomerView> {
    const response = await apiClient.get<ApiResponse<LinkedCustomerView>>(
      `/customer-portal/customers/${customerId}`
    );
    if (!response.data.data) {
      throw new Error('Missing linked customer payload');
    }
    return response.data.data;
  },

  async listLinkedCustomerAddresses(customerId: string): Promise<LinkedCustomerAddressView[]> {
    const response = await apiClient.get<ApiResponse<LinkedCustomerAddressView[]>>(
      `/customer-portal/customers/${customerId}/addresses`
    );
    return response.data.data ?? [];
  },
};

