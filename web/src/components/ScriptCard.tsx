import { Icon } from '../icons';
import { renderRich } from '../rich';
import type { Script, Segment } from '../types';

interface Props {
  script: Script;
  segment?: Segment;
  showSegment: boolean;
  categoryLabel: string;
  objectionLabel?: string;
  globals: Record<string, string>;
  onOpen: () => void;
  onCopy: () => void;
  onFavorite: () => void;
}

export function ScriptCard({ script, segment, showSegment, categoryLabel, objectionLabel, globals, onOpen, onCopy, onFavorite }: Props) {
  return (
    <article className="card" onClick={onOpen} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && onOpen()}>
      <header className="card-head">
        <span className={`pill cat-${script.category}`}>{categoryLabel}</span>
        {showSegment && segment && (
          <span className="card-seg">
            <span className={`dot tile-${segment.color}`} />
            {segment.name}
          </span>
        )}
        <button
          className={`icon-btn fav${script.favorite ? ' on' : ''}`}
          title={script.favorite ? 'Tirar dos favoritos' : 'Favoritar'}
          aria-label={script.favorite ? 'Tirar dos favoritos' : 'Favoritar'}
          onClick={(e) => {
            e.stopPropagation();
            onFavorite();
          }}
        >
          <Icon name="star" size={16} filled={script.favorite} />
        </button>
      </header>

      <h3 className="card-title">{script.title}</h3>

      {script.trigger && (
        <div className="card-trigger">
          <Icon name="bubble" size={14} />
          <span>“{script.trigger}”</span>
        </div>
      )}

      {script.pain && (
        <div className="card-pain">
          <span className="pain-label">
            <Icon name="pulse" size={13} /> Dor
          </span>
          <p>{script.pain}</p>
        </div>
      )}

      <p className="card-body">{renderRich(script.body, globals)}</p>

      <footer className="card-foot">
        {objectionLabel ? (
          <span className="objection-tag" title="Objeção que este script rebate">
            <Icon name="shield" size={13} /> {objectionLabel}
          </span>
        ) : (
          <span className="uses">{script.uses > 0 ? `${script.uses} ${script.uses === 1 ? 'uso' : 'usos'}` : ''}</span>
        )}
        <button
          className="btn btn-soft sm"
          onClick={(e) => {
            e.stopPropagation();
            onCopy();
          }}
        >
          <Icon name="copy" size={14} /> Copiar
        </button>
      </footer>
    </article>
  );
}
