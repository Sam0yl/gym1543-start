export function Brand({ small = false }: { small?: boolean }) {
  return (
    <div className={`brand ${small ? 'brand-small' : ''}`}>
      <div className="brand-mark" aria-hidden="true">
        1543
      </div>
      <div className="brand-text">
        <div className="brand-name">Старт · 1543</div>
        <div className="brand-sub">путь в 8 класс</div>
      </div>
    </div>
  );
}
