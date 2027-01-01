"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { station } from "@/content/station";
import type { Dictionary } from "@/lib/i18n";
import { stop as stopRadio, usePlayer } from "@/lib/player";
import { useOnAir } from "./Schedule";
import { connect, disconnect, type Session, type VideoStatus } from "@/lib/video";

/** Nouvelle tentative quand aucun flux n'est diffusé : l'émission peut commencer. */
const RETRY_MS = 30_000;

export function LiveVideo({ t }: { t: Dictionary["direct"] }) {
  const [status, setStatus] = useState<VideoStatus>("idle");
  const [muted, setMuted] = useState(true);
  const video = useRef<HTMLVideoElement>(null);
  const session = useRef<Session | null>(null);
  const { status: audio } = usePlayer();
  const show = useOnAir();

  // La radio et la vidéo ne parlent pas en même temps.
  useEffect(() => {
    if (!muted && (audio === "playing" || audio === "loading")) setMuted(true);
  }, [audio, muted]);

  useEffect(() => {
    if (video.current) video.current.muted = muted;
  }, [muted]);

  useEffect(() => {
    const url = station.video.whep;
    if (!url) return;

    let alive = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const controller = new AbortController();

    const open = async () => {
      if (!alive || document.hidden) return schedule();
      setStatus((s) => (s === "live" ? s : "connecting"));
      try {
        const s = await connect(url, controller.signal);
        if (!alive) return disconnect(s);
        session.current = s;
        if (video.current) {
          video.current.srcObject = s.stream;
          video.current.muted = true;
          await video.current.play().catch(() => {});
        }
        setStatus("live");
        s.pc.addEventListener("connectionstatechange", () => {
          if (!alive) return;
          if (["failed", "disconnected", "closed"].includes(s.pc.connectionState)) {
            disconnect(session.current);
            session.current = null;
            setStatus("unavailable");
            setMuted(true);
            schedule();
          }
        });
      } catch {
        if (!alive) return;
        setStatus("unavailable");
        schedule();
      }
    };

    const schedule = () => {
      clearTimeout(retry);
      retry = setTimeout(open, RETRY_MS);
    };

    const onVisible = () => { if (!document.hidden && status !== "live") void open(); };
    document.addEventListener("visibilitychange", onVisible);
    void open();

    return () => {
      alive = false;
      clearTimeout(retry);
      controller.abort();
      document.removeEventListener("visibilitychange", onVisible);
      disconnect(session.current);
      session.current = null;
    };
    // Une seule session par montage du composant.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleSound = useCallback(() => {
    setMuted((m) => {
      if (m) stopRadio(); // on coupe la radio avant d'ouvrir le son de la vidéo
      return !m;
    });
  }, []);

  const fullscreen = useCallback(() => {
    const el = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!el) return;
    // iPhone ne passe en plein écran que depuis l'élément vidéo lui-même.
    if (typeof el.webkitEnterFullscreen === "function" && !document.fullscreenEnabled) el.webkitEnterFullscreen();
    else void el.requestFullscreen?.().catch(() => {});
  }, []);

  // Pas de serveur configuré, ou rien à l'antenne : la page reste en audio.
  if (!station.video.whep || status === "unavailable" || status === "idle") return null;

  return (
    <figure className="relative mt-8 aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-white/15">
      <video
        ref={video} playsInline muted autoPlay
        aria-label={t.video}
        className={`size-full object-contain transition-opacity duration-500 ${status === "live" ? "opacity-100" : "opacity-0"}`}
      />

      {status === "connecting" && (
        <p className="absolute inset-0 grid place-items-center text-sm font-semibold text-white/70">{t.connecting}</p>
      )}

      {status === "live" && (
        <>
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 to-transparent" />
          <figcaption className="absolute inset-x-0 bottom-0 flex items-center gap-3 p-3 sm:p-4">
            <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-signal px-3 py-1 text-xs font-bold tracking-wide text-white uppercase">
              <span aria-hidden className="size-1.5 rounded-full bg-white" />
              {t.liveVideo}
            </span>
            {show && <span className="min-w-0 truncate text-sm font-semibold text-white/90">{show.title}</span>}
            <span className="flex-1" />
            <button
              type="button" onClick={toggleSound} aria-label={muted ? t.sound : t.mute}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-maize hover:text-navy"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="size-5">
                <path d="M4 9v6h4l5 4V5L8 9H4Z" />
                {muted
                  ? <path d="M16.5 9.5 21 14m0-4.5L16.5 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
                  : <path d="M16.2 8.3a5 5 0 0 1 0 7.4m2.5-9.9a8.5 8.5 0 0 1 0 12.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />}
              </svg>
            </button>
            <button
              type="button" onClick={fullscreen} aria-label={t.fullscreen}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-maize hover:text-navy"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden className="size-5">
                <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
              </svg>
            </button>
          </figcaption>
        </>
      )}
    </figure>
  );
}
