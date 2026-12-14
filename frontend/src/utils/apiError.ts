import type { TFunction } from "i18next";

// Maps a failed admin API call to a message the user can actually act on,
// instead of a raw status code or "something went wrong".
export function getApiErrorMessage(err: unknown, t: TFunction): string {
  const anyErr = err as { response?: { status?: number; data?: { message?: string } }; message?: string };
  const status = anyErr?.response?.status;
  const serverMessage = anyErr?.response?.data?.message;

  switch (status) {
    case 401:
      return t("admin.errors.sessionExpired");
    case 403:
      return t("admin.errors.forbidden");
    case 404:
      return t("admin.errors.notFound");
    case 409:
      return serverMessage ?? t("admin.errors.conflict");
    case undefined:
      return t("admin.errors.network");
    default:
      if (status >= 500) return t("admin.errors.server");
      return serverMessage ?? t("admin.error");
  }
}
