import { auth } from './firebase';

export async function callAiEndpoint<T>(path: string, body: unknown): Promise<T> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with Google to use live Gemini AI features.');
  }
  const token = await user.getIdToken();
  const response = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof data?.error === 'string' ? data.error : `Request failed (${response.status}).`;
    throw new Error(message);
  }
  return data as T;
}

export async function checkServerHealth(): Promise<{ status: string; aiConfigured: boolean }> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    return { status: 'error', aiConfigured: false };
  }
  return res.json();
}
