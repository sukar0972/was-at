'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchLocations, createLocation, updateLocation, deleteLocation, fetchVisitStats, fetchVisits } from '@/lib/client';
import { ShortcutSetupModal } from '@/components/ShortcutSetup';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Modal } from '@/components/Modal';
import {
  CalendarDaysIcon, MapPinIcon, ArrowTrendingUpIcon, FireIcon,   PlusIcon, PencilSquareIcon, TrashIcon, ChevronLeftIcon, ChevronRightIcon, ClockIcon, DevicePhoneMobileIcon,
} from '@heroicons/react/24/outline';

const pad = (n) => String(n).padStart(2, '0');
const dateKey = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const keyOf = (date) => dateKey(date.getFullYear(), date.getMonth(), date.getDate());
const heat = (count, max) => (count > 0 ? `rgba(var(--vt-accent-rgb), ${Math.max(0.18, count / max).toFixed(2)})` : undefined);

function monthCells(year, month) {
  const cells = Array(new Date(year, month, 1).getDay()).fill(null);
  const days = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= days; d++) cells.push(d);
  return cells;
}

function Metric({ label, value, icon: Icon, loading }) {
  return (
    <div className="d-flex align-items-center gap-3">
      <span className="vt-avatar"><Icon className="vt-i-sm" /></span>
      <div>
        <div className="vt-metric-value text-truncate" style={{ maxWidth: '12rem' }}>
          {loading ? <span className="placeholder col-6 rounded" style={{ width: '2.5rem' }} /> : value}
        </div>
        <div className="vt-metric-label">{label}</div>
      </div>
    </div>
  );
}

function PeriodNav({ label, onPrev, onNext, onToday }) {
  return (
    <div className="d-flex align-items-center gap-2">
      <div className="btn-group btn-group-sm">
        <button type="button" className="btn btn-outline-secondary" onClick={onPrev} aria-label="Previous"><ChevronLeftIcon className="vt-i-xs" /></button>
        <button type="button" className="btn btn-outline-secondary" onClick={onNext} aria-label="Next"><ChevronRightIcon className="vt-i-xs" /></button>
      </div>
      <h3 className="h6 mb-0 fw-semibold">{label}</h3>
      {onToday && <button type="button" className="btn btn-sm btn-outline-secondary ms-auto" onClick={onToday}>Today</button>}
    </div>
  );
}

function CalendarYear({ currentDate, stats, onSelectMonth }) {
  const year = currentDate.getFullYear();
  const max = Math.max(1, ...Object.values(stats || {}));
  return (
    <div className="row g-3">
      {Array.from({ length: 12 }, (_, m) => (
        <div key={m} className="col-12 col-sm-6 col-xl-4">
          <button type="button" onClick={() => onSelectMonth(m)} className="vt-month-card card w-100 p-3 h-100">
            <div className="small fw-semibold mb-2">{new Date(year, m, 1).toLocaleString('default', { month: 'long' })}</div>
            <div className="vt-mini">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={`h${i}`} className="text-body-secondary">{d}</div>)}
              {monthCells(year, m).map((day, i) => {
                if (!day) return <div key={i} />;
                const key = dateKey(year, m, day);
                const count = stats?.[key] || 0;
                return <div key={i} title={`${key}: ${count} visit${count === 1 ? '' : 's'}`} style={{ background: heat(count, max) || 'var(--vt-heat-0)' }}>{day}</div>;
              })}
            </div>
          </button>
        </div>
      ))}
    </div>
  );
}

