import React, { useEffect, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { BrowserSpeechProvider } from '../../lib/guide/speech';
import { splitIntoChunks } from '../../lib/guide/chunks';

/**
 * Speaks a guide script with the exact same browser engine the public widget
 * uses, so the owner hears what visitors will hear.
 */
export function GuidePreviewButton({ text }: { text: string }) {
  const providerRef = useRef<BrowserSpeechProvider | null>(null);
  if (!providerRef.current) providerRef.current = new BrowserSpeechProvider();

  const [state, setState] = useState<'idle' | 'loading' | 'playing' | 'no-voice'>('idle');

  useEffect(() => () => providerRef.current?.cancel(), []);

  const toggle = async () => {
    const provider = providerRef.current!;
    if (state === 'playing') {
      provider.cancel();
      setState('idle');
      return;
    }
    if (!text.trim()) return;

    setState('loading');
    await provider.load();
    if (!provider.isAvailable('ar')) {
      setState('no-voice');
      return;
    }

    setState('playing');
    provider.speak(splitIntoChunks(text), 'ar', {
      onEnd: () => setState('idle'),
      onError: () => setState('no-voice'),
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:border-brand-600 hover:text-brand-700"
      >
        {state === 'playing' ? (
          <Square className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>{state === 'playing' ? 'إيقاف' : state === 'loading' ? 'جاري التحميل...' : 'معاينة صوتية'}</span>
      </button>

      {state === 'no-voice' && (
        <span className="text-xs font-medium text-amber-800">
          هذا الجهاز لا يدعم صوتاً عربياً مناسباً، لذلك المعاينة غير متاحة هنا.
        </span>
      )}
    </div>
  );
}
