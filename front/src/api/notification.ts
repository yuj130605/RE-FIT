import { api } from "./axios";

export interface Notification {
  notificationId: number;
  type: string;
  title: string;
  message: string;
  relatedId: number | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationListResponse {
  items: Notification[];
  currentPage: number;
  itemLimit: number;
  totalItems: number;
  totalPages: number;
}

/**
 * 알림 목록 조회
 */
export const getNotificationsApi = async (
  page: number = 0,
  limit: number = 20
): Promise<NotificationListResponse> => {
  const response = await api.get("/notifications", {
    params: { page, limit },
  });
  return response.data;
};

/**
 * 알림 읽음 처리
 */
export const markNotificationAsReadApi = async (
  notificationId: number
): Promise<void> => {
  await api.patch(`/notifications/${notificationId}/read`);
};

/**
 * 모든 알림 읽음 처리
 */
export const markAllNotificationsAsReadApi = async (): Promise<void> => {
  await api.patch("/notifications/read-all");
};

/**
 * 읽지 않은 알림 개수 조회
 */
export const getUnreadCountApi = async (): Promise<number> => {
  const response = await api.get("/notifications/unread-count");
  return response.data;
};

/**
 * 모든 알림 목록 조회 (읽음/안읽음 포함)
 */
export const getAllNotificationsApi = async (
  page: number = 1,
  limit: number = 5
): Promise<NotificationListResponse> => {
  const response = await api.get("/notifications/all", {
    params: { page, limit },
  });
  return response.data;
};

/**
 * 알림 삭제
 */
export const deleteNotificationApi = async (
  notificationId: number
): Promise<void> => {
  await api.delete(`/notifications/${notificationId}`);
};
