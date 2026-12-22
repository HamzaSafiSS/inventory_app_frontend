import type { ApiResponse, PagedResponse } from '../types/api';
import type {
  CompanyMembershipView,
  CompanyUserView,
  CreateCompanyAdministratorCommand,
  CreateCompanyUserCommand,
  EmployeeInvitationView,
  InviteEmployeeCommand,
  RoleView,
  UpdateCompanyUserCommand,
} from '../types/auth';
import { apiClient } from './apiClient';

export const userManagementService = {
  async listUsers(params?: {
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PagedResponse<CompanyUserView>> {
    const response = await apiClient.get<ApiResponse<PagedResponse<CompanyUserView>>>('/users', {
      params,
    });
    return (
      response.data.data ?? {
        items: [],
        page: 0,
        size: params?.size ?? 20,
        totalElements: 0,
        totalPages: 0,
      }
    );
  },

  async createUser(command: CreateCompanyUserCommand): Promise<CompanyUserView> {
    const response = await apiClient.post<ApiResponse<CompanyUserView>>('/users', command);
    if (!response.data.data) {
      throw new Error('Missing created company user payload');
    }
    return response.data.data;
  },

  async updateUser(userId: string, command: UpdateCompanyUserCommand): Promise<CompanyUserView> {
    const response = await apiClient.patch<ApiResponse<CompanyUserView>>(
      `/users/${userId}`,
      command
    );
    if (!response.data.data) {
      throw new Error('Missing updated company user payload');
    }
    return response.data.data;
  },

  async listCompanyAdministrators(companyId: string): Promise<CompanyUserView[]> {
    const response = await apiClient.get<ApiResponse<CompanyUserView[]>>(
      `/companies/${companyId}/administrators`
    );
    return response.data.data ?? [];
  },

  async createCompanyAdministrator(
    companyId: string,
    command: CreateCompanyAdministratorCommand
  ): Promise<CompanyUserView> {
    const response = await apiClient.post<ApiResponse<CompanyUserView>>(
      `/companies/${companyId}/administrators`,
      command
    );
    if (!response.data.data) {
      throw new Error('Missing created Company Administrator payload');
    }
    return response.data.data;
  },

  async listRoles(): Promise<RoleView[]> {
    const response = await apiClient.get<ApiResponse<RoleView[]>>('/roles');
    return response.data.data ?? [];
  },

  async replaceMembershipRoles(
    membershipId: string,
    roleIds: string[]
  ): Promise<CompanyMembershipView> {
    const response = await apiClient.put<ApiResponse<CompanyMembershipView>>(
      `/memberships/${membershipId}/roles`,
      { roleIds }
    );
    if (!response.data.data) {
      throw new Error('Missing updated membership roles payload');
    }
    return response.data.data;
  },

  async activateMembership(membershipId: string): Promise<CompanyMembershipView> {
    const response = await apiClient.post<ApiResponse<CompanyMembershipView>>(
      `/memberships/${membershipId}/activate`,
      {}
    );
    if (!response.data.data) {
      throw new Error('Missing activated membership payload');
    }
    return response.data.data;
  },

  async deactivateMembership(membershipId: string): Promise<CompanyMembershipView> {
    const response = await apiClient.post<ApiResponse<CompanyMembershipView>>(
      `/memberships/${membershipId}/deactivate`,
      {}
    );
    if (!response.data.data) {
      throw new Error('Missing deactivated membership payload');
    }
    return response.data.data;
  },

  async listInvitations(): Promise<EmployeeInvitationView[]> {
    const response = await apiClient.get<ApiResponse<EmployeeInvitationView[]>>(
      '/employees/invitations'
    );
    return response.data.data ?? [];
  },

  async inviteEmployee(command: InviteEmployeeCommand): Promise<EmployeeInvitationView> {
    const response = await apiClient.post<ApiResponse<EmployeeInvitationView>>(
      '/employees/invitations',
      command
    );
    if (!response.data.data) {
      throw new Error('Missing invitation payload');
    }
    return response.data.data;
  },

  async revokeInvitation(invitationId: string): Promise<void> {
    await apiClient.post(`/employees/invitations/${invitationId}/revoke`, {});
  },
};