function CalendarMonth({ currentDate, stats, onSelectDay }) {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const max = Math.max(1, ...Object.values(stats || {}));
  const todayKey = keyOf(new Date());
  return (
    <div className="vt-cal">
      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <div key={d} className="vt-cal-head">{d}</div>)}
      {monthCells(year, month).map((day, i) => {
        if (!day) return <div key={i} />;
        const key = dateKey(year, month, day);
        const count = stats?.[key] || 0;
        return (
          <button
            key={i}
            type="button"
            onClick={() => onSelectDay(key)}
            className={`vt-day ${key === todayKey ? 'today' : ''}`}
            style={count ? { background: heat(count, max) } : undefined}
            aria-label={`${key}, ${count} visits`}
          >
            <span>{day}</span>
            {count > 0 && <span className="count">{count}</span>}
          </button>
        );
      })}
    </div>
  );
}

function CalendarWeek({ currentDate, stats, onSelectDay }) {
  const start = new Date(currentDate);
  start.setDate(start.getDate() - start.getDay());
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  return (
    <ul className="list-group">
      {days.map(day => {
        const key = keyOf(day);
        const count = stats?.[key] || 0;
        return (
          <li key={key} className="list-group-item list-group-item-action d-flex align-items-center gap-3" role="button" onClick={() => onSelectDay(key)}>
            <div className="text-center" style={{ width: '3rem' }}>
              <div className="vt-xs text-body-secondary text-uppercase">{day.toLocaleDateString('default', { weekday: 'short' })}</div>
              <div className="fs-5 fw-semibold lh-1">{day.getDate()}</div>
            </div>
            {count > 0
              ? <span className="badge rounded-pill text-bg-success">{count} visit{count !== 1 ? 's' : ''}</span>
              : <span className="text-body-secondary small">No visits</span>}
          </li>
        );
      })}
    </ul>
  );
}

