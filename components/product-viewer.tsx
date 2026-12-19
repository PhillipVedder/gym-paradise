'use client';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Maximize,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EQUIPMENT, type EquipmentKind } from '@/lib/gym-data';
import type { openStudio } from '@/lib/product-viewer';

export function ProductViewer({
  kind,
  close,
  place,
  full,
}: {
  kind: EquipmentKind;
  close: () => void;
  place: () => void;
  full: boolean;
}) {
  const entry = EQUIPMENT[kind],
    product = entry.product;
  const canvas = useRef<HTMLCanvasElement>(null);
  const studio = useRef<ReturnType<typeof openStudio> | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'fallback'>(
    'loading',
  );
  useEffect(() => {
    let active = true;
    void import('@/lib/product-viewer')
      .then(({ openStudio }) => {
        if (!active || !canvas.current) return;
        studio.current = openStudio(canvas.current, kind, () => {
          if (active) setState('ready');
        });
      })
      .catch(() => {
        if (active) setState('fallback');
      });
    return () => {
      active = false;
      studio.current?.dispose();
      studio.current = null;
    };
  }, [kind]);
  const tools = [
    ['left', RotateCcw, 'Rotate left'],
    ['right', RotateCw, 'Rotate right'],
    ['reset', Maximize, 'Reset model view'],
    ['out', Minus, 'Zoom out'],
    ['in', Plus, 'Zoom in'],
  ] as const;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="gym-dialog product-viewer">
        <DialogHeader>
          <span className="product-maker">{product.maker}</span>
          <DialogTitle>{product.model}</DialogTitle>
          <DialogDescription>{entry.detail}</DialogDescription>
        </DialogHeader>
        <div className="product-stage" data-state={state}>
          <canvas
            ref={canvas}
            aria-label={`3D view of ${entry.name}. Drag to orbit. Pinch or scroll to zoom.`}
            style={
              state === 'ready'
                ? undefined
                : { backgroundImage: `url(/equipment/${kind}.webp)` }
            }
          />
          {state === 'ready' && (
            <div className="studio-camera">
              {tools.map(([action, Icon, label]) => (
                <button
                  key={action}
                  type="button"
                  title={label}
                  aria-label={label}
                  onClick={() => studio.current?.control(action)}
                >
                  <Icon size={17} />
                </button>
              ))}
            </div>
          )}
          {state !== 'ready' && (
            <output>
              {state === 'loading' ? 'Loading 3D…' : 'Static preview'}
            </output>
          )}
        </div>
        <dl className="product-size">
          {(
            [
              ['Width', entry.width],
              ['Length', entry.depth],
              [
                kind === 'tgpure'
                  ? 'Max height'
                  : kind === 'kettlebells' || kind === 'dumbbells'
                    ? 'Rack height'
                    : 'Height',
                product.height,
              ],
            ] as const
          ).map(([label, n]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{Number((n * 100).toFixed(1))} cm</dd>
            </div>
          ))}
        </dl>
        {product.note && <p className="model-note">{product.note}</p>}
        <div className="model-origin">
          Independent 3D approximation{' '}
          <a href={product.source} target="_blank" rel="noreferrer">
            {product.maker === 'Unbranded' ? 'Retailer specs' : 'Product specs'}{' '}
            <ArrowUpRight size={14} />
          </a>
          {product.secondary && (
            <a href={product.secondary} target="_blank" rel="noreferrer">
              Platform specs <ArrowUpRight size={14} />
            </a>
          )}
        </div>
        <button
          type="button"
          className="primary-button"
          disabled={full}
          onClick={place}
        >
          {full ? 'Room full' : 'Preview on gym floor'}
          {!full && <Plus size={18} />}
        </button>
      </DialogContent>
    </Dialog>
  );
}
