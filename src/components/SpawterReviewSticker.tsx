import type { CSSProperties } from "react";
import type { Review } from "../lib/community-places";
import { formatScore, splitLead } from "../lib/trouvailles";
import { Avatar } from "./BandeReviews";

/** L’autocollant « avis de spawter » posé sur une photo : l’opinion avant même de retourner la carte.
    Penché de quelques degrés (`tilt`), il montre le premier vrai avis ; sans avis, il invite à donner le premier. */
export default function SpawterReviewSticker({ review, placeName, tilt, onOpen, inviteHref }: {
  review: Review | null; placeName: string; tilt: number; onOpen: () => void; inviteHref: string;
}) {
  const style = { "--tilt": tilt + "deg" } as CSSProperties;
  if (!review) return <a className="spawter-sticker is-invite" href={inviteHref} style={style}>
    <span className="spawter-sticker__who"><Avatar variant="cherche" />
      <span className="spawter-sticker__name"><b>Pas encore d’avis de spawter</b><small>sur {placeName}</small></span></span>
    <span className="spawter-sticker__foot"><small>Avis de spawter</small><b>Donne le premier dans SPAWT <span aria-hidden="true">→</span></b></span>
  </a>;
  const { lead } = splitLead(review.text);
  const score = review.score === null ? "" : ", " + formatScore(review.score) + " sur 5";
  return <button type="button" className="spawter-sticker" style={style} onClick={onOpen}
    aria-label={`Avis de ${review.author}, ${review.stage}${score} : « ${lead} » Voir les avis sur ${placeName}`}>
    <span className="spawter-sticker__who" aria-hidden="true"><Avatar variant={review.avatar} />
      <span className="spawter-sticker__name"><b>{review.author}</b><small>{review.stage}</small></span>
      {review.score !== null && <span className="spawter-sticker__score"><span>★</span>{formatScore(review.score)}<small>/5</small></span>}
    </span>
    <span className="spawter-sticker__quote" aria-hidden="true">« {lead} »</span>
    <span className="spawter-sticker__foot" aria-hidden="true"><small>Avis de spawter</small><b>Voir les avis <span>↻</span></b></span>
  </button>;
}
