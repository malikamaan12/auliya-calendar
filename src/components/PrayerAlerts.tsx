"use client";

import { useEffect, useRef } from "react";
import { useApp } from "@/lib/store";
import { assetUrl } from "@/lib/assets";
import { formatTime } from "@/lib/prayer-engine";
import { localizePrayerName, t } from "@/lib/i18n";

let sharedAlertAudioCtx: AudioContext | null = null;

function getSharedAlertAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (sharedAlertAudioCtx && sharedAlertAudioCtx.state !== "closed") {
    return sharedAlertAudioCtx;
  }
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  try {
    sharedAlertAudioCtx = new Ctx();
    return sharedAlertAudioCtx;
  } catch {
    return null;
  }
}

/** Soft chime generated with a single unlocked WebAudio context (no leak or autoplay swallow). */
async function playChime(includeSalawatPrelude = false) {
  try {
    const ctx = getSharedAlertAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      await ctx.resume().catch(() => undefined);
    }
    if (ctx.state !== "running") return;

    const notes = includeSalawatPrelude
      ? [440, 523.25, 659.25, 783.99]
      : [523.25, 659.25, 783.99];
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const t0 = now + i * 0.32;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.22, t0 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.1);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 1.2);
    });
  } catch {
    // audio unavailable
  }
}

async function notify(
  title: string,
  body: string,
  playAudio: boolean,
  includeSalawatPrelude = false
) {
  if (playAudio) {
    void playChime(includeSalawatPrelude);
  }
  try {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    // Prefer Service Worker notifications on mobile/PWA where `new Notification()` throws
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === "function") {
        await reg.showNotification(title, {
          body,
          icon: assetUrl("/icon-192.png"),
          tag: title,
        });
        return;
      }
    }
    new Notification(title, { body, icon: assetUrl("/icon-192.png"), tag: title });
  } catch {
    // notification unavailable in current browser context
  }
}

const ALERT_WINDOW_MS = 5 * 60 * 1000; // 5-minute catch-up window for throttled background tabs

/**
 * Fires Azan and pre-Jamaat reminders while the app is open in a tab.
 * Deduplicates Maghrib collisions, unlocks a single shared AudioContext on first user gesture,
 * respects `azanAudioEnabled` & `salawatBeforeAzan`, and supports mobile Service Worker notifications.
 */
export function PrayerAlerts() {
  const { hydrated, now, schedule, city, lang } = useApp();
  const fired = useRef<Map<string, number>>(new Map());

  // Unlock shared WebAudio context on first pointer/keyboard interaction so background chimes can play
  useEffect(() => {
    const unlock = () => {
      const ctx = getSharedAlertAudioContext();
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => undefined);
      }
    };
    window.addEventListener("pointerdown", unlock, { passive: true, once: true });
    window.addEventListener("keydown", unlock, { passive: true, once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const nowMs = now.getTime();

    // Prune stale fired keys older than 24 hours
    for (const [k, ts] of fired.current.entries()) {
      if (nowMs - ts > 86400000) fired.current.delete(k);
    }

    for (const row of schedule.rows) {
      const pName = localizePrayerName(lang, row.label);
      const azanLabel = t(lang, "azanTime");
      const jamaatLabel = t(lang, "jamaatTime");
      const azanAt = row.azanTime.getTime();
      const preJamaatAt = row.jamaatTime.getTime() - row.config.preJamaatAlertMinutes * 60000;
      // Avoid firing a duplicate pre-Jamaat alert at or before Azan (e.g., Maghrib +5m offset & 5m pre-Jamaat)
      const preJamaatDistinct = row.config.preJamaatAlertMinutes > 0 && preJamaatAt > azanAt + 30000;

      const events: {
        key: string;
        at: number;
        title: string;
        body: string;
        enabled: boolean;
        playAudio: boolean;
        salawat: boolean;
      }[] = [
        {
          key: `azan-${row.name}-${azanAt}`,
          at: azanAt,
          title: row.config.salawatBeforeAzan
            ? `Salat-o-Salam • ${pName} ${azanLabel}`
            : `${pName} • ${azanLabel}`,
          body: `${city.name} — ${formatTime(row.azanTime, city.tz)}`,
          enabled: row.config.azanAudioEnabled,
          playAudio: row.config.azanAudioEnabled,
          salawat: row.config.salawatBeforeAzan,
        },
        {
          key: `jamaat-${row.name}-${row.jamaatTime.getTime()}`,
          at: preJamaatAt,
          title: `${pName} • ${jamaatLabel} (${row.config.preJamaatAlertMinutes}m)`,
          body: `${jamaatLabel}: ${formatTime(row.jamaatTime, city.tz)}`,
          enabled: preJamaatDistinct,
          playAudio: row.config.azanAudioEnabled,
          salawat: false,
        },
      ];

      for (const ev of events) {
        if (
          ev.enabled &&
          nowMs >= ev.at &&
          nowMs - ev.at < ALERT_WINDOW_MS &&
          !fired.current.has(ev.key)
        ) {
          fired.current.set(ev.key, nowMs);
          void notify(ev.title, ev.body, ev.playAudio, ev.salawat);
        }
      }
    }
  }, [hydrated, now, schedule, city.name, city.tz, lang]);

  return null;
}
