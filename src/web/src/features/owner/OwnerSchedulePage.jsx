import { useState } from 'react';
import { OwnerCalendar, SlotGrid } from './OwnerCalendar.jsx';
import { ScheduleChangePreview } from './ScheduleChangePreview.jsx';
import { message, ownerAction, toggleSlot } from './schedule-api.js';

function WeekHours({ hours }) {
  return Array.from({ length: 7 }, (_, index) => {
    const day = index + 1;
    const row = hours.find(item => item.dayOfWeek === day);
    const label = day === 7 ? 'Chủ nhật' : 'Thứ ' + (day + 1);
    return <div className="calendar-fields" key={day}>
      <label><input type="checkbox" name={'day' + day} defaultChecked={!!row}/> {label}</label>
      <input aria-label={'Mở cửa ' + label} type="time" name={'open' + day} defaultValue={row?.openTime ?? '08:00'} />
      <input aria-label={'Đóng cửa ' + label} type="time" name={'close' + day} defaultValue={row?.closeTime ?? '22:00'} />
    </div>;
  });
}

function readHours(form) {
  const hours = [];
  for (let day = 1; day <= 7; day++) {
    if (!form.has('day' + day)) continue;
    const openTime = form.get('open' + day);
    const closeTime = form.get('close' + day);
    if (!openTime || !closeTime || closeTime <= openTime) throw new Error('Giờ đóng cửa phải sau giờ mở cửa.');
    hours.push({ dayOfWeek: day, openTime, closeTime });
  }
  return hours;
}

function ScheduleEditor({ facility, facilityId, schedule, setLocked, reload }) {
  const [type, setType] = useState('BLOCK');
  const [selected, setSelected] = useState([]);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function pick(courtId, slot) {
    setError('');
    try {
      setSelected(toggleSlot(selected[0]?.courtId === courtId ? selected : [], courtId, slot));
    } catch (err) { setError(message(err)); }
  }

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    setBusy(true);
    setLocked(true);
    try {
      const change = { type, reason: form.get('reason').trim() };
      if (type === 'BLOCK') {
        if (!selected.length) throw new Error('Chọn giờ cần khóa.');
        change.courtId = selected[0].courtId;
        change.startTime = selected[0].startTime;
        change.endTime = selected.at(-1).endTime;
      } else if (type === 'DELETE_COURT') {
        change.courtId = form.get('court');
      } else {
        change.operatingHours = readHours(form);
      }
      const result = await ownerAction(facilityId, 'schedule-changes/preview', { change });
      setPreview({ ...result, change, key: crypto.randomUUID() });
    } catch (err) {
      setLocked(false);
      setError(message(err));
    } finally { setBusy(false); }
  }

  function cancel() {
    setPreview(null);
    setLocked(false);
    setError('');
  }

  async function apply() {
    const { change, expectedBookingIds, key } = preview;
    setBusy(true);
    setError('');
    try {
      await ownerAction(facilityId, 'schedule-changes/apply', { change, expectedBookingIds }, key);
      reload('Đã cập nhật lịch sân.');
    } catch (err) {
      if (err.code === 'AFFECTED_BOOKINGS_CHANGED') {
        setPreview({ ...err.details, change, changed: true, key: crypto.randomUUID() });
      } else {
        if (err.status < 500 && err.code !== 'IDEMPOTENCY_IN_FLIGHT') cancel();
        setError(message(err));
      }
    } finally { setBusy(false); }
  }

  return <>
    <form onSubmit={submit}>
      <fieldset disabled={busy || !!preview}>
        <select aria-label="Thao tác" value={type} onChange={event => {
          setType(event.target.value);
          setError('');
          setSelected([]);
        }}>
          <option value="BLOCK">Khóa giờ sân</option>
          <option value="OPERATING_HOURS">Đổi giờ mở cửa</option>
          <option value="DELETE_COURT">Xóa sân</option>
        </select>
        {type === 'BLOCK' && <>
          <p>Chọn các ô liên tiếp trên một sân, trước ít nhất 24 giờ. Chọn lại một ô để bỏ từ đó về sau.</p>
          <SlotGrid courts={schedule.courts} selected={selected} onPick={pick} serverNow={schedule.serverNow} />
        </>}
        {type === 'OPERATING_HOURS' && <>
          <p>Đánh dấu các ngày mở cửa. Lịch mới thay thế cả tuần.</p>
          <WeekHours hours={facility.operatingHours} />
        </>}
        {type === 'DELETE_COURT' && <select required name="court" aria-label="Sân cần xóa">
          <option value="">Chọn sân cần xóa</option>
          {facility.courts.filter(court => court.status !== 'DELETED').map(court =>
            <option key={court.id} value={court.id}>{court.name}</option>)}
        </select>}
        <label>Lý do thay đổi<input name="reason" /></label>
        {!preview && <button className="primary">Xem trước</button>}
      </fieldset>
    </form>
    {error && <p role="alert">{error}</p>}
    {preview && <ScheduleChangePreview preview={preview} onCancel={cancel} onApply={apply} busy={busy} />}
  </>;
}

export function OwnerSchedulePage() {
  return <OwnerCalendar>{props => <ScheduleEditor {...props} />}</OwnerCalendar>;
}
