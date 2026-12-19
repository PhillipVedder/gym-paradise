'use client';
import Image from 'next/image';
import { useState } from 'react';
import { ArrowUpRight, Trash2, Save, Plus, Layers3 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { MAX_LAYOUTS, type SavedLayout } from '@/lib/gym-records';
import { CATALOG, DEFAULT_LAYOUT, type GymLayout } from '@/lib/gym-data';
import { CLUB_LAYOUT } from '@/lib/club-layout';
import { roomSize } from '@/lib/gym-design';

export function LayoutLibrary({
  current,
  layouts,
  update,
  load,
  close,
  showExample,
}: {
  current: GymLayout;
  layouts: SavedLayout[];
  update: (next: SavedLayout[]) => void;
  load: (layout: GymLayout) => void;
  close: () => void;
  showExample: () => void;
}) {
  const [name, setName] = useState(current.name);
  const [deleting, setDeleting] = useState('');
  const [error, setError] = useState('');
  function save(entries: SavedLayout[]) {
    try {
      update(entries);
      setDeleting('');
      setError('');
      setName('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save your changes.',
      );
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="gym-dialog layouts">
        <DialogHeader>
          <DialogTitle>Layouts</DialogTitle>
          <DialogDescription>
            Save a copy before experimenting. Opening a layout replaces the
            room. You can undo the switch during this session.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || layouts.length >= MAX_LAYOUTS) return;
            save([
              {
                id: crypto.randomUUID(),
                layout: { ...current, name: name.trim() },
                savedAt: new Date().toISOString(),
              },
              ...layouts,
            ]);
          }}
        >
          <input
            className="text-field"
            maxLength={60}
            placeholder="Layout name"
            aria-label="Layout name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button
            className="primary-button"
            disabled={!name.trim() || layouts.length >= MAX_LAYOUTS}
          >
            <Save size={17} />
            Save copy
          </button>
        </form>
        {error && <output>{error}</output>}
        <h3>
          My layouts · {layouts.length} / {MAX_LAYOUTS}
        </h3>
        {layouts.length === MAX_LAYOUTS && (
          <p>Delete an older copy to make room.</p>
        )}
        {layouts.map(({ id, layout, savedAt }) => (
          <div key={id} className="layout-row">
            <button onClick={() => load(layout)}>
              <Layers3 size={19} />
              <span>
                {layout.name}
                <small>
                  {layout.items.length} pieces · {roomSize(layout).width} ×{' '}
                  {roomSize(layout).depth} m ·{' '}
                  {new Date(savedAt).toLocaleDateString()}
                </small>
              </span>
            </button>
            {deleting === id ? (
              <>
                <button onClick={() => setDeleting('')}>Keep</button>
                <button
                  className="danger"
                  onClick={() => save(layouts.filter((l) => l.id !== id))}
                >
                  Delete
                </button>
              </>
            ) : (
              <button
                aria-label={`Delete ${layout.name}`}
                onClick={() => setDeleting(id)}
              >
                <Trash2 size={17} />
              </button>
            )}
          </div>
        ))}
        <h3>Start from a template</h3>
        <button
          aria-label="After Hours"
          className="dialog-option"
          onClick={() => load(CLUB_LAYOUT)}
        >
          <Image
            unoptimized
            width={42}
            height={28}
            src="/equipment/legpress.webp"
            alt=""
          />
          <span>
            <strong>After Hours</strong>
            <small>
              Neon lights and a central training lane ·{' '}
              {CLUB_LAYOUT.items.length} pieces
            </small>
          </span>
        </button>
        <button className="dialog-option" onClick={showExample}>
          <Layers3 />
          <span>
            <strong>Paradise showcase</strong>
            <small>
              All {CATALOG.length} equipment types in a 32 × 36 m gym
            </small>
          </span>
          <ArrowUpRight />
        </button>
        <button
          aria-label="Starter gym"
          className="dialog-option"
          onClick={() => load(DEFAULT_LAYOUT)}
        >
          <Image
            unoptimized
            width={42}
            height={28}
            src="/equipment/rack.webp"
            alt=""
          />
          <span>
            <strong>Starter gym</strong>
            <small>Strength training and free weights</small>
          </span>
        </button>
        <button
          className="dialog-option"
          onClick={() => load({ ...current, items: [] })}
        >
          <Plus />
          <span>
            <strong>Empty room</strong>
            <small>Keep the room size, finishes and lighting</small>
          </span>
        </button>
      </DialogContent>
    </Dialog>
  );
}