function VisitDetailModal({ date, visits, isLoading, onClose }) {
  const label = new Date(`${date}T00:00:00`).toLocaleDateString('default', { weekday: 'long', month: 'long', day: 'numeric' });
  return (
    <Modal title={label} onClose={onClose}>
      <div className="modal-body">
        {isLoading ? <div className="text-body-secondary small">Loading…</div>
          : visits.length === 0 ? <p className="text-body-secondary small mb-0">No visits recorded for this day.</p>
          : (
            <ul className="list-group">
              {visits.map(v => (
                <li key={v.id} className="list-group-item d-flex align-items-center gap-3">
                  <ClockIcon className="vt-i-sm text-body-secondary" />
                  <div>
                    <div className="fw-medium">{v.location_name}</div>
                    <div className="vt-xs text-body-secondary font-monospace">
                      {new Date(v.visited_at || v.timestamp).toLocaleTimeString('default', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
      </div>
    </Modal>
  );
}

function LocationsCard() {
  const queryClient = useQueryClient();
  const { data: locations = [], isLoading } = useQuery({ queryKey: ['locations'], queryFn: fetchLocations });
  const [editing, setEditing] = useState(null); // null | 'new' | location id
  const [form, setForm] = useState({ name: '', address: '' });
  const [shortcutFor, setShortcutFor] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const done = () => { queryClient.invalidateQueries({ queryKey: ['locations'] }); setEditing(null); setForm({ name: '', address: '' }); };
  const createMut = useMutation({ mutationFn: createLocation, onSuccess: done });
  const updateMut = useMutation({ mutationFn: ({ id, data }) => updateLocation(id, data), onSuccess: done });
  const deleteMut = useMutation({
    mutationFn: deleteLocation,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['locations'] }); queryClient.invalidateQueries({ queryKey: ['stats'] }); setDeleteId(null); },
  });
  const saving = createMut.isPending || updateMut.isPending;
  const error = createMut.error || updateMut.error;

  const submit = (e) => {
    e.preventDefault();
    const data = { name: form.name, address: form.address };
    if (editing === 'new') createMut.mutate(data);
    else updateMut.mutate({ id: editing, data });
  };

  const formRow = (
    <form onSubmit={submit} className="list-group-item bg-body-tertiary">
      <div className="small fw-semibold mb-2">{editing === 'new' ? 'Add location' : 'Edit location'}</div>
      {error && <div className="alert alert-danger py-1 px-2 small mb-2">{error.message}</div>}
      <input className="form-control form-control-sm mb-2" placeholder="Name (e.g. Gym, Office)" maxLength={100} required autoFocus
        value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
      <input className="form-control form-control-sm mb-2" placeholder="Address or note (optional)"
        value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
      <div className="d-flex gap-2">
        <button type="submit" className="btn btn-sm btn-primary flex-grow-1" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setEditing(null)}>Cancel</button>
      </div>
    </form>
  );

  return (
    <div className="card h-100">
      <div className="card-header d-flex align-items-center justify-content-between py-3">
        <div>
          <h2 className="h6 mb-0">Locations</h2>
          <p className="vt-xs text-body-secondary mb-0">Places you check in to.</p>
        </div>
        <button type="button" className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1" disabled={editing !== null}
          onClick={() => { setEditing('new'); setForm({ name: '', address: '' }); }}>
          <PlusIcon className="vt-i-xs" />Add
        </button>
      </div>

      <ul className="list-group list-group-flush">
        {editing === 'new' && formRow}
        {isLoading && <li className="list-group-item text-body-secondary small">Loading…</li>}
        {!isLoading && locations.length === 0 && editing !== 'new' && (
          <li className="list-group-item text-center text-body-secondary small py-4">
            <MapPinIcon className="vt-i mb-1" /><br />No locations yet.
          </li>
        )}
        {locations.map(loc => editing === loc.id ? <div key={loc.id}>{formRow}</div> : (
          <li key={loc.id} className="list-group-item">
            <div className="d-flex align-items-start gap-2">
              <div className="flex-grow-1 min-w-0">
                <div className="fw-semibold text-truncate">{loc.name}</div>
                {loc.address && <div className="vt-xs text-body-secondary text-truncate">{loc.address}</div>}
              </div>
              <span className="badge rounded-pill text-bg-light border fw-medium">{loc.visit_count} visits</span>
            </div>
            <div className="d-flex align-items-center gap-1 mt-2">
              <button type="button" className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1 py-0" onClick={() => setShortcutFor(loc.name)} title="Set up an iOS Shortcut for this location">
                <DevicePhoneMobileIcon className="vt-i-xs" />
                <span className="vt-xs">Shortcut setup</span>
              </button>
              <button type="button" className="btn btn-sm btn-link text-body-secondary ms-auto p-1" aria-label={`Edit ${loc.name}`}
                onClick={() => { setEditing(loc.id); setForm({ name: loc.name || '', address: loc.address || '' }); }}>
                <PencilSquareIcon className="vt-i-sm" />
              </button>
              <button type="button" className="btn btn-sm btn-link text-danger p-1" aria-label={`Delete ${loc.name}`} onClick={() => setDeleteId(loc.id)}>
                <TrashIcon className="vt-i-sm" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="card-footer small text-body-secondary d-flex align-items-center gap-2">
        <DevicePhoneMobileIcon className="vt-i-sm flex-shrink-0" />
        <span>Log visits automatically: open <strong>Shortcut setup</strong> on a location.</span>
      </div>

      {shortcutFor && <ShortcutSetupModal locationName={shortcutFor} onClose={() => setShortcutFor(null)} />}
      {deleteId && (
        <ConfirmDialog
          title="Delete location"
          message="This also removes the visit history for this location. This cannot be undone."
          isDestructive
          confirmLabel="Delete"
          onConfirm={() => deleteMut.mutate(deleteId)}
          onCancel={() => setDeleteId(null)}
        />
      )}
    </div>
  );
}

export function Dashboard() {
  const [viewMode, setViewMode] = useState('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(null);

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['stats', viewMode, keyOf(currentDate)],
    queryFn: () => fetchVisitStats({ viewMode, currentDate }),
    staleTime: 30000,
  });
  const { data: dayVisits = [], isLoading: dayLoading } = useQuery({
    queryKey: ['visits', selectedDay],
    queryFn: () => fetchVisits({ start: selectedDay, end: selectedDay }),
    enabled: !!selectedDay,
  });

  const summary = statsData?.summary;
  const visitStats = statsData?.stats || {};

  const shift = (dir) => {
    const d = new Date(currentDate);
    if (viewMode === 'year') d.setFullYear(d.getFullYear() + dir);
    else if (viewMode === 'month') { d.setDate(1); d.setMonth(d.getMonth() + dir); }
    else d.setDate(d.getDate() + dir * 7);
    setCurrentDate(d);
  };

  const weekStart = new Date(currentDate);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  const periodLabel = viewMode === 'year'
    ? String(currentDate.getFullYear())
    : viewMode === 'month'
      ? currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })
      : `${weekStart.toLocaleDateString('default', { month: 'short', day: 'numeric' })} – ${weekEnd.toLocaleDateString('default', { month: 'short', day: 'numeric', year: 'numeric' })}`;

  return (
    <div className="container-xxl px-0">
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
        <div>
          <h1 className="vt-title mb-0">Visit dashboard</h1>
          <p className="text-body-secondary mb-0 vt-xs">Your check-ins, streaks and favourite places</p>
        </div>
        <nav aria-label="Breadcrumb">
          <ol className="breadcrumb mb-0 vt-xs"><li className="breadcrumb-item text-body-secondary">Home</li><li className="breadcrumb-item active fw-semibold text-body" aria-current="page">Dashboard</li></ol>
        </nav>
      </div>

      <section className="card mb-4" aria-label="Summary">
        <div className="card-body d-flex flex-wrap vt-metrics">
          <Metric label="This week" value={summary?.thisWeek ?? '—'} icon={CalendarDaysIcon} loading={statsLoading} />
          <Metric label="Week streak" value={summary?.currentStreak ? `${summary.currentStreak} wk${summary.currentStreak === 1 ? '' : 's'}` : '—'} icon={FireIcon} loading={statsLoading} />
          <Metric label="Most visited" value={summary?.mostVisited ?? '—'} icon={MapPinIcon} loading={statsLoading} />
          <Metric label="Weekly average" value={summary?.weeklyAverage ?? '—'} icon={ArrowTrendingUpIcon} loading={statsLoading} />
        </div>
      </section>

      <div className="row g-4">
        <div className="col-12 col-lg-8">
          <div className="card">
            <div className="card-header py-3 d-flex flex-wrap align-items-center gap-3">
              <div className="btn-group btn-group-sm" role="group" aria-label="View">
                {['year', 'month', 'week'].map(mode => (
                  <button key={mode} type="button" aria-pressed={viewMode === mode}
                    className={`btn text-capitalize ${viewMode === mode ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => setViewMode(mode)}>{mode}</button>
                ))}
              </div>
              <div className="flex-grow-1">
                <PeriodNav label={periodLabel} onPrev={() => shift(-1)} onNext={() => shift(1)} onToday={() => setCurrentDate(new Date())} />
              </div>
            </div>
            <div className="card-body">
              {viewMode === 'year' && (
                <CalendarYear currentDate={currentDate} stats={visitStats}
                  onSelectMonth={(m) => { setCurrentDate(new Date(currentDate.getFullYear(), m, 1)); setViewMode('month'); }} />
              )}
              {viewMode === 'month' && <CalendarMonth currentDate={currentDate} stats={visitStats} onSelectDay={setSelectedDay} />}
              {viewMode === 'week' && <CalendarWeek currentDate={currentDate} stats={visitStats} onSelectDay={setSelectedDay} />}
            </div>
          </div>
        </div>
        <div className="col-12 col-lg-4">
          <LocationsCard />
        </div>
      </div>

      {selectedDay && <VisitDetailModal date={selectedDay} visits={dayVisits} isLoading={dayLoading} onClose={() => setSelectedDay(null)} />}
    </div>
  );
}
