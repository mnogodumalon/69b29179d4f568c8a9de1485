import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Notiz } from '@/types/app';
import { LOOKUP_OPTIONS } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { NotizDialog } from '@/components/dialogs/NotizDialog';
import { NotizViewDialog } from '@/components/dialogs/NotizViewDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatCard } from '@/components/StatCard';
import { formatDate } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  AlertCircle, Plus, StickyNote, CheckCircle2, Circle,
  Trash2, Pencil, Search, Calendar, Tag, ChevronDown, ChevronRight,
  Flag, ListChecks, Inbox
} from 'lucide-react';

const CATEGORIES = LOOKUP_OPTIONS.notiz?.kategorie ?? [];
const PRIORITIES = LOOKUP_OPTIONS.notiz?.prioritaet ?? [];

const PRIORITY_COLORS: Record<string, string> = {
  hoch: 'bg-red-100 text-red-700 border-red-200',
  mittel: 'bg-amber-100 text-amber-700 border-amber-200',
  niedrig: 'bg-emerald-100 text-emerald-700 border-emerald-200',
};

const CATEGORY_COLORS: Record<string, string> = {
  privat: 'bg-violet-500',
  arbeit: 'bg-blue-500',
  ideen: 'bg-amber-500',
  aufgaben: 'bg-rose-500',
  einkauf: 'bg-emerald-500',
  sonstiges: 'bg-slate-400',
};

const CATEGORY_BG: Record<string, string> = {
  privat: 'bg-violet-50 border-violet-100',
  arbeit: 'bg-blue-50 border-blue-100',
  ideen: 'bg-amber-50 border-amber-100',
  aufgaben: 'bg-rose-50 border-rose-100',
  einkauf: 'bg-emerald-50 border-emerald-100',
  sonstiges: 'bg-slate-50 border-slate-100',
};

