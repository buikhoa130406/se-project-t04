import { useEffect, useState } from 'react';
import { OwnerCalendar, SlotGrid } from './OwnerCalendar.jsx';
import { localTime, message, money, ownerAction, ownerRequest, selections, toggleSlot } from './schedule-api.js';

function Counter({ facilityId, schedule, activeHold, serverNow, setLocked, reload }) {
  const [selected, setSelected] = useState([]);
  const [hold, setHold] = useState(activeHold);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const ownHold = hold?.isDirect && hold.facilityId === facilityId;

  useEffect(() => {
    if (!ownHold) return;
    const deadline = performance.now() + Date.parse(hold.expiresAt) - Date.parse(hold.serverNow ?? serverNow);
    function tick() {
      setRemaining(Math.max(0, Math.ceil((deadline - performance.now()) / 1000)));
    }
    tick();
    const timer = setInterval(tick, 1000);
    let stopped = false;
    const heartbeat = setInterval(async () => {
      if (performance.now() >= deadline || stopped) return;
      try {
        const result = await ownerRequest('/holds/' + hold.holdId + '/heartbeat', { method: 'POST' });
        if (!stopped && result.status !== 'ACTIVE') reload('Lượt giữ chỗ đã kết thúc.');
      } catch (err) {
        if (!stopped) setError(message(err));
      }
    }, 10000);
    return () => {
      stopped = true;
      clearInterval(timer);
      clearInterval(heartbeat);
    };
  }, [hold, ownHold, serverNow, reload]);

  function pick(courtId, slot) {
    setError('');
    try {
      setSelected(toggleSlot(selected, courtId, slot));
      setKey(crypto.randomUUID());
    } catch (err) { setError(message(err)); }
  }

  async function submit() {
    setBusy(true);
    setLocked(true);
    setError('');
    try {
      if (hold) {
        const booking = await ownerAction(facilityId, 'direct-holds/' + hold.holdId + '/confirm', {}, key);
        reload('Đặt tại quầy thành công · Đơn #' + booking.bookingId + ' · ' + money(booking.totalPrice));
      } else {
        const result = await ownerAction(facilityId, 'direct-holds', { selections: selections(selected) }, key);
        if (result.status !== 'ACTIVE') return reload('Lượt giữ chỗ đã kết thúc.');
        setHold(result);
        setKey(crypto.randomUUID());
      }
    } catch (err) {
      if (['SLOT_CONFLICT', 'HOLD_EXPIRED', 'HOLD_INVALID_STATE', 'ACTIVE_HOLD_EXISTS'].includes(err.code)) {
        reload(message(err));
      } else setError(message(err));
    } finally {
      setBusy(false);
      setLocked(false);
    }
  }

  if (hold && !ownHold) return <p role="alert">Bạn đang giữ chỗ ở luồng khác hoặc cơ sở khác. Hãy hoàn tất lượt đó trước.</p>;
  return <>
    {!hold && <fieldset disabled={busy}>
      <p>Chọn các ô trống liên tiếp trên mỗi sân. Có thể đặt cho nhiều sân cùng lúc.</p>
      <SlotGrid direct courts={schedule.courts} serverNow={schedule.serverNow} selected={selected} onPick={pick} />
    </fieldset>}
    <section className="calendar-summary">
      {hold ? <>
        <h3>Giữ chỗ #{hold.holdId} · {money(hold.totalPrice)}</h3>
        {hold.items.map(item => <p key={item.courtId + item.startTime}>
          Sân #{item.courtId} · {new Date(item.startTime).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
          {' '}{localTime(item.startTime)} – {localTime(item.endTime)} · {money(item.price)}
        </p>)}
        <p>{remaining ? 'Còn ' + remaining + ' giây để xác nhận' : 'Hết giờ giữ chỗ. Tải lại lịch để kiểm tra.'}</p>
        <button className="primary" disabled={busy || !remaining || hold.status !== 'ACTIVE'} onClick={submit}>Xác nhận đặt sân</button>
      </> : <>
        <p>{selected.length} khung giờ · Tạm tính {money(selected.reduce((sum, slot) => sum + Number(slot.price), 0))}</p>
        <button className="primary" disabled={busy || !selected.length} onClick={submit}>Giữ chỗ</button>
      </>}
      {error && <p role="alert">{error}</p>}
    </section>
  </>;
}

export function DirectBookingPage() {
  return <OwnerCalendar direct>{props => <Counter {...props} />}</OwnerCalendar>;
}
