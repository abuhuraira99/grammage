/** Builds shareable links for a label. The label lives in the URL fragment, which browsers never send to servers. */
import { encodeLabel } from './engine/codec';
import type { Label } from './engine/types';

export async function labelLinks(label: Label) {
  const token = await encodeLabel(label);
  const origin = location.origin;
  return {
    token,
    view: `${origin}/label#t=${token}`,
    studio: `${origin}/studio#t=${token}`,
    badge: `${origin}/b/${token}.svg`,
    api: `${origin}/api/sci?l=${token}`,
  };
}

/** Reads a token from a pasted label link, a bare token, or the current hash. */
export function tokenFrom(input: string): string {
  const s = input.trim();
  const m = s.match(/[#&?]t=([A-Za-z0-9_-]+)/) ?? s.match(/\/b\/([A-Za-z0-9_-]+)\.svg/);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]+$/.test(s) ? s : '';
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers without the async clipboard API or without permission.
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}
