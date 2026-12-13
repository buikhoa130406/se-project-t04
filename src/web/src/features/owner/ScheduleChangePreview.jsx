import { localTime } from './schedule-api.js';

export function ScheduleChangePreview({ preview, onCancel, onApply, busy }) {
  const { affectedBookings, changed } = preview;
  return <section className="calendar-summary" aria-live="polite">
    <h3>{changed ? 'Danh sách đã thay đổi. Vui lòng xác nhận lại.' : 'Xem trước thay đổi'}</h3>
    <p>{affectedBookings.length ? 'Các đơn sau sẽ bị hủy toàn bộ và người đặt sẽ nhận thông báo.' : 'Không có đơn nào bị ảnh hưởng.'}</p>
    {affectedBookings.map(booking => <div key={booking.bookingId}>
      <strong>Đơn #{booking.bookingId}</strong>
      {booking.affectedSlots.map(slot => <p key={slot.courtId + slot.startTime}>
        {slot.courtName} · {new Date(slot.startTime).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
        {' '}{localTime(slot.startTime)} – {localTime(slot.endTime)}
      </p>)}
    </div>)}
    <button disabled={busy} onClick={onCancel}>Quay lại</button>
    <button className="primary" disabled={busy} onClick={onApply}>Xác nhận thay đổi</button>
  </section>;
}
