export function ReviewAvatar({ variant = 'salut' }: { variant?: string }) {
  return <span className="lecha-avatar"><img src={'/brand/accueil/avatar-moka-' + variant + '.webp'} alt="" width={42} height={42} /></span>;
}

export function ReviewMember({ name, title, score, variant }: { name: string; title: string; score: number | null; variant?: string }) {
  return <div className="lecha-author"><ReviewAvatar variant={variant} /><span><strong>{name}</strong><small>{title}</small></span>
    {score !== null && <span className="lecha-score" aria-label={`Note : ${score} sur 5`}>{score.toLocaleString('fr-FR', {maximumFractionDigits: 1})}<small>/5</small></span>}
  </div>;
}

export function ReviewRatings({ ratings }: { ratings: readonly { label: string; value: number | null }[] }) {
  if (!ratings.some(rating => rating.value !== null)) return null;
  return <dl className="lecha-ratings">{ratings.map(({ label, value }) =>
    <div key={label}><dt>{label}</dt><dd>{value === null ? <span>Non noté</span> : <>{value.toLocaleString('fr-FR')}<span>/5</span></>}</dd></div>)}</dl>;
}
