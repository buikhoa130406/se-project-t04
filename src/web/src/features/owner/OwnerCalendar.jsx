import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { localTime, message, money, ownerRequest } from './schedule-api.js';
import './schedule.css';

const labels = { AVAILABLE: 'Trống', HELD: 'Đang giữ', BOOKED: 'Đã đặt', BLOCKED: 'Đã khóa' };

export function SlotGrid({ courts, selected, onPick, direct = false, serverNow }) {
  return courts.map(court => <section key={court.courtId}>
    <h3>{court.courtName}</h3>
    <div className="slot-grid">
      {court.slots.map(slot => {
        const pressed = selected.some(item => item.courtId === court.courtId && item.startTime === slot.startTime);
        const past = Date.parse(slot.startTime) <= Date.parse(serverNow);
        return <button key={slot.startTime} type="button" aria-pressed={pressed}
          disabled={past || (direct && slot.status !== 'AVAILABLE')}
          onClick={() => onPick(court.courtId, slot)}>
          {localTime(slot.startTime)} – {localTime(slot.endTime)}
          <small>{past ? 'Đã qua' : labels[slot.status]} {direct && slot.status === 'AVAILABLE' && money(slot.price)}</small>
        </button>;
      })}
    </div>
    {!court.slots.length && <p>Không có khung giờ trong ngày này.</p>}
  </section>);
}

export function OwnerCalendar({ direct = false, children }) {
  const [params, setParams] = useSearchParams();
  const facilityId = params.get('facilityId') || '';
  const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  const date = params.get('date') || today;
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [locked, setLocked] = useState(false);
  const [editing, setEditing] = useState(false);
  const key = [facilityId, date, revision].join('/');
  const reload = useCallback((result = '') => {
    setLocked(false);
    setNotice(result);
    setRevision(value => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const get = path => ownerRequest(path, { signal: controller.signal });
    async function load() {
      setError('');
      setLocked(false);
      setEditing(false);
      if (!facilityId) return;
      if (!/^[1-9]\d*$/.test(facilityId)) throw new Error('Mã cơ sở không hợp lệ.');
      const user = await get('/auth/me');
      if (user.role !== 'FACILITY_OWNER') throw new Error('Vui lòng đăng nhập bằng tài khoản chủ sân.');
      const path = '/facilities/' + facilityId;
      const [facility, schedule, active] = await Promise.all([
        get(path), get(path + '/schedule?date=' + encodeURIComponent(date)), direct && get('/holds/active'),
      ]);
      if (!controller.signal.aborted) {
        setData({ key, facility, schedule, activeHold: active?.activeHold, serverNow: active?.serverNow ?? schedule.serverNow });
      }
    }
    load().catch(err => { if (!controller.signal.aborted) setError(message(err)); });
    return () => controller.abort();
  }, [date, facilityId, direct, key]);

  const query = '?' + new URLSearchParams({ facilityId, date });
  return <main className="owner-calendar">
    <nav>{!locked && !editing && <Link to={(direct ? '/owner/schedule' : '/owner/direct-booking') + query}>
      {direct ? 'Lịch sân' : 'Đặt tại quầy'} →
    </Link>}</nav>
    <h1>{direct ? 'Đặt tại quầy' : 'Lịch sân'}</h1>
    <form key={`filters:${key}`} onChange={() => setEditing(true)} onSubmit={event => {
      event.preventDefault();
      setParams(new URLSearchParams(new FormData(event.currentTarget)));
      reload();
    }}>
      <fieldset disabled={locked} className="calendar-fields">
        <label>Mã cơ sở<input name="facilityId" required pattern="[1-9][0-9]*" defaultValue={facilityId} /></label>
        <label>Ngày (giờ Việt Nam)<input name="date" type="date" required defaultValue={date} /></label>
        <button>Tải lịch</button>
      </fieldset>
    </form>
    {!editing && notice && <p role="status">{notice}</p>}
    {editing || !facilityId ? <p>Nhập mã cơ sở, chọn ngày rồi nhấn Tải lịch.</p> :
      error ? <p role="alert">{error}</p> : data?.key !== key ? <p>Đang tải lịch…</p> :
      <section key={`content:${key}`}>
        <h2>{data.facility.name} <small>{date.split('-').reverse().join('/')}</small></h2>
        {children({ ...data, facilityId, reload, setLocked })}
      </section>}
  </main>;
}
