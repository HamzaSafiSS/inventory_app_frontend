/**
 * Strictly in-memory session bridge connecting React auth contexts with `apiClient`.
 * Access tokens are NEVER persisted in `localStorage` or `sessionStorage`;
 * session restoration relies exclusively on backend HttpOnly refresh cookies.
 */

interface EmployeeSessionCredentials {
  accessToken: string | null;
  activeCompanyId: string | null;
}

interface PortalSessionCredentials {
  accessToken: string | null;
}

type RefreshHandler = () => Promise<string | null>;
type ExpiredHandler = () => void;

let employeeCredentials: EmployeeSessionCredentials = {
  accessToken: null,
  activeCompanyId: null,
};

let portalCredentials: PortalSessionCredentials = {
  accessToken: null,
};

let employeeRefreshHandler: RefreshHandler | null = null;
let portalRefreshHandler: RefreshHandler | null = null;
let employeeExpiredHandler: ExpiredHandler | null = null;
let portalExpiredHandler: ExpiredHandler | null = null;

export const authSessionStore = {
  getEmployeeAccessToken(): string | null {
    return employeeCredentials.accessToken;
  },

  getEmployeeActiveCompanyId(): string | null {
    return employeeCredentials.activeCompanyId;
  },

  setEmployeeSession(accessToken: string | null, activeCompanyId: string | null) {
    employeeCredentials = { accessToken, activeCompanyId };
  },

  clearEmployeeSession() {
    employeeCredentials = { accessToken: null, activeCompanyId: null };
  },

  getPortalAccessToken(): string | null {
    return portalCredentials.accessToken;
  },

  setPortalSession(accessToken: string | null) {
    portalCredentials = { accessToken };
  },

  clearPortalSession() {
    portalCredentials = { accessToken: null };
  },

  registerEmployeeHandlers(handlers: {
    refresh: RefreshHandler | null;
    onExpired: ExpiredHandler | null;
  }) {
    employeeRefreshHandler = handlers.refresh;
    employeeExpiredHandler = handlers.onExpired;
  },

  registerPortalHandlers(handlers: {
    refresh: RefreshHandler | null;
    onExpired: ExpiredHandler | null;
  }) {
    portalRefreshHandler = handlers.refresh;
    portalExpiredHandler = handlers.onExpired;
  },

  async refreshEmployeeToken(): Promise<string | null> {
    if (!employeeRefreshHandler) return null;
    return employeeRefreshHandler();
  },

  async refreshPortalToken(): Promise<string | null> {
    if (!portalRefreshHandler) return null;
    return portalRefreshHandler();
  },

  notifyEmployeeSessionExpired() {
    employeeExpiredHandler?.();
  },

  notifyPortalSessionExpired() {
    portalExpiredHandler?.();
  },

  resetAllForTest() {
    employeeCredentials = { accessToken: null, activeCompanyId: null };
    portalCredentials = { accessToken: null };
    employeeRefreshHandler = null;
    portalRefreshHandler = null;
    employeeExpiredHandler = null;
    portalExpiredHandler = null;
  },
};

