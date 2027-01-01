"use client";

/**
 * Client WHEP (WebRTC-HTTP Egress Protocol) : réception seule.
 *
 * WHEP est la façon normalisée de lire un flux WebRTC. Le navigateur envoie
 * son offre SDP en POST, le serveur répond par sa réponse SDP. C'est ce que
 * parlent OvenMediaEngine, MediaMTX, Ant Media, LiveKit et Cloudflare Stream.
 */

export type VideoStatus = "idle" | "connecting" | "live" | "unavailable";

/** Pas de serveur STUN par défaut : un serveur média public annonce ses propres
 *  candidats, et rien n'est envoyé à un tiers. */
const ICE: RTCIceServer[] = [];

/** WHEP classique n'accepte pas le trickle : on attend les candidats, sans trop attendre. */
function gathered(pc: RTCPeerConnection, ms = 2500) {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise<void>((resolve) => {
    const done = () => { clearTimeout(timer); pc.removeEventListener("icegatheringstatechange", check); resolve(); };
    const check = () => { if (pc.iceGatheringState === "complete") done(); };
    const timer = setTimeout(done, ms);
    pc.addEventListener("icegatheringstatechange", check);
  });
}

export type Session = { pc: RTCPeerConnection; stream: MediaStream; resource: string | null };

export async function connect(url: string, signal: AbortSignal): Promise<Session> {
  const pc = new RTCPeerConnection({ iceServers: ICE });
  const stream = new MediaStream();
  try {
    pc.addTransceiver("video", { direction: "recvonly" });
    pc.addTransceiver("audio", { direction: "recvonly" });
    pc.addEventListener("track", (e) => stream.addTrack(e.track));

    await pc.setLocalDescription(await pc.createOffer());
    await gathered(pc);
    if (signal.aborted) throw new Error("aborted");

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/sdp", Accept: "application/sdp" },
      body: pc.localDescription?.sdp ?? "",
      signal,
    });
    if (!res.ok) throw new Error(`WHEP ${res.status}`);

    const sdp = await res.text();
    if (!sdp.includes("v=")) throw new Error("réponse SDP vide");
    await pc.setRemoteDescription({ type: "answer", sdp });

    // L'adresse de session est souvent relative, et l'adresse WHEP peut l'être aussi :
    // il faut une base absolue, sinon new URL() lève une erreur.
    const base = new URL(url, window.location.href);
    const session = res.headers.get("location");
    return { pc, stream, resource: session ? new URL(session, base).toString() : null };
  } catch (error) {
    pc.close();
    throw error;
  }
}

/** Prévient le serveur que l'on s'en va, puis ferme. */
export function disconnect(session: Session | null) {
  if (!session) return;
  const { pc, resource } = session;
  pc.getReceivers().forEach((r) => r.track?.stop());
  pc.close();
  // sendBeacon n'envoie que des POST : la fin de session WHEP est un DELETE.
  if (resource) void fetch(resource, { method: "DELETE", keepalive: true }).catch(() => {});
}
