import { NAME_FONTS, NAME_STYLES, type NameAppearance, type NameFont, type NameStyle } from '@/lib/name-styles';
import { StyledName } from '@/components/StyledName';
import { cn } from '@/lib/utils';

type NameStylePickerProps = {
  name: string;
  value: NameAppearance;
  onChange: (next: NameAppearance) => void;
};

const optionClass = (selected: boolean) =>
  cn(
    'border-2 px-3 py-2 text-left transition-all hover:border-primary/60',
    selected ? 'border-primary bg-primary/5 shadow-sm' : 'border-border bg-white',
  );

export function NameStylePicker({ name, value, onChange }: NameStylePickerProps) {
  const setFont = (font: NameFont) => onChange({ ...value, font });
  const setStyle = (style: NameStyle) => onChange({ ...value, style });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-center min-h-[4.5rem] border-2 border-dashed border-border bg-gray-50 px-4 py-6">
        <StyledName
          name={name}
          font={value.font}
          style={value.style}
          gradientFrom={value.gradientFrom}
          gradientTo={value.gradientTo}
          className="text-3xl font-bold text-primary"
        />
      </div>

      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Font</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
          {(Object.keys(NAME_FONTS) as NameFont[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFont(key)}
              aria-pressed={value.font === key}
              className={optionClass(value.font === key)}
            >
              <StyledName name={name} font={key} className="block truncate text-lg text-foreground" />
              <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mt-1">
                {NAME_FONTS[key].label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Color & Animation</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {(Object.keys(NAME_STYLES) as NameStyle[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setStyle(key)}
              aria-pressed={value.style === key}
              className={optionClass(value.style === key)}
            >
              <StyledName
                name={NAME_STYLES[key].label}
                style={key}
                gradientFrom={value.gradientFrom}
                gradientTo={value.gradientTo}
                className="block text-sm font-bold uppercase tracking-wider"
              />
            </button>
          ))}
        </div>
      </div>

      {value.style === 'custom' && (
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Start color</span>
            <input
              type="color"
              value={value.gradientFrom}
              onChange={(e) => onChange({ ...value, gradientFrom: e.target.value })}
              className="mt-1 h-10 w-full cursor-pointer border-2 border-border bg-white p-1"
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">End color</span>
            <input
              type="color"
              value={value.gradientTo}
              onChange={(e) => onChange({ ...value, gradientTo: e.target.value })}
              className="mt-1 h-10 w-full cursor-pointer border-2 border-border bg-white p-1"
            />
          </label>
        </div>
      )}
    </div>
  );
}
