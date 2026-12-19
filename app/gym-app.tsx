'use client';
import Image from 'next/image';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Camera,
  Check,
  CheckCheck,
  ChevronDown,
  CircleHelp,
  Copy,
  Download,
  Dumbbell,
  Expand,
  Footprints,
  Hand,
  Orbit,
  Grid2X2,
  Layers3,
  LoaderCircle,
  Minus,
  CloudCheck,
  ScanLine,
  Scan,
  Heart,
  Box,
  PanelLeftClose,
  MousePointer2,
  ChartNoAxesColumn,
  Paintbrush,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Search,
  Share2,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { ProductViewer } from '@/components/product-viewer';
import { MAKERS, type Maker } from '@/lib/product-catalogue';
import { LayoutLibrary } from '@/components/layout-library';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  GymCustomizer,
  MachineFinishDialog,
} from '@/components/gym-customizer';
import { roomSize } from '@/lib/gym-design';
import { CLUB_LAYOUT } from '@/lib/club-layout';
import { EXAMPLE_LAYOUT } from '@/lib/gym-example';
import { GymExampleDialog } from '@/components/gym-example-dialog';
import {
  CATALOG,
  DEFAULT_LAYOUT,
  EQUIPMENT,
  MAX_ITEMS,
  canPlace,
  validateLayout,
  type Category,
  type EquipmentKind,
  type GymLayout,
  type Mode,
  type PlacedItem,
} from '@/lib/gym-data';
import { useGymStorage } from '@/hooks/use-gym-storage';
import { GymFeatures } from '@/components/gym-features';
import { normaliseImage, uploadImage } from '@/lib/media-client';
import {
  portableLayout,
  validateState,
  type GymState,
  type CollectionItem,
} from '@/lib/gym-records';
import type { GymSceneApi, PlacementPreview } from '@/lib/gym-scene';
import type { BuildTool } from '@/lib/gym-camera';
const categories: Category[] = [
  'All equipment',
  'Machines',
  'Cables',
  'Free weights',
  'Cardio',
  'Functional',
];
function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export default function GymApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null),
    api = useRef<GymSceneApi | null>(null);
  const [layout, setLayout] = useState<GymLayout>(() =>
    structuredClone(CLUB_LAYOUT),
  );
  const latest = useRef(layout);
  const [mode, setMode] = useState<Mode>('build');
  const modeRef = useRef(mode);
  const [buildTool, setBuildTool] = useState<BuildTool>('orbit');
  const [placement, setPlacement] = useState<PlacementPreview | null>(null);
  const [draggingItem, setDraggingItem] = useState(false);
  const [trashHover, setTrashHover] = useState(false);
  const trashRef = useRef<HTMLButtonElement>(null);
  const catalogueDrag = useRef<{
    pointerId: number;
    kind: EquipmentKind;
    x: number;
    y: number;
    active: boolean;
  } | null>(null);
  const suppressClickUntil = useRef(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [studioKind, setStudioKind] = useState<EquipmentKind | null>(null);
  const [category, setCategory] = useState<Category | Maker>('All equipment');
  const [search, setSearch] = useState('');
  const [panel, setPanel] = useState<'equipment' | 'style'>('equipment');
  const [customizerExpanded, setCustomizerExpanded] = useState(false);
  const [ceilingVisible, setCeilingVisible] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [exampleOpen, setExampleOpen] = useState(false);
  const [ready, setReady] = useState(false),
    [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [featuresOpen, setFeaturesOpen] = useState(false),
    [featureTab, setFeatureTab] = useState<
      'collection' | 'progress' | 'research'
    >('collection'),
    [inspectId, setInspectId] = useState<string | null>(null),
    [artBusy, setArtBusy] = useState(false);
  const [captureFile, setCaptureFile] = useState<{
    file: File;
    url: string;
  } | null>(null);
  const media = captureFile?.file,
    mediaUrl = captureFile?.url;
  function setMedia(file: File | null) {
    setCaptureFile(file ? { file, url: URL.createObjectURL(file) } : null);
  }
  useEffect(
    () => () => {
      if (mediaUrl) URL.revokeObjectURL(mediaUrl);
    },
    [mediaUrl],
  );
  const [portrait, setPortrait] = useState(false);
  const [recording, setRecording] = useState(false),
    [recordSeconds, setRecordSeconds] = useState(0);
  const pendingRecording = useRef(false);
  const recorder = useRef<MediaRecorder | null>(null),
    recordTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [shareOpen, setShareOpen] = useState(false),
    [helpOpen, setHelpOpen] = useState(false),
    [renameOpen, setRenameOpen] = useState(false),
    [resetOpen, setResetOpen] = useState(false);
  const [draftName, setDraftName] = useState(layout.name),
    [cleanView, setCleanView] = useState(false),
    [capturing, setCapturing] = useState(false);
  const [privateImport, setPrivateImport] = useState<GymState | null>(null);
  const [importDraft, setImportDraft] = useState<GymLayout | null>(null);
  const [historySize, setHistorySize] = useState({ past: 0, future: 0 });
  const history = useRef<{ past: GymLayout[]; future: GymLayout[] }>({
    past: [],
    future: [],
  });
  const [joystick, setJoystick] = useState({ x: 0, y: 0 });
  const joystickId = useRef<number | null>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const notify = useCallback(
    (message: string) => setNotice(message),
    [setNotice],
  );
  const storage = useGymStorage((state) => {
    latest.current = state.layout;
    setLayout(state.layout);
    history.current = { past: [], future: [] };
    setHistorySize({ past: 0, future: 0 });
    setSelected(null);
  });
  const saveStatus = storage.status;
  const saveProblem = storage.loaded && storage.saveFailed;
  const persist = storage.persistLayout;
  const dataReady = useRef(false);
  useEffect(() => {
    dataReady.current = storage.loaded;
  }, [storage.loaded]);
  const commit = useCallback(
    (next: GymLayout) => {
      if (!api.current || !dataReady.current) {
        notify('Your gym is still opening. Try again in a moment.');
        return false;
      }
      try {
        next = validateLayout(next);
      } catch (e) {
        notify(
          e instanceof Error ? e.message : 'This change could not be applied.',
        );
        return false;
      }
      if (JSON.stringify(next) === JSON.stringify(latest.current)) return true;
      try {
        persist(next);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not save changes.');
        return false;
      }
      history.current.past = [
        ...history.current.past,
        structuredClone(latest.current),
      ].slice(-35);
      history.current.future = [];
      latest.current = next;
      setLayout(next);
      setHistorySize({ past: history.current.past.length, future: 0 });
      return true;
    },
    [notify, persist, setHistorySize, setLayout],
  );
  const move = useCallback(
    (id: string, x: number, z: number) => {
      const current = latest.current;
      const item = current.items.find((i) => i.id === id);
      if (!item || (item.x === x && item.z === z)) return;
      const moved = { ...item, x, z };
      if (!canPlace(moved, current.items, roomSize(current))) {
        notify('Leave a little space around each machine.');
        return;
      }
      commit({
        ...current,
        items: current.items.map((i) => (i.id === id ? moved : i)),
      });
    },
    [commit, notify],
  );

  const place = useCallback(
    (draft: PlacedItem) => {
      const current = latest.current;
      if (
        !canPlace(draft, current.items, roomSize(current)) ||
        current.items.length >= MAX_ITEMS
      )
        return false;
      const saved = commit({ ...current, items: [...current.items, draft] });
      if (saved) {
        setSelected(draft.id);
        notify(`${EQUIPMENT[draft.kind].name} placed`);
      }
      return saved;
    },
    [commit, notify, setSelected],
  );
  const deletePlaced = useCallback(
    (id: string) => {
      if (
        commit({
          ...latest.current,
          items: latest.current.items.filter((i) => i.id !== id),
        })
      ) {
        setSelected(null);
        notify('Equipment removed. Undo brings it back.');
      }
    },
    [commit, notify, setSelected],
  );
  const isOverTrash = useCallback((x: number, y: number) => {
    const r = trashRef.current?.getBoundingClientRect();
    return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }, []);

  useEffect(() => {
    let cancelled = false;
    import('@/lib/gym-scene')
      .then(({ createGymScene }) => {
        if (cancelled || !canvasRef.current) return;
        const instance = createGymScene(canvasRef.current, {
          onSelect: setSelected,
          onPlace: place,
          onPlacementChange: setPlacement,
          onDragChange: setDraggingItem,
          onTrashHover: setTrashHover,
          isOverTrash,
          onDelete: deletePlaced,
          onMove: move,
          onInspect: (id) => {
            setInspectId(id);
            setFeatureTab('progress');
            setFeaturesOpen(true);
          },
          onReady: () => {
            if (!cancelled) setReady(true);
          },
        });
        if (cancelled) {
          instance.dispose();
          return;
        }
        api.current = instance;
        instance.setLayout(latest.current);
        instance.setMode(modeRef.current);
      })
      .catch(() => {
        if (!cancelled)
          setError(
            'The 3D view could not start. Try reopening this page in an up-to-date Safari or Chrome browser.',
          );
      });
    return () => {
      cancelled = true;
      api.current?.dispose();
      api.current = null;
    };
  }, [move, place, deletePlaced, isOverTrash]);
  useEffect(() => {
    api.current?.setLayout(layout);
  }, [layout]);
  useEffect(() => {
    if (modeRef.current !== mode) {
      modeRef.current = mode;
      api.current?.setMode(mode);
    }
  }, [mode]);
  useEffect(() => {
    api.current?.setBuildTool(buildTool);
  }, [buildTool, ready]);
  useEffect(() => {
    if (!storage.loaded) api.current?.cancelPlacement();
  }, [storage.loaded]);
  useEffect(() => {
    api.current?.select(selected);
  }, [selected]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 5000);
    return () => clearTimeout(t);
  }, [notice]);
  const [collapsed, setCollapsed] = useState(false);
  const [layoutsOpen, setLayoutsOpen] = useState(false);
  const [likedOnly, setLikedOnly] = useState(false);
  const [liked, setLiked] = useState<string[]>([]);
  useEffect(() => {
    // Hydrate device-only preferences after the server-rendered view is mounted.
    function readFavourites() {
      try {
        const values: unknown = JSON.parse(
          localStorage.getItem('gp-stars') || '[]',
        );
        if (Array.isArray(values))
          setLiked(values.filter((v): v is string => typeof v === 'string'));
      } catch {
        /* Storage is optional. */
      }
    }
    const frame = requestAnimationFrame(readFavourites);
    window.addEventListener('storage', readFavourites);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('storage', readFavourites);
    };
  }, []);
  function favourite(kind: string) {
    const next = liked.includes(kind)
      ? liked.filter((k) => k !== kind)
      : [...liked, kind];
    setLiked(next);
    try {
      localStorage.setItem('gp-stars', JSON.stringify(next));
    } catch {
      notify('Favourites are available for this session only.');
    }
  }
  function toggleLibrary(next: typeof panel) {
    api.current?.cancelPlacement();
    setCollapsed(next === panel && !collapsed);
    setPanel(next);
    setCustomizerExpanded(false);
  }
  function loadRoom(next: GymLayout) {
    api.current?.cancelPlacement();
    if (!commit(structuredClone(next))) return;
    setSelected(null);
    setMode('build');
    setCeilingVisible(false);
    api.current?.setCeilingVisible(false);
    setLayoutsOpen(false);
    setExampleOpen(false);
    setBuildTool('orbit');
    requestAnimationFrame(() => api.current?.resetView());
    notify('Layout opened. Undo to return to your previous room.');
  }
  const priority = [
    'rack',
    'hsincline',
    'tgskillmill',
    'hslinear',
    'hsrow',
    'tgpure',
    'tgride',
    'bench',
    'cable',
    'legpress',
    'dumbbells',
    'treadmill',
    'smith',
    'chest',
  ];
  const rank = (kind: string) =>
    priority.includes(kind) ? priority.indexOf(kind) : priority.length;
  const item = layout.items.find((i) => i.id === selected);
  const visible = CATALOG.filter(
    (e) =>
      (!likedOnly || liked.includes(e.kind)) &&
      (category === 'All equipment' ||
        e.category === category ||
        e.product?.maker === category) &&
      search
        .toLowerCase()
        .split(/[\s-]+/)
        .every((token) =>
          `${e.product?.maker ?? ''} ${e.name} ${e.detail} ${e.tag} ${e.category} ${e.kind} ${e.product?.labels.join(' ') ?? ''}`
            .toLowerCase()
            .includes(token),
        ),
  ).sort((a, b) => rank(a.kind) - rank(b.kind));
  function add(
    kind: EquipmentKind,
    collectionId?: string,
    finishes?: Pick<PlacedItem, 'frameColor' | 'upholsteryColor'>,
  ) {
    if (!ready || !storage.loaded) return false;
    if (latest.current.items.length >= MAX_ITEMS) {
      notify(
        `Your room supports up to ${MAX_ITEMS} pieces. Remove one to add another.`,
      );
      return false;
    }
    if (modeRef.current !== 'build') {
      modeRef.current = 'build';
      api.current?.setMode('build');
      setMode('build');
    }
    setSelected(null);
    setPanel('equipment');
    setFeaturesOpen(false);
    return (
      api.current?.startPlacement(kind, {
        ...finishes,
        ...(collectionId ? { collectionId } : {}),
      }) || false
    );
  }
  function catalogueDown(
    e: ReactPointerEvent<HTMLButtonElement>,
    kind: EquipmentKind,
  ) {
    if (e.button !== 0) return;
    catalogueDrag.current = {
      pointerId: e.pointerId,
      kind,
      x: e.clientX,
      y: e.clientY,
      active: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function catalogueMove(e: ReactPointerEvent<HTMLButtonElement>) {
    const drag = catalogueDrag.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = Math.abs(e.clientX - drag.x),
      dy = Math.abs(e.clientY - drag.y);
    if (!drag.active && Math.hypot(dx, dy) > 8) {
      // Horizontal swipes still scroll the phone catalogue; drag upward to place a piece.
      if (e.pointerType === 'touch' && window.innerWidth <= 760 && dx > dy)
        return;
      if (!add(drag.kind)) {
        catalogueDrag.current = null;
        return;
      }
      drag.active = true;
    }
    if (drag.active) {
      e.preventDefault();
      api.current?.updatePlacement(e.clientX, e.clientY);
    }
  }
  function catalogueUp(e: ReactPointerEvent<HTMLButtonElement>) {
    const drag = catalogueDrag.current;
    if (drag?.pointerId === e.pointerId && drag.active) {
      suppressClickUntil.current = performance.now() + 500;
      api.current?.updatePlacement(e.clientX, e.clientY);
      const rect = canvasRef.current?.getBoundingClientRect();
      const inside =
        !!rect &&
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      if (isOverTrash(e.clientX, e.clientY) || !inside)
        api.current?.cancelPlacement();
      else api.current?.confirmPlacement();
    }
    catalogueDrag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function catalogueCancel(e: ReactPointerEvent<HTMLButtonElement>) {
    if (catalogueDrag.current?.active) api.current?.cancelPlacement();
    catalogueDrag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function rotate() {
    if (!item) return;
    const rotated = {
      ...item,
      rotation: (item.rotation + Math.PI / 2) % (Math.PI * 2),
    };
    if (!canPlace(rotated, layout.items, roomSize(layout))) {
      notify('Move this piece into a clearer space before rotating.');
      return;
    }
    commit({
      ...layout,
      items: layout.items.map((i) => (i.id === item.id ? rotated : i)),
    });
  }
  function duplicate() {
    if (item)
      add(item.kind, item.collectionId, {
        frameColor: item.frameColor,
        upholsteryColor: item.upholsteryColor,
      });
  }
  function remove() {
    if (!item) return;
    commit({ ...layout, items: layout.items.filter((i) => i.id !== item.id) });
    setSelected(null);
    notify('Equipment removed. Use Undo to bring it back.');
  }
  function undo() {
    api.current?.cancelPlacement();
    const previous = history.current.past.pop();
    if (!previous) return;
    history.current.future.push(structuredClone(latest.current));
    latest.current = previous;
    setLayout(previous);
    persist(previous);
    setSelected(null);
    setHistorySize({
      past: history.current.past.length,
      future: history.current.future.length,
    });
  }
  function redo() {
    api.current?.cancelPlacement();
    const next = history.current.future.pop();
    if (!next) return;
    history.current.past.push(structuredClone(latest.current));
    latest.current = next;
    setLayout(next);
    persist(next);
    setSelected(null);
    setHistorySize({
      past: history.current.past.length,
      future: history.current.future.length,
    });
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        document.querySelector('[role="dialog"]') ||
        (e.target instanceof HTMLElement &&
          (e.target.isContentEditable ||
            e.target.matches('input,select,textarea')))
      )
        return;
      if (e.code === 'Escape') {
        pendingRecording.current = false;
        if (recorder.current?.state === 'recording') recorder.current.stop();
        setCleanView(false);
        setSelected(null);
      }
      if (
        mode === 'build' &&
        storage.loaded &&
        (e.metaKey || e.ctrlKey) &&
        e.code === 'KeyZ'
      ) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  async function readImport(file?: File) {
    if (!file) return;
    try {
      if (file.size > 2_000_000)
        throw new Error('Choose a backup smaller than 2 MB.');
      const value = JSON.parse(await file.text());
      if (value?.layout) {
        const draft = validateState(value);
        const required = [
          draft.layout.muralId,
          ...(draft.layouts || []).map((entry) => entry.layout.muralId),
          ...draft.collection.map((c) => c.photoId),
        ].filter(Boolean);
        if (required.length) {
          const response = await fetch('/api/media');
          if (!response.ok)
            throw new Error('Connect to your account before restoring photos.');
          const media = (await response.json()) as { ids: string[] };
          const owned = new Set(media.ids);
          if (required.some((id) => !id || !owned.has(id)))
            throw new Error(
              'This private backup references photos from another account or photos that are unavailable. Restore it in the original account.',
            );
        }
        setPrivateImport(draft);
      } else setImportDraft(portableLayout(validateLayout(value)));
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'This layout could not be opened.',
      );
    }
    if (importInput.current) importInput.current.value = '';
  }
  function exportLayout() {
    download(
      new Blob([JSON.stringify(portableLayout(layout), null, 2)], {
        type: 'application/json',
      }),
      'gym-paradise.json',
    );
    notify(
      'Layout exported. Private photos, wishlist details and workout records are excluded.',
    );
  }
  async function capture() {
    setCapturing(true);
    try {
      const blob = await api.current?.capture();
      if (!blob) throw new Error();
      setShareOpen(false);
      setMedia(
        new File([blob], 'my-dream-gym.png', {
          type: blob.type || 'image/png',
        }),
      );
    } catch {
      notify(
        'Could not save a photo. You can use your device screenshot instead.',
      );
    } finally {
      setCapturing(false);
    }
  }
  function startTour() {
    setShareOpen(false);
    setMode('explore');
    setSelected(null);
    setCleanView(true);
    notify('Walk through your gym. Use Record tour to save a video.');
  }
  async function startRecording() {
    if (!canvasRef.current || recording || pendingRecording.current) return;
    if (
      !canvasRef.current.captureStream ||
      typeof MediaRecorder === 'undefined'
    ) {
      notify(
        'Video recording is unavailable in this browser. Use your iPhone screen recorder in tour view.',
      );
      return;
    }
    const mime = [
      'video/mp4;codecs=avc1.42E01E',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm',
    ].find((t) => MediaRecorder.isTypeSupported(t));
    if (!mime) {
      notify('Use your device screen recorder to capture a tour.');
      return;
    }
    let stream: MediaStream | null = null;
    try {
      pendingRecording.current = true;
      // Resize to the tour aspect ratio before the encoder takes its first frame.
      setShareOpen(false);
      setSelected(null);
      setMode('explore');
      setCleanView(true);
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      if (!canvasRef.current || !pendingRecording.current) return;
      pendingRecording.current = false;
      stream = canvasRef.current.captureStream(30);
      const r = new MediaRecorder(stream, {
          mimeType: mime,
          videoBitsPerSecond: 4_000_000,
        }),
        chunks: BlobPart[] = [];
      recorder.current = r;
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      r.onstop = () => {
        stream?.getTracks().forEach((t) => t.stop());
        if (recordTimer.current) clearInterval(recordTimer.current);
        setRecording(false);
        recorder.current = null;
        if (!chunks.length)
          notify('No frames were recorded. Try recording a longer tour.');
        if (chunks.length) {
          setMedia(
            new File(
              chunks,
              `my-dream-gym-tour.${mime.includes('mp4') ? 'mp4' : 'webm'}`,
              { type: mime.split(';')[0] },
            ),
          );
          setCleanView(false);
        }
      };
      r.onerror = () => {
        notify('Recording stopped. Try your device screen recorder.');
        if (r.state !== 'inactive') r.stop();
      };
      setRecordSeconds(0);
      setRecording(true);
      r.start(1000);
      let seconds = 0;
      recordTimer.current = setInterval(() => {
        seconds++;
        setRecordSeconds(seconds);
        if (seconds >= 60 && r.state === 'recording') r.stop();
      }, 1000);
    } catch {
      pendingRecording.current = false;
      stream?.getTracks().forEach((t) => t.stop());
      recorder.current = null;
      setRecording(false);
      if (recordTimer.current) clearInterval(recordTimer.current);
      notify('Could not start recording. Try your device screen recorder.');
    }
  }
  useEffect(
    () => () => {
      if (recordTimer.current) clearInterval(recordTimer.current);
      if (recorder.current?.state === 'recording') recorder.current.stop();
    },
    [],
  );
  async function wallArt(file?: File) {
    if (!file) return;
    setArtBusy(true);
    try {
      const blob = await normaliseImage(file),
        id = await uploadImage(blob);
      commit({ ...latest.current, mural: true, muralId: id });
      notify('Your artwork is on the statement wall.');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Could not upload wall art.');
    } finally {
      setArtBusy(false);
    }
  }
  function openFeatures(tab: 'collection' | 'progress' | 'research') {
    setFeatureTab(tab);
    setInspectId(selected);
    setFeaturesOpen(true);
  }
  function placeCollection(c: CollectionItem) {
    add(c.kind, c.id);
  }

  function updateJoystick(e: ReactPointerEvent<HTMLElement>) {
    if (joystickId.current !== e.pointerId) return;
    const r = e.currentTarget.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / 36,
      y = (e.clientY - r.top - r.height / 2) / 36;
    const len = Math.max(1, Math.hypot(x, y));
    x /= len;
    y /= len;
    setJoystick({ x, y });
    api.current?.joystick(x, y);
  }
  function stopJoystick(e: ReactPointerEvent<HTMLElement>) {
    if (joystickId.current !== e.pointerId) return;
    joystickId.current = null;
    setJoystick({ x: 0, y: 0 });
    api.current?.joystick(0, 0);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  const modeControls = (
    <fieldset className="mode-controls" aria-label="Gym view">
      <button
        className={mode === 'build' ? 'active' : ''}
        onClick={() => {
          setMode('build');
          setCleanView(false);
          setCeilingVisible(false);
          api.current?.setCeilingVisible(false);
        }}
        aria-pressed={mode === 'build'}
      >
        <Grid2X2 size={17} />
        Build
      </button>
      <button
        className={mode === 'explore' ? 'active' : ''}
        onClick={() => setMode('explore')}
        aria-pressed={mode === 'explore'}
      >
        <Footprints size={17} />
        Explore
      </button>
    </fieldset>
  );
  return (
    <main
      className={`gym-shell ${portrait ? 'portrait' : ''} ${mode} ${collapsed ? 'collapsed' : ''} ${customizerExpanded ? 'customizer-expanded' : ''} ${cleanView ? 'clean-view' : ''}`}
    >
      {studioKind && (
        <ProductViewer
          kind={studioKind}
          close={() => setStudioKind(null)}
          full={!ready || !storage.loaded || layout.items.length >= MAX_ITEMS}
          place={() => {
            if (add(studioKind)) setStudioKind(null);
          }}
        />
      )}
      <MachineFinishDialog
        item={item}
        layout={layout}
        onChange={commit}
        open={finishOpen}
        onOpenChange={setFinishOpen}
      />
      <header className="topbar">
        <div className="identity">
          <div className="brand">
            <Image
              unoptimized
              alt=""
              src="/favicon.svg"
              width={34}
              height={34}
            />
            <strong>
              GYM<span>PARADISE</span>
            </strong>
          </div>
          <button
            className="gym-name"
            onClick={() => {
              setDraftName(layout.name);
              setRenameOpen(true);
            }}
            aria-label={`Rename ${layout.name}`}
          >
            <span>{layout.name}</span>
            <ChevronDown size={14} />
          </button>
        </div>
        {modeControls}
        <div className="top-actions">
          <span className="save-state" title={saveStatus}>
            <CloudCheck size={17} />
            {saveStatus === 'Saved to your account' ? 'Saved' : saveStatus}
          </span>
          <button
            className="icon-button help-top"
            aria-label="Controls and help"
            onClick={() => setHelpOpen(true)}
          >
            <CircleHelp size={20} />
          </button>
          <button
            className="share-button"
            aria-label="Share gym"
            onClick={() => setShareOpen(true)}
          >
            <Share2 size={17} />
            <span>Share</span>
          </button>
        </div>
      </header>
      <div className="workspace">
        <nav className="tool-rail" aria-label="Studio tools">
          <button
            aria-pressed={!collapsed && panel === 'equipment'}
            onClick={() => toggleLibrary('equipment')}
          >
            <Dumbbell />
            Equipment
          </button>
          <button
            aria-pressed={!collapsed && panel === 'style'}
            onClick={() => toggleLibrary('style')}
          >
            <Paintbrush />
            Style
          </button>
          <button
            onClick={() => setLayoutsOpen(true)}
            disabled={!ready || !storage.loaded}
          >
            <Layers3 />
            Layouts
          </button>
          <button
            onClick={() => openFeatures('collection')}
            disabled={!storage.loaded}
          >
            <ScanLine />
            Collect
          </button>
          <button
            onClick={() => openFeatures('progress')}
            disabled={!storage.loaded}
          >
            <ChartNoAxesColumn />
            Training
          </button>
          <button className="help-nav" onClick={() => setHelpOpen(true)}>
            <CircleHelp />
            Help
          </button>
        </nav>
        <aside className="library" aria-label="Gym customisation">
          <div className="library-heading">
            <h1>{panel === 'equipment' ? 'Equipment' : 'Room style'}</h1>
            <button
              className="icon-button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse panel"
            >
              <PanelLeftClose size={18} />
            </button>
          </div>
          {panel === 'equipment' ? (
            <>
              <div className="library-controls">
                <label className="search-field">
                  <Search size={17} />
                  <input
                    type="search"
                    placeholder="Search machines"
                    aria-label="Search equipment"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>
                <label className="filter">
                  <select
                    aria-label="Filter equipment"
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as Category | Maker)
                    }
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c === 'All equipment' ? 'All types' : c}
                      </option>
                    ))}
                    <optgroup label="Brands">
                      {MAKERS.map((maker) => (
                        <option key={maker} value={maker}>
                          {maker}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  <ChevronDown size={15} />
                </label>
                <span className="results">
                  {visible.length} {visible.length === 1 ? 'item' : 'items'}
                </span>
                <button
                  aria-label="Favourites only"
                  title="Favourites only"
                  className="icon-button"
                  aria-pressed={likedOnly}
                  onClick={() => setLikedOnly(!likedOnly)}
                >
                  <Heart size={17} fill={likedOnly ? 'currentColor' : 'none'} />
                </button>
              </div>
              <div
                className="equipment-list"
                key={category + search + likedOnly}
              >
                {visible.map((e) => (
                  <div
                    className={`part ${placement?.item.kind === e.kind || item?.kind === e.kind ? 'is-selected' : ''}`}
                    key={e.kind}
                  >
                    <button
                      className="equipment-card"
                      onPointerDown={(event) => catalogueDown(event, e.kind)}
                      onPointerMove={catalogueMove}
                      onPointerUp={catalogueUp}
                      onPointerCancel={catalogueCancel}
                      onClick={() => {
                        if (performance.now() >= suppressClickUntil.current)
                          add(e.kind);
                      }}
                      disabled={
                        !ready ||
                        !storage.loaded ||
                        layout.items.length >= MAX_ITEMS
                      }
                      aria-label={`Preview ${e.name}`}
                      aria-describedby="placement-instructions"
                    >
                      <Image
                        unoptimized
                        width={480}
                        height={320}
                        src={`/equipment/${e.kind}.webp`}
                        draggable={false}
                        alt=""
                      />
                      {e.product && (
                        <span className="product-maker">{e.product.maker}</span>
                      )}
                      <strong>{e.name}</strong>
                      <small>
                        {e.width} × {e.depth} m
                      </small>
                      <span className="add-piece">
                        <Plus size={15} strokeWidth={2.4} />
                      </span>
                    </button>
                    {e.product && (
                      <button
                        type="button"
                        className="inspect-model"
                        disabled={!ready || !storage.loaded}
                        title="Inspect in 3D"
                        aria-label={`Inspect ${e.name} in 3D`}
                        onClick={() => setStudioKind(e.kind)}
                      >
                        <Box size={16} />
                      </button>
                    )}
                    <button
                      className="favourite"
                      aria-label={`Favourite ${e.name}`}
                      aria-pressed={liked.includes(e.kind)}
                      onClick={() => favourite(e.kind)}
                    >
                      <Heart
                        size={15}
                        fill={liked.includes(e.kind) ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                ))}
                {!visible.length && (
                  <div className="empty-search">
                    {likedOnly
                      ? 'No matching favourites'
                      : 'No matching equipment'}
                    <button
                      onClick={() => {
                        setSearch('');
                        setCategory('All equipment');
                        setLikedOnly(false);
                      }}
                    >
                      Show all equipment
                    </button>
                  </div>
                )}
              </div>
              <div className="panel-tip" id="placement-instructions">
                <MousePointer2 size={15} />
                {layout.items.length >= MAX_ITEMS
                  ? 'Room full. Remove a piece to add more.'
                  : 'Drag to the floor or tap to preview'}
              </div>
            </>
          ) : (
            <GymCustomizer
              layout={layout}
              onChange={commit}
              enabled={storage.loaded && ready}
              artBusy={artBusy}
              uploadArt={(file) => void wallArt(file)}
              expanded={customizerExpanded}
              onExpand={() => setCustomizerExpanded((v) => !v)}
              ceilingVisible={ceilingVisible}
              onCeiling={(v) => {
                setCeilingVisible(v);
                api.current?.setCeilingVisible(v);
              }}
              explore={() => {
                setMode('explore');
                setCustomizerExpanded(false);
              }}
            />
          )}
        </aside>
        <section
          className={`viewport tool-${buildTool} ${placement ? 'placing' : ''}`}
          aria-label="Interactive gym"
        >
          <canvas
            ref={canvasRef}
            style={{ pointerEvents: storage.loaded ? 'auto' : 'none' }}
            tabIndex={0}
            aria-label="3D gym. In Build, choose Orbit or Pan, or drag equipment to move it. Preview a library piece, choose a clear floor position, then Place. Arrow keys adjust a preview, R rotates it and Escape cancels. In Explore, use WASD or the movement control. Equipment can also be selected using the Room list."
          />
          {!ready && !error && (
            <div className="loading">
              <span className="loading-mark">
                <Dumbbell size={34} />
              </span>
              <strong>Opening your gym</strong>
              <p>A little space. A lot of possibility.</p>
              <LoaderCircle className="spin" size={19} />
            </div>
          )}
          {error && (
            <div className="loading error-state">
              <CircleHelp size={32} />
              <strong>Let’s get you back inside.</strong>
              <p>{error}</p>
              <button onClick={() => location.reload()}>Try again</button>
            </div>
          )}

          <div className="scene-top">
            <button
              className="scene-heading"
              aria-label="Room list and controls"
              onClick={() => setHelpOpen(true)}
            >
              <Box size={16} />
              {roomSize(layout).width} × {roomSize(layout).depth} m <i />
              {layout.items.length} pieces
              <ChevronDown size={14} />
            </button>
            {mode === 'build' ? (
              <>
                <div className="scene-tools">
                  <button
                    className="icon-button"
                    aria-label="Undo last change"
                    onClick={undo}
                    disabled={!storage.loaded || !historySize.past}
                  >
                    <Undo2 size={18} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label="Redo last change"
                    onClick={redo}
                    disabled={!storage.loaded || !historySize.future}
                  >
                    <Redo2 size={18} />
                  </button>
                  <span className="tool-separator" />
                  <button
                    className="icon-button"
                    aria-label="Reset camera view"
                    onClick={() => api.current?.resetView()}
                  >
                    <Expand size={18} />
                  </button>
                </div>
              </>
            ) : (
              <button
                className="training-shortcut"
                onClick={() => openFeatures('progress')}
              >
                <Dumbbell size={17} />
                Training log
              </button>
            )}
          </div>
          {mode === 'build' && !placement && !draggingItem && !item && (
            <fieldset className="camera-tools" aria-label="Camera controls">
              {(
                [
                  ['orbit', Orbit, 'Orbit'],
                  ['pan', Hand, 'Pan'],
                  ['plan', Scan, 'Plan'],
                ] as const
              ).map(([tool, Icon, name]) => (
                <button
                  key={tool}
                  aria-pressed={buildTool === tool}
                  onClick={() => {
                    setBuildTool(tool);
                    if (tool === 'plan') {
                      setCeilingVisible(false);
                      api.current?.setCeilingVisible(false);
                    }
                  }}
                >
                  <Icon size={17} />
                  {name}
                </button>
              ))}
              <span className="tool-separator" />
              <button
                className="icon-button"
                onClick={() => api.current?.zoom(-3)}
                aria-label="Zoom in"
              >
                <Plus size={18} />
              </button>
              <button
                className="icon-button"
                onClick={() => api.current?.zoom(3)}
                aria-label="Zoom out"
              >
                <Minus size={18} />
              </button>
            </fieldset>
          )}
          {mode === 'build' && placement && (
            <div className="placement-toolbar">
              <div>
                <strong>{EQUIPMENT[placement.item.kind].name}</strong>
                <output>
                  {placement.valid
                    ? 'Ready to place'
                    : placement.inside
                      ? 'Leave space around the machine'
                      : 'Move onto the gym floor'}
                </output>
              </div>
              <div className="placement-buttons">
                <button
                  onClick={() => api.current?.rotatePlacement()}
                  aria-label="Rotate preview 90 degrees"
                >
                  <RotateCw size={17} />
                  <span>Rotate</span>
                </button>
                <button
                  className="confirm-placement"
                  disabled={!placement.valid}
                  onClick={() => api.current?.confirmPlacement()}
                >
                  <Check size={17} />
                  Place
                </button>
                <button
                  onClick={() => api.current?.cancelPlacement()}
                  aria-label="Cancel placement"
                >
                  <X size={17} />
                </button>
              </div>
            </div>
          )}
          {mode === 'build' && (placement || draggingItem) && (
            <button
              ref={trashRef}
              className={`trash-drop ${trashHover ? 'over' : ''}`}
              onClick={() => api.current?.cancelPlacement()}
              aria-label={
                placement ? 'Discard preview' : 'Drop equipment here to delete'
              }
            >
              <Trash2 size={22} />
              <span>{placement ? 'Drop to discard' : 'Drop to delete'}</span>
            </button>
          )}
          {mode === 'build' && item && !placement && !draggingItem && (
            <div className="selection-card">
              <div>
                <span className="eyebrow">SELECTED EQUIPMENT</span>
                <strong>{EQUIPMENT[item.kind].name}</strong>
                <small>
                  {item.collectionId
                    ? storage.data.collection.find(
                        (c) => c.id === item.collectionId,
                      )?.name + ' · similar model'
                    : EQUIPMENT[item.kind].product
                      ? `${EQUIPMENT[item.kind].product?.maker} · independent model`
                      : 'Approximate model · drag to reposition'}
                </small>
              </div>
              <div className="selection-actions">
                <button
                  onClick={() => setFinishOpen(true)}
                  aria-label="Customise selected equipment colours"
                >
                  <Paintbrush size={17} />
                </button>
                <button
                  onClick={() => openFeatures('progress')}
                  aria-label="Open training log for selected machine"
                >
                  <Dumbbell size={17} />
                </button>
                <button
                  onClick={rotate}
                  aria-label="Rotate selected equipment 90 degrees"
                >
                  <RotateCw size={17} />
                  <span>Rotate</span>
                </button>
                <button
                  onClick={duplicate}
                  aria-label="Duplicate selected equipment"
                >
                  <Copy size={17} />
                </button>
                <button onClick={remove} aria-label="Remove selected equipment">
                  <Trash2 size={17} />
                </button>
                <button
                  onClick={() => setSelected(null)}
                  aria-label="Deselect equipment"
                >
                  <X size={17} />
                </button>
              </div>
              <fieldset
                className="nudge-controls"
                aria-label="Move selected equipment in half metre steps"
              >
                <span>Move</span>
                <button
                  onClick={() => move(item.id, item.x - 0.5, item.z)}
                  aria-label="Move left"
                >
                  <ArrowLeft size={15} />
                </button>
                <button
                  onClick={() => move(item.id, item.x, item.z + 0.5)}
                  aria-label="Move forward"
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  onClick={() => move(item.id, item.x, item.z - 0.5)}
                  aria-label="Move backward"
                >
                  <ArrowDown size={15} />
                </button>
                <button
                  onClick={() => move(item.id, item.x + 0.5, item.z)}
                  aria-label="Move right"
                >
                  <ArrowRight size={15} />
                </button>
              </fieldset>
            </div>
          )}
          {mode === 'explore' && (
            <>
              <fieldset
                className="joystick"
                aria-label="Movement control"
                onPointerDown={(e) => {
                  joystickId.current = e.pointerId;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateJoystick(e);
                }}
                onPointerMove={updateJoystick}
                onPointerUp={stopJoystick}
                onPointerCancel={stopJoystick}
              >
                <span className="joystick-ring" />
                <span
                  className="joystick-nub"
                  style={{
                    transform: `translate(${joystick.x * 30}px,${joystick.y * 30}px)`,
                  }}
                />
                <ArrowUp className="joystick-up" size={15} />
                <ArrowDown className="joystick-down" size={15} />
                <ArrowLeft className="joystick-left" size={15} />
                <ArrowRight className="joystick-right" size={15} />
              </fieldset>
              <button
                className="photo-button"
                onClick={capture}
                disabled={capturing || !ready}
                aria-label="Save a photo of your gym"
              >
                {capturing ? (
                  <LoaderCircle className="spin" />
                ) : (
                  <Camera size={23} />
                )}
              </button>
            </>
          )}
          {cleanView && (
            <button
              className="exit-tour"
              onClick={() => {
                pendingRecording.current = false;
                if (recording) recorder.current?.stop();
                setCleanView(false);
              }}
            >
              <X size={16} />
              Exit tour view
            </button>
          )}
          {cleanView && (
            <button
              className={`record-tour ${recording ? 'recording' : ''}`}
              onClick={() =>
                recording ? recorder.current?.stop() : void startRecording()
              }
            >
              <span />
              {recording ? `Stop · ${recordSeconds}s` : 'Record tour'}
            </button>
          )}
        </section>
      </div>
      {saveProblem && (
        <output className="sync-banner">
          <span>{saveStatus}</span>
          <button onClick={() => void storage.flush()}>Retry save</button>
          <button onClick={() => setShareOpen(true)}>Backup options</button>
        </output>
      )}
      {(!storage.loaded || storage.conflict || storage.draft) && (
        <output className="sync-banner">
          <span>{storage.status}</span>
          {!storage.loaded && !storage.draft && !storage.conflict && (
            <button onClick={() => void storage.reload()}>
              Retry connection
            </button>
          )}
          {storage.conflict && (
            <>
              <button
                onClick={() =>
                  download(
                    new Blob([JSON.stringify(storage.getSnapshot(), null, 2)], {
                      type: 'application/json',
                    }),
                    'gym-paradise-private-backup.json',
                  )
                }
              >
                Back up this draft
              </button>
              <button onClick={() => void storage.reload()}>
                Load cloud & review draft
              </button>
            </>
          )}
          {storage.draft && (
            <>
              <button onClick={storage.recoverDraft}>
                Restore this device’s draft
              </button>
              <button onClick={storage.dismissDraft}>Keep cloud version</button>
            </>
          )}
        </output>
      )}
      {notice && (
        <output className="toast" aria-live="polite">
          <CheckCheck size={18} />
          <span>{notice}</span>
          <button
            onClick={() => setNotice('')}
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </output>
      )}
      <input
        type="file"
        accept=".json,application/json"
        ref={importInput}
        className="sr-only"
        aria-label="Import gym layout file"
        onChange={(e) => readImport(e.target.files?.[0])}
      />
      <Dialog
        open={!!media}
        onOpenChange={(open) => {
          if (!open) setMedia(null);
        }}
      >
        <DialogContent className="gym-dialog capture-dialog">
          <DialogHeader>
            <DialogTitle>
              {media?.type.startsWith('video')
                ? 'Your gym tour'
                : 'Your gym photo'}
            </DialogTitle>
            <DialogDescription>
              Check the view before sharing. Uploaded wall art and signs are
              visible in the capture.
            </DialogDescription>
          </DialogHeader>
          {media &&
            mediaUrl &&
            (media.type.startsWith('video') ? (
              <video playsInline muted controls src={mediaUrl} />
            ) : (
              <Image
                unoptimized
                alt="Preview of your gym"
                src={mediaUrl}
                width={1280}
                height={720}
              />
            ))}
          {media &&
            typeof navigator !== 'undefined' &&
            navigator.canShare?.({ files: [media] }) && (
              <button
                className="primary-button"
                onClick={async () => {
                  try {
                    await navigator.share({
                      files: [media],
                      title: layout.name,
                    });
                  } catch (err) {
                    if (!(err instanceof Error && err.name === 'AbortError'))
                      notify('Could not share. Download a copy instead.');
                  }
                }}
              >
                Share to apps
              </button>
            )}
          <button
            className="dialog-option"
            onClick={() => media && download(media, media.name)}
          >
            <Download size={18} />
            Download {media?.type.startsWith('video') ? 'video' : 'photo'}
          </button>
        </DialogContent>
      </Dialog>
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="gym-dialog">
          <DialogHeader>
            <span className="dialog-icon">
              <Share2 />
            </span>
            <DialogTitle>Share your gym</DialogTitle>
            <DialogDescription>
              Take a photo, record a walkthrough, or bring your layout to
              another device.
            </DialogDescription>
          </DialogHeader>
          <button
            className="dialog-option"
            onClick={capture}
            disabled={!ready || capturing}
          >
            <Camera />
            <span>
              <strong>Take a gym photo</strong>
              <small>Capture your current 3D view</small>
            </span>
            <Download size={17} />
          </button>
          <label className="portrait-option">
            <input
              type="checkbox"
              checked={portrait}
              onChange={(e) => setPortrait(e.target.checked)}
            />
            Frame walkthroughs in vertical 9:16
          </label>
          <button className="dialog-option" onClick={startTour}>
            <Footprints />
            <span>
              <strong>Prepare a walkthrough</strong>
              <small>Walk through your gym without the editor</small>
            </span>
            <ArrowUpRight size={17} />
          </button>
          <button
            className="dialog-option"
            onClick={startRecording}
            disabled={!ready || recording}
          >
            <Camera />
            <span>
              <strong>Record a tour video</strong>
              <small>Up to 60 seconds · clean 3D view · no audio</small>
            </span>
          </button>
          <button className="dialog-option" onClick={exportLayout}>
            <Download />
            <span>
              <strong>Export layout</strong>
              <small>Keep a backup or transfer to another device</small>
            </span>
          </button>
          <button
            className="dialog-option"
            onClick={() => importInput.current?.click()}
          >
            <Upload />
            <span>
              <strong>Import layout</strong>
              <small>Open a Gym Paradise .json file</small>
            </span>
          </button>
          <button
            className="dialog-option"
            onClick={() =>
              download(
                new Blob([JSON.stringify(storage.getSnapshot(), null, 2)], {
                  type: 'application/json',
                }),
                'gym-paradise-private-backup.json',
              )
            }
          >
            <Download />
            <span>
              <strong>Private account backup</strong>
              <small>
                Includes saved layouts, wishlist and training. Photo references
                work in this account.
              </small>
            </span>
          </button>
          <p className="dialog-note">
            Your gym, collection and training sync through your signed-in
            account. Share downloaded photos, videos or layout files. Public
            visitor links are not enabled yet.
          </p>
        </DialogContent>
      </Dialog>
      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent className="gym-dialog">
          <DialogHeader>
            <DialogTitle>Give your gym a name.</DialogTitle>
            <DialogDescription>
              The gym name appears in the editor and exported layout.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draftName.trim()) return;
              commit({ ...layout, name: draftName.trim() });
              setRenameOpen(false);
            }}
          >
            <label className="field-label" htmlFor="gym-name">
              Gym name
            </label>
            <input
              id="gym-name"
              className="text-field"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              maxLength={60}
              required
            />
            <button className="primary-button" type="submit">
              Save name
              <Check size={17} />
            </button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="gym-dialog help-dialog">
          <DialogHeader>
            <DialogTitle>Controls and room list</DialogTitle>
            <DialogDescription>
              Select a machine below to centre it in the editor.
            </DialogDescription>
          </DialogHeader>
          <div className="help-grid">
            <div>
              <Grid2X2 />
              <strong>Build</strong>
              <p>
                Choose Orbit to turn the view or Pan to slide across the floor.
                Choose Plan for an overhead view. Pinch to zoom and use two
                fingers to pan. On a laptop, right-drag or hold Space to pan.
                Drag equipment from the library to preview and place it. Drop
                onto the bin to discard or delete. Undo brings a deleted piece
                back. You can also tap to preview, position it, then choose
                Place.
              </p>
            </div>
            <div>
              <Footprints />
              <strong>Explore</strong>
              <p>
                Use the thumbstick or W A S D to walk. Drag to look around.
                Arrow keys move forward/back and turn left/right.
              </p>
            </div>
          </div>
          <h3>In your gym · {layout.items.length} pieces</h3>
          <div className="room-list">
            {layout.items.map((i, index) => (
              <button
                key={i.id}
                onClick={() => {
                  setMode('build');
                  setSelected(i.id);
                  api.current?.focusItem(i.id);
                  setHelpOpen(false);
                }}
              >
                <span>{String(index + 1).padStart(2, '0')}</span>
                {EQUIPMENT[i.kind].name}
                <ArrowUpRight size={15} />
              </button>
            ))}
          </div>
          <p className="dialog-note">
            Equipment shapes and footprints are approximations. Tap nearby
            machines in Explore to log training. Your private gym saves to your
            account. Exported layouts exclude your collection photos and workout
            records.
          </p>
          <button
            className="reset-link"
            onClick={() => {
              setHelpOpen(false);
              setResetOpen(true);
            }}
          >
            <RotateCcw size={15} />
            Restore the starter gym
          </button>
        </DialogContent>
      </Dialog>

      {layoutsOpen && (
        <LayoutLibrary
          current={layout}
          layouts={storage.data.layouts || []}
          update={(layouts) =>
            storage.update((state) => ({ ...state, layouts }))
          }
          load={loadRoom}
          close={() => setLayoutsOpen(false)}
          showExample={() => {
            setLayoutsOpen(false);
            setExampleOpen(true);
          }}
        />
      )}
      <GymExampleDialog
        open={exampleOpen}
        onOpenChange={setExampleOpen}
        enabled={ready && storage.loaded}
        onLoad={() => loadRoom(EXAMPLE_LAYOUT)}
        onBackup={exportLayout}
        onDownload={() =>
          download(
            new Blob(
              [JSON.stringify(portableLayout(EXAMPLE_LAYOUT), null, 2)],
              { type: 'application/json' },
            ),
            'paradise-showcase.json',
          )
        }
      />
      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent className="gym-dialog">
          <DialogHeader>
            <DialogTitle>Restore the starter gym?</DialogTitle>
            <DialogDescription>
              This replaces your current layout. Export a backup first if you
              want to keep it. You can also Undo this change.
            </DialogDescription>
          </DialogHeader>
          <button
            className="primary-button"
            onClick={() => {
              commit(structuredClone(DEFAULT_LAYOUT));
              setSelected(null);
              setResetOpen(false);
              notify('Starter gym restored.');
            }}
          >
            Restore starter gym
          </button>
          <button className="dialog-option" onClick={exportLayout}>
            <Download />
            Export current layout first
          </button>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!importDraft}
        onOpenChange={(open) => {
          if (!open) setImportDraft(null);
        }}
      >
        <DialogContent className="gym-dialog">
          <DialogHeader>
            <DialogTitle>Open {importDraft?.name}?</DialogTitle>
            <DialogDescription>
              This replaces the current gym with {importDraft?.items.length}{' '}
              pieces from your file. The change can be undone.
            </DialogDescription>
          </DialogHeader>
          <button
            className="primary-button"
            onClick={() => {
              if (importDraft) commit(importDraft);
              setImportDraft(null);
              setShareOpen(false);
              setSelected(null);
              notify('Your gym is ready.');
            }}
          >
            Open imported gym
          </button>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!privateImport}
        onOpenChange={(open) => {
          if (!open) setPrivateImport(null);
        }}
      >
        <DialogContent className="gym-dialog">
          <DialogHeader>
            <DialogTitle>Restore private backup?</DialogTitle>
            <DialogDescription>
              Replace your gym, collection and training with{' '}
              {privateImport?.collection.length} wishlist machines and{' '}
              {privateImport?.sets.length} sets. Uploaded photo references work
              only in their original account.
            </DialogDescription>
          </DialogHeader>
          <button
            className="primary-button"
            disabled={!storage.loaded}
            onClick={() => {
              if (!privateImport) return;
              try {
                storage.update(() => privateImport);
                latest.current = privateImport.layout;
                setLayout(privateImport.layout);
                history.current = { past: [], future: [] };
                setHistorySize({ past: 0, future: 0 });
                setSelected(null);
                setPrivateImport(null);
                setShareOpen(false);
                notify('Private backup restored.');
              } catch (e) {
                notify(
                  e instanceof Error
                    ? e.message
                    : 'Could not restore this backup.',
                );
              }
            }}
          >
            Restore this backup
          </button>
        </DialogContent>
      </Dialog>
      {featuresOpen && storage.loaded && (
        <GymFeatures
          key={featureTab}
          open={featuresOpen}
          onOpenChange={setFeaturesOpen}
          initialTab={featureTab}
          collection={storage.data.collection}
          sets={storage.data.sets}
          items={layout.items}
          activeItem={layout.items.find((i) => i.id === inspectId)}
          onAddCollection={storage.addCollection}
          onPlace={placeCollection}
          onAddSet={storage.addSet}
          onDeleteSet={storage.deleteSet}
          notify={notify}
        />
      )}
    </main>
  );
}
