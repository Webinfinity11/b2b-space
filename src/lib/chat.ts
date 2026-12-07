import "server-only";
import { ka } from "@/i18n/ka";
import type { ParticipantSide } from "@/generated/prisma/enums";
import { companyName } from "./public";

type Party = {
  userId: string;
  side: ParticipantSide;
  identityRevealed: boolean;
  user: { firstName: string; lastName: string };
  company: { legalName: string; tradeName: string | null } | null;
};

/**
 * How a participant is shown to the viewer. The other side of an anonymous request
 * only ever sees "anonymous party" — names are resolved here, on the server.
 */
export function partyLabel(p: Party, viewerSide: ParticipantSide | null, viewerId: string) {
  if (p.userId === viewerId) return ka.chat.you;
  if (viewerSide !== p.side && !p.identityRevealed) return ka.chat.anonymousParty;
  const person = `${p.user.firstName} ${p.user.lastName}`;
  return p.company ? `${person} · ${companyName(p.company)}` : person;
}

/** Picture next to a participant's messages: company logo, else personal photo, else initials. An anonymous party gets neither. */
export function partyAvatar(
  p: Party & { user: { avatarUrl: string | null }; company: { logoUrl: string | null } | null },
  viewerSide: ParticipantSide | null,
  viewerId: string,
) {
  if (p.userId !== viewerId && viewerSide !== p.side && !p.identityRevealed) return { src: null, initials: "?", name: ka.chat.anonymousParty };
  const name = p.company ? companyName(p.company) : `${p.user.firstName} ${p.user.lastName}`;
  const initials = name.replace(/[^p{L}p{N}]/gu, "").slice(0, 2).toUpperCase();
  return { src: p.company?.logoUrl || p.user.avatarUrl, initials, name };
}

export function otherPartyLabel(parties: Party[], viewerSide: ParticipantSide | null) {
  const other = parties.find((p) => p.side !== viewerSide);
  if (!other) return ka.common.none;
  if (!other.identityRevealed) return ka.chat.anonymousParty;
  return other.company ? companyName(other.company) : `${other.user.firstName} ${other.user.lastName}`;
}

export const partySelect = {
  userId: true,
  side: true,
  identityRevealed: true,
  companyId: true,
  lastReadAt: true,
  user: { select: { firstName: true, lastName: true, avatarUrl: true } },
  company: { select: { legalName: true, tradeName: true, logoUrl: true } },
} as const;
