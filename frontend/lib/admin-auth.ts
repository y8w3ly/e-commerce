import { api_post } from "@/lib/api-client";

export interface AdminCredentials {
  email: string;
  password: string;
}

export async function authenticateAdmin({
  email,
  password,
}: AdminCredentials): Promise<{
  ok: boolean;
  token?: string;
}> {
  try {
    const response = await api_post<{
      token: string;
      user: { id: number; email: string; username: string };
    }>("/auth/login/", {
      email: email.trim(),
      password: password.trim(),
    });

    return {
      ok: true,
      token: response.token,
    };
  } catch (error: any) {
    // API client throws on non-2xx responses
    return {
      ok: false,
    };
  }
}
