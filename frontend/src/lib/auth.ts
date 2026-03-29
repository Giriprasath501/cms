// Save tokens namespaced by userId, and track which user is active in THIS tab
export const saveTokens = (access: string, refresh: string, userId: string) => {
  // Persist tokens by userId — survives refresh, no cross-tab collision
  localStorage.setItem(`access_token_${userId}`, access);
  localStorage.setItem(`refresh_token_${userId}`, refresh);

  // Tab-specific: which user is logged in on THIS tab
  sessionStorage.setItem('active_user_id', userId);
};

export const getAccessToken = () => {
  const userId = sessionStorage.getItem('active_user_id');
  if (!userId) return null;
  return localStorage.getItem(`access_token_${userId}`);
};

export const getRefreshToken = () => {
  const userId = sessionStorage.getItem('active_user_id');
  if (!userId) return null;
  return localStorage.getItem(`refresh_token_${userId}`);
};

export const clearTokens = () => {
  const userId = sessionStorage.getItem('active_user_id');
  if (userId) {
    localStorage.removeItem(`access_token_${userId}`);
    localStorage.removeItem(`refresh_token_${userId}`);
  }
  sessionStorage.removeItem('active_user_id');
};