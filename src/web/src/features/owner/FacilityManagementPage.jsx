import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  addOwnerCourt,
  createOwnerFacility,
  describeOwnerError,
  formatVnd,
  getEffectiveCurrentPrice,
  isSampleOwnerMode,
  listSampleFacilities,
  renameOwnerCourt,
  SAMPLE_AMENITIES,
  SAMPLE_SPORTS,
  setSampleOwnerMode,
  updateCourtPrice,
  updateOwnerFacility,
  WEEKDAY_NAMES,
} from './owner-api.js';

function defaultLocalDatetime() {
  return '2026-12-20T18:30';
}

function createEmptyHours() {
  return [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => ({
    dayOfWeek,
    enabled: true,
    openTime: '06:00',
    closeTime: '22:00',
  }));
}

export function FacilityManagementPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [sampleMode, setSampleMode] = useState(isSampleOwnerMode);
  const [facilities, setFacilities] = useState(listSampleFacilities);

  const initialMode = searchParams.get('mode') === 'create' ? 'create' : 'manage';
  const [viewMode, setViewMode] = useState(initialMode);
  const selectedId = searchParams.get('facilityId') || facilities[0]?.id || '';
  const selectedFacility = useMemo(
    () => facilities.find((item) => item.id === selectedId) ?? facilities[0] ?? null,
    [facilities, selectedId],
  );

  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Create facility state (UC-09, TC-201..204, TC-208)
  const [newName, setNewName] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newDistrict, setNewDistrict] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newSportId, setNewSportId] = useState('1');
  const [newAmenityIds, setNewAmenityIds] = useState(['1']);
  const [newHours, setNewHours] = useState(createEmptyHours);
  const [newCourts, setNewCourts] = useState([
    { name: 'Court A', amountPerSlot: '100000', effectiveFrom: '2026-12-01T00:00' },
  ]);

  // Edit profile state (PATCH /owner/facilities/:facilityId, TC-205)
  const [editName, setEditName] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editDistrict, setEditDistrict] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editAmenityIds, setEditAmenityIds] = useState([]);

  // Add / rename court state (TC-206, TC-207, TC-239)
  const [addCourtName, setAddCourtName] = useState('');
  const [addCourtPrice, setAddCourtPrice] = useState('100000');
  const [addCourtEffective, setAddCourtEffective] = useState('2026-12-01T00:00');
  const [renamingCourtId, setRenamingCourtId] = useState('');
  const [renameValue, setRenameValue] = useState('');

  // Price update state (PUT .../price, TC-209..214)
  const [editingPriceCourtId, setEditingPriceCourtId] = useState('');
  const [priceAmount, setPriceAmount] = useState('');
  const [priceEffectiveFrom, setPriceEffectiveFrom] = useState(defaultLocalDatetime);

  useEffect(() => {
    if (!selectedFacility) return;
    setEditName(selectedFacility.name);
    setEditAddress(selectedFacility.address);
    setEditDistrict(selectedFacility.district);
    setEditDescription(selectedFacility.description || '');
    setEditAmenityIds(selectedFacility.amenityIds || []);
    setRenamingCourtId('');
    setEditingPriceCourtId('');
  }, [selectedFacility]);

  function refreshFromSample(selectFacilityId) {
    const nextList = listSampleFacilities();
    setFacilities(nextList);
    if (selectFacilityId) {
      setSearchParams({ facilityId: selectFacilityId });
      setViewMode('manage');
    }
  }

  function toggleArrayId(list, setter, id) {
    setter(list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
  }

  async function handleCreateFacility(event) {
    event.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    setBusy(true);
    try {
      const created = await createOwnerFacility(
        {
          name: newName,
          address: newAddress,
          district: newDistrict,
          description: newDescription,
          sportId: newSportId,
          amenityIds: newAmenityIds,
          operatingHours: newHours
            .filter((row) => row.enabled)
            .map(({ dayOfWeek, openTime, closeTime }) => ({ dayOfWeek, openTime, closeTime })),
          courts: newCourts.map((court) => ({
            name: court.name,
            initialPrice: {
              amountPerSlot: court.amountPerSlot,
              effectiveFrom: court.effectiveFrom,
            },
          })),
        },
        { sample: sampleMode },
      );

      if (!sampleMode) {
        setFacilities((prev) => [
          ...prev,
          {
            id: created.id,
            name: created.name,
            address: created.address,
            district: created.district,
            description: created.description ?? '',
            sportId: created.sportId,
            sportName:
              SAMPLE_SPORTS.find((s) => s.id === String(created.sportId))?.name ?? 'Sport',
            amenityIds: created.amenityIds ?? [],
            operatingHours: created.operatingHours ?? [],
            courts: (created.courts ?? []).map((c) => ({
              id: c.id,
              name: c.name,
              status: 'ACTIVE',
              prices: c.initialPrice ? [c.initialPrice] : [],
            })),
          },
        ]);
        setSearchParams({ facilityId: created.id });
        setViewMode('manage');
      } else {
        refreshFromSample(created.id);
      }
      setStatusMessage(`Đã tạo cơ sở "${created.name}" (#${created.id}) thành công.`);
      setNewName('');
      setNewAddress('');
      setNewDistrict('');
      setNewDescription('');
    } catch (error) {
      setErrorMessage(describeOwnerError(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateProfile(event) {
    event.preventDefault();
    if (!selectedFacility) return;
    setErrorMessage('');
    setStatusMessage('');
    setBusy(true);
    try {
      await updateOwnerFacility(
        selectedFacility.id,
        {
          name: editName,
          address: editAddress,
          district: editDistrict,
          description: editDescription.trim() === '' ? null : editDescription,
          amenityIds: editAmenityIds,
        },
        { sample: sampleMode },
      );
      if (sampleMode) {
        refreshFromSample(selectedFacility.id);
      } else {
        setFacilities((prev) =>
          prev.map((item) =>
            item.id === selectedFacility.id
              ? {
                  ...item,
                  name: editName.trim(),
                  address: editAddress.trim(),
                  district: editDistrict.trim(),
                  description: editDescription.trim(),
                  amenityIds: [...editAmenityIds],
                }
              : item,
          ),
        );
      }
      setStatusMessage(`Đã cập nhật thông tin cơ sở "${editName.trim()}".`);
    } catch (error) {
      setErrorMessage(describeOwnerError(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleAddCourt(event) {
    event.preventDefault();
    if (!selectedFacility) return;
    setErrorMessage('');
    setStatusMessage('');
    setBusy(true);
    try {
      const created = await addOwnerCourt(
        selectedFacility.id,
        {
          name: addCourtName,
          initialPrice: {
            amountPerSlot: addCourtPrice,
            effectiveFrom: addCourtEffective,
          },
        },
        { sample: sampleMode },
      );
      if (sampleMode) {
        refreshFromSample(selectedFacility.id);
      } else {
        setFacilities((prev) =>
          prev.map((item) =>
            item.id === selectedFacility.id
              ? {
                  ...item,
                  courts: [
                    ...item.courts,
                    {
                      id: created.id,
                      name: created.name,
                      status: 'ACTIVE',
                      prices: created.initialPrice ? [created.initialPrice] : [],
                    },
                  ],
                }
              : item,
          ),
        );
      }
      setStatusMessage(`Đã thêm sân "${created.name}".`);
      setAddCourtName('');
    } catch (error) {
      setErrorMessage(describeOwnerError(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmRename(courtId) {
    if (!selectedFacility) return;
    setErrorMessage('');
    setStatusMessage('');
    setBusy(true);
    try {
      const updated = await renameOwnerCourt(selectedFacility.id, courtId, renameValue, {
        sample: sampleMode,
      });
      if (sampleMode) {
        refreshFromSample(selectedFacility.id);
      } else {
        setFacilities((prev) =>
          prev.map((item) =>
            item.id === selectedFacility.id
              ? {
                  ...item,
                  courts: item.courts.map((c) =>
                    c.id === courtId ? { ...c, name: updated.name } : c,
                  ),
                }
              : item,
          ),
        );
      }
      setRenamingCourtId('');
      setStatusMessage(`Đã đổi tên sân thành "${updated.name}".`);
    } catch (error) {
      setErrorMessage(describeOwnerError(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitPrice(event) {
    event.preventDefault();
    if (!selectedFacility || !editingPriceCourtId) return;
    setErrorMessage('');
    setStatusMessage('');
    setBusy(true);
    try {
      const updated = await updateCourtPrice(
        selectedFacility.id,
        editingPriceCourtId,
        { amountPerSlot: priceAmount, effectiveFrom: priceEffectiveFrom },
        { sample: sampleMode },
      );
      if (sampleMode) {
        refreshFromSample(selectedFacility.id);
      } else {
        setFacilities((prev) =>
          prev.map((item) =>
            item.id === selectedFacility.id
              ? {
                  ...item,
                  courts: item.courts.map((c) =>
                    c.id === editingPriceCourtId
                      ? {
                          ...c,
                          prices: [
                            ...c.prices,
                            {
                              amountPerSlot: updated.amountPerSlot,
                              effectiveFrom: updated.effectiveFrom,
                            },
                          ],
                        }
                      : c,
                  ),
                }
              : item,
          ),
        );
      }
      setEditingPriceCourtId('');
      setStatusMessage(
        `Đã lưu mức giá ${formatVnd(updated.amountPerSlot)} hiệu lực từ ${updated.effectiveFrom}.`,
      );
    } catch (error) {
      setErrorMessage(describeOwnerError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cc-shell">
      <header className="cc-header">
        <div className="cc-brand">
          <Link to="/owner" className="cc-logo">
            CourtConnect Owner
          </Link>
          <nav className="cc-nav" aria-label="Điều hướng chủ sân">
            <Link to="/owner" className="cc-nav-link">
              Tổng quan (UI-12)
            </Link>
            <Link to="/owner/facilities" className="cc-nav-link">
              Cơ sở, sân & giá (UI-13)
            </Link>
            <Link to="/owner/schedule" className="cc-nav-link">
              Lịch sân (UI-14)
            </Link>
            <Link to="/owner/direct-booking" className="cc-nav-link">
              Đặt tại quầy (UI-15)
            </Link>
          </nav>
        </div>
      </header>

      <main className="cc-main">
        <section className="cc-card">
          <div className="cc-schedule-toolbar">
            <div>
              <span className="cc-badge">UI-13 · UC-09, UC-10</span>
              <h1 className="cc-title">Quản lý cơ sở, sân và bảng giá</h1>
            </div>

            <div className="cc-toolbar-actions">
              <label className="cc-checkbox">
                <input
                  type="checkbox"
                  checked={sampleMode}
                  onChange={(event) => {
                    setSampleMode(event.target.checked);
                    setSampleOwnerMode(event.target.checked);
                  }}
                />
                Dữ liệu mẫu cục bộ
              </label>

              <button
                type="button"
                className={viewMode === 'manage' ? 'cc-btn-primary' : 'cc-btn-secondary'}
                onClick={() => setViewMode('manage')}
              >
                Quản lý cơ sở hiện có
              </button>
              <button
                type="button"
                className={viewMode === 'create' ? 'cc-btn-primary' : 'cc-btn-secondary'}
                onClick={() => setViewMode('create')}
              >
                + Tạo cơ sở mới
              </button>
            </div>
          </div>

          {statusMessage && (
            <div role="status" className="cc-alert-success" data-testid="owner-status">
              {statusMessage}
            </div>
          )}
          {errorMessage && (
            <div role="alert" className="cc-alert-error" data-testid="owner-error">
              {errorMessage}
            </div>
          )}
        </section>

        {viewMode === 'create' ? (
          <section className="cc-card" aria-labelledby="create-facility-heading">
            <h2 id="create-facility-heading" className="cc-section-title">
              Tạo cơ sở mới (POST /api/v1/owner/facilities)
            </h2>
            <form className="cc-auth-form" onSubmit={handleCreateFacility} noValidate>
              <div className="cc-filter-grid">
                <label className="cc-field">
                  <span>Tên cơ sở *</span>
                  <input
                    value={newName}
                    onChange={(event) => setNewName(event.target.value)}
                    placeholder="Ví dụ: Match Point"
                  />
                </label>
                <label className="cc-field">
                  <span>Môn thể thao *</span>
                  <select
                    value={newSportId}
                    onChange={(event) => setNewSportId(event.target.value)}
                  >
                    {SAMPLE_SPORTS.map((sport) => (
                      <option key={sport.id} value={sport.id}>
                        {sport.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="cc-field">
                  <span>Quận / khu vực *</span>
                  <input
                    value={newDistrict}
                    onChange={(event) => setNewDistrict(event.target.value)}
                    placeholder="Ví dụ: Thủ Đức"
                  />
                </label>
                <label className="cc-field">
                  <span>Địa chỉ *</span>
                  <input
                    value={newAddress}
                    onChange={(event) => setNewAddress(event.target.value)}
                    placeholder="123 Đường Số 1"
                  />
                </label>
              </div>

              <label className="cc-field">
                <span>Mô tả cơ sở</span>
                <input
                  value={newDescription}
                  onChange={(event) => setNewDescription(event.target.value)}
                  placeholder="Mô tả ngắn (không bắt buộc)"
                />
              </label>

              <div className="cc-amenity-row" role="group" aria-label="Tiện ích cơ sở">
                <span className="cc-amenity-label">Tiện ích:</span>
                {SAMPLE_AMENITIES.map((amenity) => {
                  const active = newAmenityIds.includes(amenity.id);
                  return (
                    <button
                      key={amenity.id}
                      type="button"
                      className={`cc-chip ${active ? 'cc-chip-active' : ''}`}
                      aria-pressed={active}
                      onClick={() => toggleArrayId(newAmenityIds, setNewAmenityIds, amenity.id)}
                    >
                      {amenity.name}
                    </button>
                  );
                })}
              </div>

              <div>
                <h3 className="cc-subtitle">Giờ mở cửa trong tuần</h3>
                <div className="cc-info-list">
                  {newHours.map((row) => (
                    <div key={row.dayOfWeek} className="cc-info-row">
                      <label className="cc-checkbox">
                        <input
                          type="checkbox"
                          checked={row.enabled}
                          onChange={(event) =>
                            setNewHours((prev) =>
                              prev.map((item) =>
                                item.dayOfWeek === row.dayOfWeek
                                  ? { ...item, enabled: event.target.checked }
                                  : item,
                              ),
                            )
                          }
                        />
                        {WEEKDAY_NAMES[row.dayOfWeek]}
                      </label>
                      {row.enabled ? (
                        <div className="cc-toolbar-actions">
                          <input
                            type="time"
                            aria-label={`Giờ mở ${WEEKDAY_NAMES[row.dayOfWeek]}`}
                            value={row.openTime}
                            onChange={(event) =>
                              setNewHours((prev) =>
                                prev.map((item) =>
                                  item.dayOfWeek === row.dayOfWeek
                                    ? { ...item, openTime: event.target.value }
                                    : item,
                                ),
                              )
                            }
                          />
                          <span>–</span>
                          <input
                            type="time"
                            aria-label={`Giờ đóng ${WEEKDAY_NAMES[row.dayOfWeek]}`}
                            value={row.closeTime}
                            onChange={(event) =>
                              setNewHours((prev) =>
                                prev.map((item) =>
                                  item.dayOfWeek === row.dayOfWeek
                                    ? { ...item, closeTime: event.target.value }
                                    : item,
                                ),
                              )
                            }
                          />
                        </div>
                      ) : (
                        <span className="cc-card-meta">Đóng cửa</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="cc-schedule-toolbar">
                  <h3 className="cc-subtitle">Danh sách sân ban đầu & giá khởi điểm</h3>
                  <button
                    type="button"
                    className="cc-btn-secondary"
                    onClick={() =>
                      setNewCourts((prev) => [
                        ...prev,
                        {
                          name: `Court ${prev.length + 1}`,
                          amountPerSlot: '100000',
                          effectiveFrom: '2026-12-01T00:00',
                        },
                      ])
                    }
                  >
                    + Thêm dòng sân
                  </button>
                </div>

                <div className="cc-info-list">
                  {newCourts.map((court, idx) => (
                    <div key={idx} className="cc-filter-grid cc-info-row">
                      <label className="cc-field">
                        <span>Tên sân</span>
                        <input
                          value={court.name}
                          onChange={(event) =>
                            setNewCourts((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, name: event.target.value } : item,
                              ),
                            )
                          }
                        />
                      </label>
                      <label className="cc-field">
                        <span>Giá / 30p (VND)</span>
                        <input
                          type="number"
                          min="0"
                          value={court.amountPerSlot}
                          onChange={(event) =>
                            setNewCourts((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, amountPerSlot: event.target.value } : item,
                              ),
                            )
                          }
                        />
                      </label>
                      <label className="cc-field">
                        <span>Hiệu lực từ</span>
                        <input
                          type="datetime-local"
                          value={court.effectiveFrom}
                          onChange={(event) =>
                            setNewCourts((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, effectiveFrom: event.target.value } : item,
                              ),
                            )
                          }
                        />
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="cc-form-actions">
                <button type="submit" className="cc-btn-primary" disabled={busy}>
                  {busy ? 'Đang lưu…' : 'Tạo cơ sở'}
                </button>
                <button
                  type="button"
                  className="cc-btn-secondary"
                  onClick={() => setViewMode('manage')}
                >
                  Hủy
                </button>
              </div>
            </form>
          </section>
        ) : (
          selectedFacility && (
            <>
              <section className="cc-card">
                <div className="cc-schedule-toolbar">
                  <label className="cc-field">
                    <span>Chọn chi nhánh đang quản lý (TC-208)</span>
                    <select
                      value={selectedFacility.id}
                      onChange={(event) => setSearchParams({ facilityId: event.target.value })}
                    >
                      {facilities.map((facility) => (
                        <option key={facility.id} value={facility.id}>
                          #{facility.id} — {facility.name} ({facility.district})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <form className="cc-auth-form" onSubmit={handleUpdateProfile} noValidate>
                  <h2 className="cc-section-title">
                    Thông tin cơ sở (PATCH /owner/facilities/{selectedFacility.id})
                  </h2>
                  <div className="cc-filter-grid">
                    <label className="cc-field">
                      <span>Tên cơ sở *</span>
                      <input
                        value={editName}
                        onChange={(event) => setEditName(event.target.value)}
                      />
                    </label>
                    <label className="cc-field">
                      <span>Quận / khu vực *</span>
                      <input
                        value={editDistrict}
                        onChange={(event) => setEditDistrict(event.target.value)}
                      />
                    </label>
                    <label className="cc-field">
                      <span>Địa chỉ *</span>
                      <input
                        value={editAddress}
                        onChange={(event) => setEditAddress(event.target.value)}
                      />
                    </label>
                    <label className="cc-field">
                      <span>Mô tả (để trống để xóa)</span>
                      <input
                        value={editDescription}
                        onChange={(event) => setEditDescription(event.target.value)}
                      />
                    </label>
                  </div>

                  <div className="cc-amenity-row" role="group" aria-label="Cập nhật tiện ích">
                    <span className="cc-amenity-label">Tiện ích:</span>
                    {SAMPLE_AMENITIES.map((amenity) => {
                      const active = editAmenityIds.includes(amenity.id);
                      return (
                        <button
                          key={amenity.id}
                          type="button"
                          className={`cc-chip ${active ? 'cc-chip-active' : ''}`}
                          aria-pressed={active}
                          onClick={() =>
                            toggleArrayId(editAmenityIds, setEditAmenityIds, amenity.id)
                          }
                        >
                          {amenity.name}
                        </button>
                      );
                    })}
                  </div>

                  <div className="cc-form-actions">
                    <button type="submit" className="cc-btn-primary" disabled={busy}>
                      Lưu thông tin cơ sở
                    </button>
                  </div>
                </form>
              </section>

              <section className="cc-card" aria-labelledby="courts-pricing-heading">
                <h2 id="courts-pricing-heading" className="cc-section-title">
                  Sân và bảng giá theo thời gian hiệu lực (UC-09, UC-10)
                </h2>

                <div className="cc-info-list">
                  {selectedFacility.courts.map((court) => {
                    const currentPrice = getEffectiveCurrentPrice(court.prices);
                    const isRenaming = renamingCourtId === court.id;
                    const isEditingPrice = editingPriceCourtId === court.id;

                    return (
                      <div key={court.id} className="cc-card">
                        <div className="cc-card-top">
                          <div>
                            <strong>{court.name}</strong>{' '}
                            <span className="cc-card-meta">(#{court.id})</span>
                          </div>
                          <span className="cc-price">
                            Giá hiện tại: {formatVnd(currentPrice)} / 30p
                          </span>
                        </div>

                        <div className="cc-tags">
                          {court.prices.map((tier) => (
                            <span key={tier.effectiveFrom} className="cc-tag">
                              {formatVnd(tier.amountPerSlot)} từ {tier.effectiveFrom}
                            </span>
                          ))}
                        </div>

                        <div className="cc-form-actions">
                          <button
                            type="button"
                            className="cc-btn-secondary"
                            onClick={() => {
                              setRenamingCourtId(court.id);
                              setRenameValue(court.name);
                            }}
                          >
                            Đổi tên sân
                          </button>
                          <button
                            type="button"
                            className="cc-btn-primary"
                            onClick={() => {
                              setEditingPriceCourtId(court.id);
                              setPriceAmount(
                                currentPrice !== null ? String(currentPrice) : '100000',
                              );
                              setPriceEffectiveFrom(defaultLocalDatetime());
                            }}
                          >
                            Cập nhật giá (UC-10)
                          </button>
                        </div>

                        {isRenaming && (
                          <div className="cc-form-actions">
                            <input
                              aria-label={`Tên mới cho ${court.name}`}
                              value={renameValue}
                              onChange={(event) => setRenameValue(event.target.value)}
                            />
                            <button
                              type="button"
                              className="cc-btn-primary"
                              disabled={busy}
                              onClick={() => handleConfirmRename(court.id)}
                            >
                              Lưu tên
                            </button>
                            <button
                              type="button"
                              className="cc-btn-secondary"
                              onClick={() => setRenamingCourtId('')}
                            >
                              Hủy
                            </button>
                          </div>
                        )}

                        {isEditingPrice && (
                          <form
                            className="cc-auth-form"
                            onSubmit={handleSubmitPrice}
                            noValidate
                            data-testid="price-edit-form"
                          >
                            <div className="cc-filter-grid">
                              <label className="cc-field">
                                <span>Giá mỗi slot 30p (VND, &ge; 0)</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={priceAmount}
                                  onChange={(event) => setPriceAmount(event.target.value)}
                                />
                              </label>
                              <label className="cc-field">
                                <span>Áp dụng từ thời điểm</span>
                                <input
                                  type="datetime-local"
                                  value={priceEffectiveFrom}
                                  onChange={(event) => setPriceEffectiveFrom(event.target.value)}
                                />
                              </label>
                            </div>
                            <div className="cc-form-actions">
                              <button type="submit" className="cc-btn-primary" disabled={busy}>
                                Lưu giá mới
                              </button>
                              <button
                                type="button"
                                className="cc-btn-secondary"
                                onClick={() => setEditingPriceCourtId('')}
                              >
                                Hủy chỉnh sửa
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>

                <form className="cc-auth-form cc-sample-box" onSubmit={handleAddCourt} noValidate>
                  <h3 className="cc-subtitle">
                    Thêm sân mới vào cơ sở (POST .../courts — TC-206/207)
                  </h3>
                  <div className="cc-filter-grid">
                    <label className="cc-field">
                      <span>Tên sân mới *</span>
                      <input
                        value={addCourtName}
                        onChange={(event) => setAddCourtName(event.target.value)}
                        placeholder="Ví dụ: Court B"
                      />
                    </label>
                    <label className="cc-field">
                      <span>Giá khởi điểm (VND)</span>
                      <input
                        type="number"
                        min="0"
                        value={addCourtPrice}
                        onChange={(event) => setAddCourtPrice(event.target.value)}
                      />
                    </label>
                    <label className="cc-field">
                      <span>Hiệu lực từ</span>
                      <input
                        type="datetime-local"
                        value={addCourtEffective}
                        onChange={(event) => setAddCourtEffective(event.target.value)}
                      />
                    </label>
                  </div>
                  <div className="cc-form-actions">
                    <button type="submit" className="cc-btn-primary" disabled={busy}>
                      + Thêm sân
                    </button>
                  </div>
                </form>
              </section>
            </>
          )
        )}
      </main>
    </div>
  );
}
