import { motion } from 'framer-motion';
import { markerSlide } from '@/lib/motion';
import './proto.css';

/** A switch for the prototype pages' own controls. The fill lives in the chosen item and takes its size. */
export function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void }) {
  return (
    <div className="pr-seg" role="group" aria-label={label}>
      <span className="pr-seg__label">{label}</span>
      <div className="pr-seg__group">
        {options.map(([id, name]) => (
          <button key={id} type="button" className="pr-seg__item" aria-pressed={value === id} onClick={() => onChange(id)}>
            {value === id && <motion.span layoutId={`pr-seg-${label}`} transition={markerSlide} className="pr-seg__fill" />}
            <span>{name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
