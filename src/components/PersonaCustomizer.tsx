import { X } from 'lucide-react';
import { PERSONA_COLORS } from '../constants/personas';
import type { PersonaColorKey, PersonaConfig } from '../types/monologue';

interface PersonaCustomizerProps {
  personas: {
    me: PersonaConfig;
    reflector: PersonaConfig;
  };
  onChange: (personas: { me: PersonaConfig; reflector: PersonaConfig }) => void;
  onClose: () => void;
}

const COLOR_KEYS = Object.keys(PERSONA_COLORS) as PersonaColorKey[];

export function PersonaCustomizer({
  personas,
  onChange,
  onClose,
}: PersonaCustomizerProps) {
  const updateSide = (
    side: 'me' | 'reflector',
    patch: Partial<PersonaConfig>
  ) => {
    onChange({
      ...personas,
      [side]: { ...personas[side], ...patch },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Customize Voices for This Tab
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Name and color each perspective (e.g. Me vs. Reflector, Emotion vs. Logic).
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Right side: Me */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Right Side (Primary / Immersed)
              </span>
            </div>
            <input
              type="text"
              value={personas.me.name}
              onChange={(e) => updateSide('me', { name: e.target.value })}
              maxLength={24}
              placeholder="Me"
              className="w-full px-3 py-1.5 text-sm rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
            />
            <div className="flex items-center gap-2 pt-0.5">
              {COLOR_KEYS.map((key) => {
                const token = PERSONA_COLORS[key];
                const selected = personas.me.color === key;
                return (
                  <button
                    key={key}
                    type="button"
                    title={token.label}
                    onClick={() => updateSide('me', { color: key })}
                    className={`w-6 h-6 rounded-full transition-transform ${
                      selected
                        ? 'scale-110 ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900'
                        : 'hover:scale-105 opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: token.swatch }}
                  />
                );
              })}
            </div>
          </div>

          {/* Left side: Reflector */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Left Side (Observer / Reflector)
              </span>
            </div>
            <input
              type="text"
              value={personas.reflector.name}
              onChange={(e) => updateSide('reflector', { name: e.target.value })}
              maxLength={24}
              placeholder="Reflector"
              className="w-full px-3 py-1.5 text-sm rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
            />
            <div className="flex items-center gap-2 pt-0.5">
              {COLOR_KEYS.map((key) => {
                const token = PERSONA_COLORS[key];
                const selected = personas.reflector.color === key;
                return (
                  <button
                    key={key}
                    type="button"
                    title={token.label}
                    onClick={() => updateSide('reflector', { color: key })}
                    className={`w-6 h-6 rounded-full transition-transform ${
                      selected
                        ? 'scale-110 ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900'
                        : 'hover:scale-105 opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: token.swatch }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