export default function DashboardOverview() {
  const { notiz, loading, error, fetchAll } = useDashboardData();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<Notiz | null>(null);
  const [viewRecord, setViewRecord] = useState<Notiz | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Notiz | null>(null);
  const [search, setSearch] = useState('');
  const [filterPriority, setFilterPriority] = useState<string>('');
  const [filterDone, setFilterDone] = useState<'all' | 'open' | 'done'>('all');
  const [collapsedCats, setCollapsedCats] = useState<Set<string>>(new Set());
  const [presetCategory, setPresetCategory] = useState<string | undefined>(undefined);

  const toggleCollapse = useCallback((cat: string) => {
    setCollapsedCats(prev => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  }, []);

  const filtered = useMemo(() => {
    let list = notiz;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(n =>
        n.fields.titel?.toLowerCase().includes(q) ||
        n.fields.inhalt?.toLowerCase().includes(q)
      );
    }
    if (filterPriority) {
      list = list.filter(n => n.fields.prioritaet?.key === filterPriority);
    }
    if (filterDone === 'open') list = list.filter(n => !n.fields.erledigt);
    if (filterDone === 'done') list = list.filter(n => n.fields.erledigt);
    return list;
  }, [notiz, search, filterPriority, filterDone]);

  const grouped = useMemo(() => {
    const map: Record<string, Notiz[]> = {};
    for (const cat of CATEGORIES) map[cat.key] = [];
    map['__none__'] = [];
    for (const n of filtered) {
      const key = n.fields.kategorie?.key ?? '__none__';
      if (map[key]) map[key].push(n);
      else map['__none__'].push(n);
    }
    return map;
  }, [filtered]);

  const stats = useMemo(() => {
    const total = notiz.length;
    const done = notiz.filter(n => n.fields.erledigt).length;
    const hoch = notiz.filter(n => n.fields.prioritaet?.key === 'hoch' && !n.fields.erledigt).length;
    const today = new Date().toISOString().slice(0, 10);
    const dueToday = notiz.filter(n => n.fields.datum === today && !n.fields.erledigt).length;
    return { total, done, hoch, dueToday };
  }, [notiz]);

  const handleToggleDone = useCallback(async (n: Notiz, e: React.MouseEvent) => {
    e.stopPropagation();
    await LivingAppsService.updateNotizEntry(n.record_id, { erledigt: !n.fields.erledigt });
    fetchAll();
  }, [fetchAll]);

  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteNotizEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    fetchAll();
  }, [deleteTarget, fetchAll]);

  const openCreate = useCallback((categoryKey?: string) => {
    setEditRecord(null);
    setPresetCategory(categoryKey);
    setDialogOpen(true);
  }, []);

  const openEdit = useCallback((n: Notiz, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditRecord(n);
    setPresetCategory(undefined);
    setDialogOpen(true);
  }, []);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const defaultValuesForDialog = editRecord
    ? editRecord.fields
    : presetCategory
      ? { kategorie: LOOKUP_OPTIONS.notiz?.kategorie?.find(o => o.key === presetCategory) }
      : undefined;

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Meine Notizen</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{stats.total} Notizen gesamt</p>
        </div>
        <Button onClick={() => openCreate()} className="shrink-0 gap-2">
          <Plus size={16} className="shrink-0" />
          Neue Notiz
        </Button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Gesamt"
          value={String(stats.total)}
          description="Notizen"
          icon={<StickyNote size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Erledigt"
          value={String(stats.done)}
          description={`von ${stats.total}`}
          icon={<CheckCircle2 size={18} className="text-emerald-500" />}
        />
        <StatCard
          title="Hohe Priorität"
          value={String(stats.hoch)}
          description="Offen"
          icon={<Flag size={18} className="text-red-500" />}
        />
        <StatCard
          title="Heute fällig"
          value={String(stats.dueToday)}
          description="Aufgaben"
          icon={<Calendar size={18} className="text-blue-500" />}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
          <Input
            placeholder="Suchen..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-8 h-8 text-sm"
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {(['all', 'open', 'done'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilterDone(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterDone === f
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {f === 'all' ? 'Alle' : f === 'open' ? 'Offen' : 'Erledigt'}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5 flex-wrap">
          <button
            onClick={() => setFilterPriority('')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              !filterPriority ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            Alle Prioritäten
          </button>
          {PRIORITIES.map(p => (
            <button
              key={p.key}
              onClick={() => setFilterPriority(filterPriority === p.key ? '' : p.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                filterPriority === p.key
                  ? PRIORITY_COLORS[p.key] ?? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80 border-transparent'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Kanban by category */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 text-muted-foreground">
          <Inbox size={48} />
          <p className="text-sm font-medium">Keine Notizen gefunden</p>
          <Button variant="outline" size="sm" onClick={() => openCreate()}>
            <Plus size={14} className="mr-1" /> Notiz erstellen
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {CATEGORIES.filter(cat => grouped[cat.key]?.length > 0).map(cat => {
            const notes = grouped[cat.key];
            const isCollapsed = collapsedCats.has(cat.key);
            const doneCount = notes.filter(n => n.fields.erledigt).length;
            return (
              <div key={cat.key} className={`rounded-2xl border overflow-hidden ${CATEGORY_BG[cat.key] ?? 'bg-muted/30 border-border'}`}>
                {/* Category header */}
                <div
                  className="flex items-center justify-between px-4 py-3 cursor-pointer select-none"
                  onClick={() => toggleCollapse(cat.key)}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-3 h-3 rounded-full shrink-0 ${CATEGORY_COLORS[cat.key] ?? 'bg-slate-400'}`} />
                    <span className="font-semibold text-sm truncate">{cat.label}</span>
                    <span className="text-xs text-muted-foreground font-normal">{doneCount}/{notes.length}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={e => { e.stopPropagation(); openCreate(cat.key); }}
                      className="p-1 rounded-lg hover:bg-black/10 transition-colors"
                      title="Neue Notiz in dieser Kategorie"
                    >
                      <Plus size={14} />
                    </button>
                    {isCollapsed ? <ChevronRight size={14} className="text-muted-foreground" /> : <ChevronDown size={14} className="text-muted-foreground" />}
                  </div>
                </div>

                {/* Notes grid */}
                {!isCollapsed && (
                  <div className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {notes.map(n => (
                      <NoteCard
                        key={n.record_id}
                        note={n}
                        onToggleDone={handleToggleDone}
                        onEdit={openEdit}
                        onDelete={e => { e.stopPropagation(); setDeleteTarget(n); }}
                        onClick={() => setViewRecord(n)}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Uncategorized */}
          {(grouped['__none__']?.length ?? 0) > 0 && (
            <div className="rounded-2xl border bg-slate-50 border-slate-100 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 cursor-pointer select-none" onClick={() => toggleCollapse('__none__')}>
                <div className="flex items-center gap-2.5">
                  <Tag size={14} className="text-muted-foreground shrink-0" />
                  <span className="font-semibold text-sm">Ohne Kategorie</span>
                  <span className="text-xs text-muted-foreground">{grouped['__none__'].length}</span>
                </div>
                {collapsedCats.has('__none__') ? <ChevronRight size={14} className="text-muted-foreground" /> : <ChevronDown size={14} className="text-muted-foreground" />}
              </div>
              {!collapsedCats.has('__none__') && (
                <div className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {grouped['__none__'].map(n => (
                    <NoteCard
                      key={n.record_id}
                      note={n}
                      onToggleDone={handleToggleDone}
                      onEdit={openEdit}
                      onDelete={e => { e.stopPropagation(); setDeleteTarget(n); }}
                      onClick={() => setViewRecord(n)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Dialogs */}
      <NotizDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); setPresetCategory(undefined); }}
        onSubmit={async (fields) => {
          if (editRecord) {
            await LivingAppsService.updateNotizEntry(editRecord.record_id, fields);
          } else {
            await LivingAppsService.createNotizEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={defaultValuesForDialog}
        enablePhotoScan={AI_PHOTO_SCAN['Notiz']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Notiz']}
      />

      {viewRecord && (
        <NotizViewDialog
          open={!!viewRecord}
          onClose={() => setViewRecord(null)}
          record={viewRecord}
          onEdit={(r) => { setViewRecord(null); setEditRecord(r as Notiz); setDialogOpen(true); }}
        />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Notiz löschen"
        description={`„${deleteTarget?.fields.titel ?? 'Notiz'}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

interface NoteCardProps {
  note: Notiz;
  onToggleDone: (n: Notiz, e: React.MouseEvent) => void;
  onEdit: (n: Notiz, e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
  onClick: () => void;
}

function NoteCard({ note, onToggleDone, onEdit, onDelete, onClick }: NoteCardProps) {
  const prioKey = note.fields.prioritaet?.key ?? '';
  const prioLabel = note.fields.prioritaet?.label;
  const isDone = !!note.fields.erledigt;

  return (
    <div
      onClick={onClick}
      className={`group rounded-xl border bg-white shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col gap-2 p-3 overflow-hidden ${isDone ? 'opacity-60' : ''}`}
    >
      {/* Top row: done toggle + title + actions */}
      <div className="flex items-start gap-2 min-w-0">
        <button
          onClick={(e) => onToggleDone(note, e)}
          className="mt-0.5 shrink-0 text-muted-foreground hover:text-primary transition-colors"
          title={isDone ? 'Als offen markieren' : 'Als erledigt markieren'}
        >
          {isDone
            ? <CheckCircle2 size={16} className="text-emerald-500" />
            : <Circle size={16} />
          }
        </button>
        <span className={`flex-1 font-medium text-sm leading-snug truncate min-w-0 ${isDone ? 'line-through text-muted-foreground' : ''}`}>
          {note.fields.titel ?? '(Kein Titel)'}
        </span>
        <div className="flex gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => onEdit(note, e)}
            className="p-1 rounded hover:bg-accent transition-colors"
            title="Bearbeiten"
          >
            <Pencil size={12} />
          </button>
          <button
            onClick={onDelete}
            className="p-1 rounded hover:bg-destructive/10 transition-colors"
            title="Löschen"
          >
            <Trash2 size={12} className="text-destructive" />
          </button>
        </div>
      </div>

      {/* Content preview */}
      {note.fields.inhalt && (
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed pl-6">
          {note.fields.inhalt}
        </p>
      )}

      {/* Footer: date + priority */}
      <div className="flex items-center gap-2 flex-wrap pl-6 mt-auto">
        {note.fields.datum && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Calendar size={10} className="shrink-0" />
            {formatDate(note.fields.datum)}
          </span>
        )}
        {prioLabel && (
          <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full border ${PRIORITY_COLORS[prioKey] ?? 'bg-muted text-muted-foreground border-transparent'}`}>
            {prioLabel}
          </span>
        )}
        {note.fields.anhaenge && (
          <span className="text-[10px] text-muted-foreground">📎</span>
        )}
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-12 rounded-xl" />
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
