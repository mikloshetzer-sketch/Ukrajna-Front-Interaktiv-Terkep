import { FRONT_SECTORS } from '../data/frontSectors.js';

const DELTA_LABEL_STORAGE_KEY = 'ukraine_front_delta_label_positions_v1';
const FIRMS_LABEL_STORAGE_KEY = 'ukraine_front_firms_box_positions_v1';
const OSINT_LABEL_STORAGE_KEY = 'ukraine_front_osint_box_positions_v1';
const AXIS_LABEL_STORAGE_KEY = 'ukraine_front_axis_label_positions_v1';
const DEEP_STRIKE_LABEL_STORAGE_KEY = 'ukraine_front_deep_strike_label_positions_v1';

function popupFromProps(props) {
  return Object.entries(props || {})
    .map(([k, v]) => `<div><b>${k}:</b> ${String(v)}</div>`)
    .join('');
}

function loadSavedJson(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    console.warn(`Could not load saved JSON for ${key}:`, error);
    return {};
  }
}

function saveSavedJson(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.warn(`Could not save JSON for ${key}:`, error);
  }
}

function getDeltaItemKey(item, currentDate, previousDate, side, number) {
  const lat = Number(item.lat).toFixed(4);
  const lng = Number(item.lng).toFixed(4);
  const area = Number(item.areaKm2).toFixed(2);
  return `${previousDate}_${currentDate}_${side}_${number}_${lat}_${lng}_${area}`;
}

function getFirmsZoneKey(zone, windowDays) {
  if (!zone) return null;
  return `${windowDays}_${zone.category}_${zone.key}_${zone.count}`;
}

function getOsintItemKey(item, index) {
  const lat = Number(item.lat).toFixed(4);
  const lng = Number(item.lng).toFixed(4);
  return `${index}_${item.sourceType || 'OSINT'}_${item.date || 'nodate'}_${lat}_${lng}_${item.title || 'untitled'}`;
}

function getAxisKey(axis, index) {
  return [
    index,
    axis.side || 'axis',
    axis.label || 'axis',
    Number(axis.startLat).toFixed(4),
    Number(axis.startLng).toFixed(4),
    Number(axis.endLat).toFixed(4),
    Number(axis.endLng).toFixed(4),
  ].join('_');
}

function getOsintCategoryIcon(category) {
  const normalized = String(category || 'general').toLowerCase();

  if (normalized.includes('drone')) return '🛸';
  if (normalized.includes('missile')) return '🚀';
  if (normalized.includes('air defense')) return '🛡';
  if (normalized.includes('assault')) return '⚔';
  if (normalized.includes('logistics')) return '🚛';
  if (normalized.includes('artillery')) return '💥';
  if (normalized.includes('electronic warfare')) return '📡';
  if (normalized.includes('naval')) return '⚓';
  if (normalized.includes('aviation')) return '✈';
  if (normalized.includes('armor') || normalized.includes('armour') || normalized.includes('tank')) return '🪖';

  return '📍';
}

function getHistoricalDeltaColor(dayIndexFromLatest, changeType) {
  const day = Number(dayIndexFromLatest || 0);
  const isRecapture = changeType === 'ukrainian_recapture';

  if (isRecapture) {
    if (day === 0) return '#1e3a8a';
    if (day <= 2) return '#1d4ed8';
    if (day <= 5) return '#2563eb';
    if (day <= 10) return '#0284c7';
    if (day <= 15) return '#0891b2';
    return '#67e8f9';
  }

  if (day === 0) return '#7f1d1d';
  if (day <= 2) return '#b91c1c';
  if (day <= 5) return '#dc2626';
  if (day <= 10) return '#ea580c';
  if (day <= 15) return '#ca8a04';
  return '#facc15';
}

function createSideLabelHtml({ index, isGain, areaKm2, previousDate, currentDate, sectorName, nearestPlace }) {
  const borderColor = isGain ? '#ff0000' : '#004dff';
  const badgeColor = isGain ? '#ff0000' : '#004dff';
  const title = isGain ? 'Russian territorial gain' : 'Ukrainian recapture';

  return `
    <div style="
      background: rgba(255,255,255,0.97);
      padding: 8px 10px;
      border-radius: 10px;
      border: 2px solid ${borderColor};
      font-size: 12px;
      line-height: 1.35;
      box-shadow: 0 2px 8px rgba(0,0,0,0.28);
      min-width: 220px;
      color: #111;
      white-space: normal;
    ">
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
        <span style="
          display:inline-flex;
          align-items:center;
          justify-content:center;
          width:20px;
          height:20px;
          border-radius:999px;
          background:${badgeColor};
          color:#fff;
          font-weight:bold;
          font-size:12px;
          flex: 0 0 20px;
        ">${index}</span>
        <b>${title}</b>
      </div>
      <div><b>Sector:</b> ${sectorName || 'Unknown sector'}</div>
      <div><b>Near:</b> ${nearestPlace || 'Unknown place'}</div>
      <div><b>Change:</b> ${areaKm2.toFixed(2)} km²</div>
      <div style="color:#666;">${previousDate} → ${currentDate}</div>
    </div>
  `;
}

function createNumberIcon(number, color) {
  return L.divIcon({
    className: '',
    html: `
      <div style="
        width: 28px;
        height: 28px;
        border-radius: 999px;
        background: ${color};
        color: white;
        display:flex;
        align-items:center;
        justify-content:center;
        font-weight:bold;
        font-size:13px;
        border: 2px solid white;
        box-shadow: 0 1px 6px rgba(0,0,0,0.35);
      ">${number}</div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function createArrowHeadIcon(rotationDeg, color) {
  return L.divIcon({
    className: '',
    html: `
      <div style="
        transform: rotate(${rotationDeg}deg);
        color: ${color};
        font-size: 24px;
        font-weight: bold;
        line-height: 1;
        text-shadow: 0 1px 4px rgba(255,255,255,0.65);
      ">➤</div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

function createLabelIcon({ index, isGain, areaKm2, previousDate, currentDate, side, sectorName, nearestPlace }) {
  return L.divIcon({
    className: '',
    html: createSideLabelHtml({
      index,
      isGain,
      areaKm2,
      previousDate,
      currentDate,
      sectorName,
      nearestPlace,
    }),
    iconSize: [230, 102],
    iconAnchor: side === 'left' ? [230, 51] : [0, 51],
  });
}

function createSectorLabelIcon(name) {
  return L.divIcon({
    className: '',
    html: `
      <div style="
        background: rgba(255,255,255,0.82);
        border: 1px solid rgba(60,60,60,0.35);
        border-radius: 8px;
        padding: 4px 8px;
        font-size: 13px;
        font-weight: bold;
        color: #1f2937;
        box-shadow: 0 1px 4px rgba(0,0,0,0.15);
        white-space: nowrap;
      ">${name}</div>
    `,
    iconSize: [120, 24],
    iconAnchor: [60, 12],
  });
}

function createOsintBoxIcon(item, index, color) {
  const categoryIcon = getOsintCategoryIcon(item.category);

  return L.divIcon({
    className: '',
    html: `
      <div style="
        background: rgba(255,255,255,0.97);
        border: 2px solid ${color};
        border-radius: 10px;
        padding: 8px 10px;
        font-size: 12px;
        line-height: 1.35;
        box-shadow: 0 2px 8px rgba(0,0,0,0.28);
        min-width: 255px;
        color: #111;
        white-space: normal;
      ">
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
          <span style="
            display:inline-flex;
            align-items:center;
            justify-content:center;
            width:20px;
            height:20px;
            border-radius:999px;
            background:${color};
            color:#fff;
            font-weight:bold;
            font-size:12px;
            flex: 0 0 20px;
          ">${index}</span>
          <b>${item.sourceType || 'OSINT'}</b>
        </div>
        <div><b>${categoryIcon} ${item.title || 'Untitled cluster'}</b></div>
        <div>${item.date || 'Unknown date'}</div>
        <div><b>Sector:</b> ${item.sectorName || 'Unknown sector'}</div>
        <div><b>Near:</b> ${item.nearestPlace || 'Unknown place'}</div>
        <div><b>Reports:</b> ${item.reportCount || 1}</div>
        <div><b>Top category:</b> ${categoryIcon} ${item.category || 'general military update'}</div>
        <div><b>Severity:</b> ${item.severity || 'LOW'}</div>
        <div style="color:#444;">Latest: ${item.latestTitle || item.title || 'Untitled'}</div>
      </div>
    `,
    iconSize: [275, 165],
    iconAnchor: [0, 82],
  });
}

function createBattleNodeIcon(label, color) {
  return L.divIcon({
    className: '',
    html: `
      <div style="
        width: 42px;
        height: 42px;
        border-radius: 999px;
        border: 3px solid ${color};
        background: rgba(255,255,255,0.88);
        color: ${color};
        display:flex;
        align-items:center;
        justify-content:center;
        font-weight: bold;
        font-size: 14px;
        box-shadow: 0 0 0 6px rgba(255,255,255,0.18), 0 2px 8px rgba(0,0,0,0.28);
      ">${label}</div>
    `,
    iconSize: [42, 42],
    iconAnchor: [21, 21],
  });
}

function createAxisLabelIcon(axis, color) {
  return L.divIcon({
    className: '',
    html: `
      <div style="
        background: rgba(255,255,255,0.94);
        border: 2px solid ${color};
        border-radius: 9px;
        padding: 5px 8px;
        font-size: 11px;
        line-height: 1.25;
        color: #111;
        white-space: nowrap;
        box-shadow: 0 2px 7px rgba(0,0,0,0.22);
      ">
        <div style="font-weight:bold;">${axis.label || 'Axis'}</div>
        ${axis.note ? `<div style="color:#444;">${axis.note}</div>` : ''}
      </div>
    `,
    iconSize: [180, 42],
    iconAnchor: [90, 21],
  });
}

function getPixelOffsetForSide(map, side, rowIndex) {
  const zoom = map.getZoom();

  let baseX;
  if (zoom <= 6) baseX = 260;
  else if (zoom === 7) baseX = 220;
  else if (zoom === 8) baseX = 180;
  else if (zoom === 9) baseX = 145;
  else if (zoom === 10) baseX = 115;
  else if (zoom === 11) baseX = 90;
  else baseX = 70;

  const x = side === 'left' ? -baseX : baseX;
  const rowSpacing = 110;
  const y = (rowIndex - 1) * rowSpacing - 45;

  return { x, y };
}

function getLabelLatLngFromBase(map, baseLatLng, side, rowIndex) {
  const basePoint = map.latLngToContainerPoint(baseLatLng);
  const offset = getPixelOffsetForSide(map, side, rowIndex);
  const labelPoint = L.point(basePoint.x + offset.x, basePoint.y + offset.y);
  return map.containerPointToLatLng(labelPoint);
}

function getLeaderColor(isGain) {
  return isGain ? '#b91c1c' : '#1d4ed8';
}

function getOsintColor(sourceType) {
  if (sourceType === 'ISW') return '#7c3aed';
  if (sourceType === 'Ukrainian official') return '#15803d';
  return '#1f5f8b';
}

function getSuriyakColor(feature) {
  const styleUrl = String(feature?.properties?.style_url || '');
  const match = styleUrl.match(/#(?:poly|line)-([0-9A-Fa-f]{6})-/);

  if (match) {
    return `#${match[1]}`;
  }

  const name = String(feature?.properties?.name || '').toLowerCase();

  if (name.includes('russian')) return '#a52714';
  if (name.includes('ukrainian')) return '#0288d1';
  if (name.includes('frontline')) return '#6d28d9';
  if (name.includes('defense') || name.includes('defence')) return '#f59e0b';

  return '#7c3aed';
}


function isSatelliteContrastEnabled(layerState) {
  return Boolean(layerState?.satelliteContrastEnabled);
}

function getDeepStateOccupiedStyle(layerState) {
  if (isSatelliteContrastEnabled(layerState)) {
    return {
      color: '#ff2d2d',
      weight: 2.4,
      opacity: 0.95,
      fillColor: '#ff2d2d',
      fillOpacity: 0.10,
    };
  }

  return {
    color: '#c0392b',
    weight: 1,
    fillColor: '#c0392b',
    fillOpacity: 0.33,
  };
}

function getDeepStateFrontlineStyle(layerState) {
  if (isSatelliteContrastEnabled(layerState)) {
    return {
      color: '#ffffff',
      weight: 6,
      opacity: 0.95,
      fillOpacity: 0,
      dashArray: null,
    };
  }

  return {
    color: '#991b1b',
    weight: 4,
    opacity: 0.95,
    fillOpacity: 0,
  };
}

function getSuriyakSatelliteStyle(feature) {
  const props = feature?.properties || {};
  const category = String(props.suriyak_category || 'other_suriyak');
  const geometryType = feature?.geometry?.type || '';
  const isLine = geometryType.includes('LineString');

  const styles = {
    current_frontline: {
      color: '#ff00ff',
      fillColor: '#ff00ff',
      weight: 5,
      opacity: 0.98,
      fillOpacity: 0.02,
      dashArray: null,
    },
    historical_frontline: {
      color: '#c084fc',
      fillColor: '#c084fc',
      weight: 3.4,
      opacity: 0.92,
      fillOpacity: 0.02,
      dashArray: '8,5',
    },
    russian_defense_line: {
      color: '#ffff00',
      fillColor: '#ffff00',
      weight: 3.6,
      opacity: 0.96,
      fillOpacity: 0.02,
      dashArray: '9,6',
    },
    russian_control: {
      color: '#ff8c00',
      fillColor: '#ff8c00',
      weight: 2.8,
      opacity: 0.94,
      fillOpacity: 0.10,
      dashArray: null,
    },
    ukrainian_control: {
      color: '#00d4ff',
      fillColor: '#00d4ff',
      weight: 2.8,
      opacity: 0.94,
      fillOpacity: 0.08,
      dashArray: null,
    },
    historical_border_2014: {
      color: '#ffffff',
      fillColor: '#ffffff',
      weight: 2.8,
      opacity: 0.92,
      fillOpacity: 0.02,
      dashArray: '6,6',
    },
    operational_sector: {
      color: '#00ff99',
      fillColor: '#00ff99',
      weight: 2.4,
      opacity: 0.86,
      fillOpacity: 0.05,
      dashArray: '6,4',
    },
    other_suriyak: {
      color: '#d1d5db',
      fillColor: '#d1d5db',
      weight: 2.2,
      opacity: 0.78,
      fillOpacity: 0.04,
      dashArray: '4,4',
    },
  };

  const selected = styles[category] || styles.other_suriyak;

  if (isLine) {
    return {
      color: selected.color,
      weight: selected.weight,
      opacity: selected.opacity,
      fillOpacity: 0,
      dashArray: selected.dashArray,
      lineCap: 'round',
      lineJoin: 'round',
    };
  }

  return {
    color: selected.color,
    weight: selected.weight,
    opacity: selected.opacity,
    fillColor: selected.fillColor,
    fillOpacity: selected.fillOpacity,
    dashArray: selected.dashArray,
  };
}

export function setSatelliteContrastMode(layerState, enabled) {
  if (!layerState) return;

  layerState.satelliteContrastEnabled = Boolean(enabled);

  if (layerState.occupiedLayer?.setStyle) {
    layerState.occupiedLayer.setStyle(getDeepStateOccupiedStyle(layerState));
  }

  if (layerState.frontlineLayer?.setStyle) {
    layerState.frontlineLayer.setStyle(getDeepStateFrontlineStyle(layerState));
  }

  if (layerState.lastSuriyakData) {
    renderSuriyakLayer(layerState, layerState.lastSuriyakData);
  }
}

function getSuriyakStyle(feature, layerState = null) {
  const historicalStyle = feature?.properties?.suriyak_history_display;
  if (feature?.properties?.suriyak_category === 'historical_frontline' &&
      historicalStyle && /^#[0-9a-f]{6}$/i.test(historicalStyle.color)) {
    return {
      color: historicalStyle.color,
      weight: isSatelliteContrastEnabled(layerState) ? 4.5 : 3.8,
      opacity: 0.96, fillOpacity: 0,
      dashArray: historicalStyle.dashArray,
      lineCap: 'round', lineJoin: 'round',
    };
  }
  if (isSatelliteContrastEnabled(layerState)) {
    return getSuriyakSatelliteStyle(feature);
  }
  const geometryType = feature?.geometry?.type || '';
  const color = getSuriyakColor(feature);
  const name = String(feature?.properties?.name || '').toLowerCase();
  const isFrontline = name.includes('frontline');
  const isDefenseLine = name.includes('defense') || name.includes('defence');

  if (geometryType.includes('LineString')) {
    return {
      color,
      weight: isFrontline ? 4 : 3,
      opacity: isFrontline ? 0.95 : 0.82,
      fillOpacity: 0,
      dashArray: isDefenseLine ? '8,6' : null,
      lineCap: 'round',
      lineJoin: 'round',
    };
  }

  return {
    color,
    weight: isFrontline ? 3 : 2,
    opacity: 0.78,
    fillColor: color,
    fillOpacity: 0.14,
    dashArray: isDefenseLine ? '8,6' : null,
  };
}

function buildSuriyakPopup(feature) {
  const props = feature?.properties || {};

  return `
    <b>Suriyak Maps comparison layer</b><br>
    <b>Name:</b> ${props.name || 'Unnamed feature'}<br>
    <b>Source:</b> ${props.source || 'Suriyak Maps'}<br>
    <b>Geometry:</b> ${feature?.geometry?.type || 'Unknown'}<br>
    <b>Style:</b> ${props.style_url || 'n/a'}<br>
    <b>Updated:</b> ${props.updated_at || 'n/a'}<br>
    <hr style="margin:6px 0;">
    <span style="color:#444;">Unofficial shadow layer generated from public Google My Maps KML. Use for comparison beside DeepState, not as sole ground truth.</span>
  `;
}

function buildPopupHtml(number, isGain, previousDate, currentDate, areaKm2, sectorName, nearestPlace) {
  return `
    <b>#${number} – ${isGain ? 'Russian territorial gain' : 'Ukrainian recapture'}</b><br>
    <b>Sector:</b> ${sectorName || 'Unknown sector'}<br>
    <b>Near:</b> ${nearestPlace || 'Unknown place'}<br>
    ${previousDate} → ${currentDate}<br>
    <b>Change:</b> ${areaKm2.toFixed(2)} km²
  `;
}

function rebuildFrontSectorLayer(layerState) {
  layerState.frontSectorLayer.clearLayers();

  const sectorPolygons = L.geoJSON(FRONT_SECTORS, {
    style: {
      color: '#555',
      weight: 1.5,
      opacity: 0.55,
      fillOpacity: 0,
      dashArray: '6,4',
    },
    onEachFeature: (feature, layer) => {
      layer.bindPopup(`<b>${feature.properties.name}</b>`);
    }
  });

  sectorPolygons.addTo(layerState.frontSectorLayer);

  FRONT_SECTORS.features.forEach((feature) => {
    const marker = L.marker(
      [feature.properties.labelLat, feature.properties.labelLng],
      { icon: createSectorLabelIcon(feature.properties.name) }
    );
    marker.addTo(layerState.frontSectorLayer);
  });
}

function getSavedOrDefaultLabelLatLng(layerState, item, currentDate, previousDate, side, number, baseLatLng) {
  const key = getDeltaItemKey(item, currentDate, previousDate, side, number);
  const saved = layerState.savedDeltaLabelPositions[key];

  if (saved && typeof saved.lat === 'number' && typeof saved.lng === 'number') {
    return L.latLng(saved.lat, saved.lng);
  }

  return getLabelLatLngFromBase(layerState.map, baseLatLng, side, number);
}

function rememberDeltaLabelPosition(layerState, key, latlng) {
  layerState.savedDeltaLabelPositions[key] = {
    lat: latlng.lat,
    lng: latlng.lng,
  };
  saveSavedJson(DELTA_LABEL_STORAGE_KEY, layerState.savedDeltaLabelPositions);
}

function clearSavedDeltaLabelPosition(layerState, key) {
  if (layerState.savedDeltaLabelPositions[key]) {
    delete layerState.savedDeltaLabelPositions[key];
    saveSavedJson(DELTA_LABEL_STORAGE_KEY, layerState.savedDeltaLabelPositions);
  }
}

function attachDragPersistence(layerState, { label, leader, baseLatLng, item, currentDate, previousDate, side, number }) {
  const key = getDeltaItemKey(item, currentDate, previousDate, side, number);

  label.on('drag', (event) => {
    const newLatLng = event.target.getLatLng();
    leader.setLatLngs([baseLatLng, newLatLng]);
  });

  label.on('dragend', (event) => {
    const newLatLng = event.target.getLatLng();
    rememberDeltaLabelPosition(layerState, key, newLatLng);
    leader.setLatLngs([baseLatLng, newLatLng]);
  });

  label.on('contextmenu', () => {
    clearSavedDeltaLabelPosition(layerState, key);
    const defaultLatLng = getLabelLatLngFromBase(layerState.map, baseLatLng, side, number);
    label.setLatLng(defaultLatLng);
    leader.setLatLngs([baseLatLng, defaultLatLng]);
  });
}

function rebuildDeltaDynamicLayout(layerState) {
  const map = layerState.map;
  if (!map || !layerState.lastDeltaPayload) return;

  layerState.deltaLayer.clearLayers();

  const { delta, currentDate, previousDate } = layerState.lastDeltaPayload;
  const items = delta.all || [];

  const gains = items.filter(item => item.type === 'gain');
  const losses = items.filter(item => item.type === 'loss');

  gains.forEach((item, idx) => {
    const number = idx + 1;
    const side = 'right';
    const baseLatLng = L.latLng(item.lat, item.lng);
    const labelLatLng = getSavedOrDefaultLabelLatLng(
      layerState, item, currentDate, previousDate, side, number, baseLatLng
    );

    const circle = L.circle(baseLatLng, {
      radius: item.radiusMeters,
      color: '#ff0000',
      fillColor: '#ff3b3b',
      fillOpacity: 0.24,
      weight: 3,
    }).addTo(layerState.deltaLayer);

    const centerNumberMarker = L.marker(baseLatLng, {
      icon: createNumberIcon(number, '#ff0000')
    }).addTo(layerState.deltaLayer);

    const leader = L.polyline([baseLatLng, labelLatLng], {
      color: getLeaderColor(true),
      weight: 2,
      opacity: 0.75,
      dashArray: '4,4',
    }).addTo(layerState.deltaLayer);

    const label = L.marker(labelLatLng, {
      interactive: true,
      draggable: true,
      icon: createLabelIcon({
        index: number,
        isGain: true,
        areaKm2: item.areaKm2,
        previousDate,
        currentDate,
        side,
        sectorName: item.sectorName,
        nearestPlace: item.nearestPlace,
      })
    }).addTo(layerState.deltaLayer);

    attachDragPersistence(layerState, {
      label,
      leader,
      baseLatLng,
      item,
      currentDate,
      previousDate,
      side,
      number,
    });

    const popupHtml = buildPopupHtml(
      number,
      true,
      previousDate,
      currentDate,
      item.areaKm2,
      item.sectorName,
      item.nearestPlace
    );

    circle.bindPopup(popupHtml);
    centerNumberMarker.bindPopup(popupHtml);
    leader.bindPopup(popupHtml);
    label.bindPopup(popupHtml);
  });

  losses.forEach((item, idx) => {
    const number = idx + 1;
    const side = 'left';
    const baseLatLng = L.latLng(item.lat, item.lng);
    const labelLatLng = getSavedOrDefaultLabelLatLng(
      layerState, item, currentDate, previousDate, side, number, baseLatLng
    );

    const circle = L.circle(baseLatLng, {
      radius: item.radiusMeters,
      color: '#004dff',
      fillColor: '#3b82ff',
      fillOpacity: 0.24,
      weight: 3,
    }).addTo(layerState.deltaLayer);

    const centerNumberMarker = L.marker(baseLatLng, {
      icon: createNumberIcon(number, '#004dff')
    }).addTo(layerState.deltaLayer);

    const leader = L.polyline([baseLatLng, labelLatLng], {
      color: getLeaderColor(false),
      weight: 2,
      opacity: 0.75,
      dashArray: '4,4',
    }).addTo(layerState.deltaLayer);

    const label = L.marker(labelLatLng, {
      interactive: true,
      draggable: true,
      icon: createLabelIcon({
        index: number,
        isGain: false,
        areaKm2: item.areaKm2,
        previousDate,
        currentDate,
        side,
        sectorName: item.sectorName,
        nearestPlace: item.nearestPlace,
      })
    }).addTo(layerState.deltaLayer);

    attachDragPersistence(layerState, {
      label,
      leader,
      baseLatLng,
      item,
      currentDate,
      previousDate,
      side,
      number,
    });

    const popupHtml = buildPopupHtml(
      number,
      false,
      previousDate,
      currentDate,
      item.areaKm2,
      item.sectorName,
      item.nearestPlace
    );

    circle.bindPopup(popupHtml);
    centerNumberMarker.bindPopup(popupHtml);
    leader.bindPopup(popupHtml);
    label.bindPopup(popupHtml);
  });
}

function getCategoryColor(category) {
  if (category === 'front') {
    return { stroke: '#cc5500', fill: '#ff7a00', box: '#ff8800' };
  }
  if (category === 'ukrainian_rear') {
    return { stroke: '#c99200', fill: '#ffd54a', box: '#e0a800' };
  }
  if (category === 'russian_rear') {
    return { stroke: '#8b1e3f', fill: '#d63384', box: '#b4235a' };
  }
  return { stroke: '#666666', fill: '#999999', box: '#777777' };
}

function angleBetween(start, end) {
  const dy = end.lat - start.lat;
  const dx = end.lng - start.lng;
  return Math.atan2(dy, dx) * (180 / Math.PI);
}

function offsetLatLng(map, lat, lng, dx, dy) {
  const p = map.latLngToContainerPoint([lat, lng]);
  const p2 = L.point(p.x + dx, p.y + dy);
  const ll = map.containerPointToLatLng(p2);
  return { lat: ll.lat, lng: ll.lng };
}

function buildSpreadOffsets(count, radius = 34) {
  const offsets = [];
  if (count <= 1) return [{ dx: 0, dy: 0 }];

  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
    offsets.push({
      dx: Math.cos(angle) * radius,
      dy: Math.sin(angle) * radius,
    });
  }
  return offsets;
}

function applyCollisionSpread(map, points, thresholdPx = 44, spreadRadius = 36) {
  if (!points.length) return [];

  const groups = [];
  const assigned = new Array(points.length).fill(false);

  for (let i = 0; i < points.length; i += 1) {
    if (assigned[i]) continue;

    const basePoint = map.latLngToContainerPoint([points[i].lat, points[i].lng]);
    const group = [i];
    assigned[i] = true;

    for (let j = i + 1; j < points.length; j += 1) {
      if (assigned[j]) continue;
      const comparePoint = map.latLngToContainerPoint([points[j].lat, points[j].lng]);
      const dist = basePoint.distanceTo(comparePoint);
      if (dist <= thresholdPx) {
        group.push(j);
        assigned[j] = true;
      }
    }

    groups.push(group);
  }

  const result = points.map(point => ({
    ...point,
    displayLat: point.lat,
    displayLng: point.lng,
    anchorLat: point.lat,
    anchorLng: point.lng,
  }));

  groups.forEach(group => {
    const offsets = buildSpreadOffsets(group.length, spreadRadius);
    group.forEach((pointIndex, offsetIndex) => {
      const original = points[pointIndex];
      const displaced = offsetLatLng(
        map,
        original.lat,
        original.lng,
        offsets[offsetIndex].dx,
        offsets[offsetIndex].dy
      );
      result[pointIndex].displayLat = displaced.lat;
      result[pointIndex].displayLng = displaced.lng;
    });
  });

  return result;
}

export function resetAllSavedDeltaLabels(layerState) {
  layerState.savedDeltaLabelPositions = {};
  saveSavedJson(DELTA_LABEL_STORAGE_KEY, layerState.savedDeltaLabelPositions);

  if (layerState.lastDeltaPayload) {
    rebuildDeltaDynamicLayout(layerState);
  }
}

export function replaceFrontlineLayer(layerState, data) {
  layerState.frontlineLayer.clearLayers();
  layerState.frontlineLayer.addData(data);
}

export function renderHistoricalDeltaLayer(layerState, features = [], selectedDays = 10) {
  if (!layerState.historicalDeltaLayer) return;

  layerState.historicalDeltaLayer.clearLayers();

  const safeFeatures = Array.isArray(features) ? features : [];

  safeFeatures.forEach((feature) => {
    const props = feature?.properties || {};
    const dayIndex = Number(props.day_index_from_latest || 0);
    const changeType = props.change_type || 'russian_gain';
    const color = getHistoricalDeltaColor(dayIndex, changeType);

    const isRecapture = changeType === 'ukrainian_recapture';

    const fillOpacity = Math.max(
      0.12,
      Math.min(0.42, 0.42 - dayIndex * (0.22 / Math.max(1, selectedDays)))
    );

    const outlineOpacity = Math.max(
      0.35,
      Math.min(0.95, 0.95 - dayIndex * (0.45 / Math.max(1, selectedDays)))
    );

    const polygon = L.geoJSON(feature, {
      style: {
        color,
        weight: dayIndex === 0 ? 3 : 2,
        opacity: outlineOpacity,
        fillColor: color,
        fillOpacity,
        dashArray: isRecapture ? '6,4' : null,
      },
    });

    polygon.bindPopup(`
      <b>${props.label || (isRecapture ? 'Ukrainian recapture' : 'Russian territorial gain')}</b><br>
      <b>Date:</b> ${props.previous_date || 'n/a'} → ${props.current_date || 'n/a'}<br>
      <b>Age:</b> ${dayIndex === 0 ? 'latest day' : `${dayIndex} day(s) from latest`}<br>
      <b>Area:</b> ${Number(props.area_km2 || 0).toFixed(2)} km²<br>
      <b>Type:</b> ${changeType}
    `);

    polygon.addTo(layerState.historicalDeltaLayer);
  });
}

export function renderAttackAxes(layerState, axes = []) {
  layerState.attackAxesLayer.clearLayers();
  if (!axes.length) return;

  const prepared = applyCollisionSpread(
    layerState.map,
    axes.map(axis => ({
      ...axis,
      lat: (axis.startLat + axis.endLat) / 2,
      lng: (axis.startLng + axis.endLng) / 2,
    })),
    56,
    44
  );

  prepared.forEach((axis, idx) => {
    const start = L.latLng(axis.startLat, axis.startLng);
    const end = L.latLng(axis.endLat, axis.endLng);
    const mid = L.latLng((axis.startLat + axis.endLat) / 2, (axis.startLng + axis.endLng) / 2);
    const color = axis.side === 'ru' ? '#c1121f' : '#0f766e';
    const dashArray = axis.side === 'ru' ? null : '8,6';

    const polyline = L.polyline([start, end], {
      color,
      weight: axis.weight || 5,
      opacity: 0.82,
      dashArray,
      lineCap: 'round',
    }).addTo(layerState.attackAxesLayer);

    const arrow = L.marker(end, {
      icon: createArrowHeadIcon(angleBetween(start, end), color)
    }).addTo(layerState.attackAxesLayer);

    const axisKey = getAxisKey(axis, idx);
    const saved = layerState.savedAxisLabelPositions[axisKey];

    const defaultLabelLatLng = L.latLng(axis.displayLat, axis.displayLng);
    const labelLatLng = saved ? L.latLng(saved.lat, saved.lng) : defaultLabelLatLng;

    const leader = L.polyline([mid, labelLatLng], {
      color,
      weight: 1.5,
      opacity: 0.55,
      dashArray: '4,4'
    }).addTo(layerState.attackAxesLayer);

    const label = L.marker(labelLatLng, {
      draggable: true,
      interactive: true,
      icon: createAxisLabelIcon(axis, color)
    }).addTo(layerState.attackAxesLayer);

    label.on('drag', (event) => {
      leader.setLatLngs([mid, event.target.getLatLng()]);
    });

    label.on('dragend', (event) => {
      const newLatLng = event.target.getLatLng();
      layerState.savedAxisLabelPositions[axisKey] = {
        lat: newLatLng.lat,
        lng: newLatLng.lng,
      };
      saveSavedJson(AXIS_LABEL_STORAGE_KEY, layerState.savedAxisLabelPositions);
      leader.setLatLngs([mid, newLatLng]);
    });

    label.on('contextmenu', () => {
      delete layerState.savedAxisLabelPositions[axisKey];
      saveSavedJson(AXIS_LABEL_STORAGE_KEY, layerState.savedAxisLabelPositions);
      label.setLatLng(defaultLabelLatLng);
      leader.setLatLngs([mid, defaultLabelLatLng]);
    });

    const popupHtml = `
      <b>${axis.label || `Axis ${idx + 1}`}</b><br>
      <b>Type:</b> ${axis.side === 'ru' ? 'Russian attack axis' : 'Ukrainian counter-axis'}<br>
      <b>Sector:</b> ${axis.sectorName || 'Unknown sector'}<br>
      <b>Near:</b> ${axis.nearestPlace || 'Unknown place'}<br>
      ${axis.note ? `<b>Note:</b> ${axis.note}` : ''}
    `;

    polyline.bindPopup(popupHtml);
    arrow.bindPopup(popupHtml);
    leader.bindPopup(popupHtml);
    label.bindPopup(popupHtml);
  });
}

export function renderBattleNodes(layerState, nodes = []) {
  layerState.battleNodesLayer.clearLayers();
  if (!nodes.length) return;

  const prepared = applyCollisionSpread(layerState.map, nodes, 52, 42);

  prepared.forEach((node, idx) => {
    const color =
      node.level === 'CRITICAL' ? '#7f1d1d' :
      node.level === 'HIGH' ? '#b91c1c' :
      node.level === 'MEDIUM' ? '#b45309' :
      '#166534';

    const realCenter = L.latLng(node.anchorLat, node.anchorLng);
    const displayCenter = L.latLng(node.displayLat, node.displayLng);

    const ring = L.circle(realCenter, {
      radius: node.radiusMeters || 16000,
      color,
      weight: 3,
      fillOpacity: 0,
      opacity: 0.85,
    }).addTo(layerState.battleNodesLayer);

    const leader = L.polyline([realCenter, displayCenter], {
      color,
      weight: 2,
      opacity: 0.65,
      dashArray: '4,4',
    }).addTo(layerState.battleNodesLayer);

    const marker = L.marker(displayCenter, {
      icon: createBattleNodeIcon(String(idx + 1), color)
    }).addTo(layerState.battleNodesLayer);

    const popupHtml = `
      <b>Battle node #${idx + 1}</b><br>
      <b>Level:</b> ${node.level}<br>
      <b>Sector:</b> ${node.sectorName || 'Unknown sector'}<br>
      <b>Near:</b> ${node.nearestPlace || 'Unknown place'}<br>
      <b>Reason:</b> ${node.reason || 'Combined activity'}<br>
      <b>Score:</b> ${Number(node.score || 0).toFixed(1)}
    `;

    ring.bindPopup(popupHtml);
    leader.bindPopup(popupHtml);
    marker.bindPopup(popupHtml);
  });
}

export function renderFirmsHotspotBox(layerState, summary) {
  layerState.firmsHotspotLayer.clearLayers();

  const zones = summary?.topThreeZones || [];
  if (!zones.length) return;

  zones.forEach((zone, idx) => {
    const colors = getCategoryColor(zone.category);
    const zoneKey = getFirmsZoneKey(zone, summary.windowDays);
    const saved = zoneKey ? layerState.savedFirmsBoxPositions[zoneKey] : null;

    const rectangle = L.rectangle(zone.bounds, {
      color: colors.box,
      weight: 2,
      fillOpacity: 0,
      dashArray: '8,6',
    }).addTo(layerState.firmsHotspotLayer);

    const centerLat = (zone.bounds[0][0] + zone.bounds[1][0]) / 2;
    const centerLng = (zone.bounds[0][1] + zone.bounds[1][1]) / 2;
    const centerLatLng = L.latLng(centerLat, centerLng);

    const centerPoint = layerState.map.latLngToContainerPoint(centerLatLng);
    const defaultPoint = L.point(centerPoint.x + 120, centerPoint.y - 90 - idx * 80);
    const defaultLabelLatLng = layerState.map.containerPointToLatLng(defaultPoint);

    const labelLatLng = saved ? L.latLng(saved.lat, saved.lng) : defaultLabelLatLng;

    const leader = L.polyline([centerLatLng, labelLatLng], {
      color: colors.box,
      weight: 2,
      opacity: 0.75,
      dashArray: '4,4',
    }).addTo(layerState.firmsHotspotLayer);

    const label = L.marker(labelLatLng, {
      draggable: true,
      interactive: true,
      icon: L.divIcon({
        className: '',
        html: `
          <div style="
            background: rgba(255,248,235,0.96);
            border: 2px solid ${colors.box};
            border-radius: 8px;
            padding: 6px 8px;
            font-size: 12px;
            line-height: 1.3;
            box-shadow: 0 2px 6px rgba(0,0,0,0.25);
            white-space: nowrap;
          ">
            <b>FIRMS zone #${idx + 1}</b><br>
            ${zone.categoryLabel}<br>
            ${zone.sectorName || 'Unknown sector'}<br>
            ${zone.nearestPlace || 'Unknown place'}<br>
            Hotspots: <b>${zone.count}</b>
          </div>
        `,
        iconSize: [245, 88],
        iconAnchor: [122, 44],
      })
    }).addTo(layerState.firmsHotspotLayer);

    if (zoneKey) {
      label.on('drag', (event) => {
        const newLatLng = event.target.getLatLng();
        leader.setLatLngs([centerLatLng, newLatLng]);
      });

      label.on('dragend', (event) => {
        const newLatLng = event.target.getLatLng();
        layerState.savedFirmsBoxPositions[zoneKey] = {
          lat: newLatLng.lat,
          lng: newLatLng.lng,
        };
        saveSavedJson(FIRMS_LABEL_STORAGE_KEY, layerState.savedFirmsBoxPositions);
        leader.setLatLngs([centerLatLng, newLatLng]);
      });

      label.on('contextmenu', () => {
        delete layerState.savedFirmsBoxPositions[zoneKey];
        saveSavedJson(FIRMS_LABEL_STORAGE_KEY, layerState.savedFirmsBoxPositions);
        label.setLatLng(defaultLabelLatLng);
        leader.setLatLngs([centerLatLng, defaultLabelLatLng]);
      });
    }

    const popupHtml = `
      <b>FIRMS zone #${idx + 1}</b><br>
      <b>Category:</b> ${zone.categoryLabel}<br>
      <b>Sector:</b> ${zone.sectorName || 'Unknown sector'}<br>
      <b>Near:</b> ${zone.nearestPlace || 'Unknown place'}<br>
      <b>Hotspots:</b> ${zone.count}<br>
      <b>Window:</b> ${summary.windowDays} days
    `;

    rectangle.bindPopup(popupHtml);
    leader.bindPopup(popupHtml);
    label.bindPopup(popupHtml);
  });
}

export function renderOsintHighlights(layerState, osintSummary) {
  layerState.osintHighlightLayer.clearLayers();

  const items = osintSummary?.topFive || [];
  if (!items.length) return;

  items.forEach((item, idx) => {
    const number = idx + 1;
    const color = getOsintColor(item.sourceType);
    const key = getOsintItemKey(item, number);

    const baseLatLng = L.latLng(item.lat, item.lng);
    const basePoint = layerState.map.latLngToContainerPoint(baseLatLng);
    const sideX = basePoint.x < layerState.map.getSize().x / 2 ? 110 : -270;
    const defaultPoint = L.point(basePoint.x + sideX, basePoint.y - 70 + idx * 18);
    const defaultLabelLatLng = layerState.map.containerPointToLatLng(defaultPoint);

    const saved = layerState.savedOsintBoxPositions[key];
    const labelLatLng = saved ? L.latLng(saved.lat, saved.lng) : defaultLabelLatLng;

    const marker = L.circleMarker(baseLatLng, {
      radius: 8,
      color,
      fillColor: color,
      fillOpacity: 0.9,
      weight: 2,
    }).addTo(layerState.osintHighlightLayer);

    const numberMarker = L.marker(baseLatLng, {
      icon: createNumberIcon(number, color)
    }).addTo(layerState.osintHighlightLayer);

    const leader = L.polyline([baseLatLng, labelLatLng], {
      color,
      weight: 2,
      opacity: 0.75,
      dashArray: '4,4',
    }).addTo(layerState.osintHighlightLayer);

    const label = L.marker(labelLatLng, {
      draggable: true,
      interactive: true,
      icon: createOsintBoxIcon(item, number, color)
    }).addTo(layerState.osintHighlightLayer);

    label.on('drag', (event) => {
      const newLatLng = event.target.getLatLng();
      leader.setLatLngs([baseLatLng, newLatLng]);
    });

    label.on('dragend', (event) => {
      const newLatLng = event.target.getLatLng();
      layerState.savedOsintBoxPositions[key] = {
        lat: newLatLng.lat,
        lng: newLatLng.lng,
      };
      saveSavedJson(OSINT_LABEL_STORAGE_KEY, layerState.savedOsintBoxPositions);
      leader.setLatLngs([baseLatLng, newLatLng]);
    });

    label.on('contextmenu', () => {
      delete layerState.savedOsintBoxPositions[key];
      saveSavedJson(OSINT_LABEL_STORAGE_KEY, layerState.savedOsintBoxPositions);
      label.setLatLng(defaultLabelLatLng);
      leader.setLatLngs([baseLatLng, defaultLabelLatLng]);
    });

    const categoryIcon = getOsintCategoryIcon(item.category);
    const popupHtml = `
      <b>${item.sourceType || 'OSINT'} #${number}</b><br>
      <b>Cluster title:</b> ${categoryIcon} ${item.title || 'Untitled'}<br>
      <b>Date:</b> ${item.date || 'Unknown'}<br>
      <b>Sector:</b> ${item.sectorName || 'Unknown sector'}<br>
      <b>Near:</b> ${item.nearestPlace || 'Unknown place'}<br>
      <b>Reports:</b> ${item.reportCount || 1}<br>
      <b>Top category:</b> ${categoryIcon} ${item.category || 'general military update'}<br>
      <b>Severity:</b> ${item.severity || 'LOW'}<br>
      <b>Latest:</b> ${item.latestTitle || item.title || 'Untitled'}<br>
      ${item.urls?.length ? item.urls.map((url, i) => `<div><a href="${url}" target="_blank" rel="noopener noreferrer">Open source ${i + 1}</a></div>`).join('') : ''}
    `;

    marker.bindPopup(popupHtml);
    numberMarker.bindPopup(popupHtml);
    leader.bindPopup(popupHtml);
    label.bindPopup(popupHtml);
  });
}

export function renderSuriyakLayer(layerState, data) {
  if (!layerState.suriyakLayer) return;

  layerState.lastSuriyakData = data;
  layerState.suriyakLayer.clearLayers();

  const features = Array.isArray(data?.features) ? data.features : [];
  if (!features.length) return;

  L.geoJSON(data, {
    interactive: false,
    bubblingMouseEvents: false,
    style: (feature) => getSuriyakStyle(feature, layerState),
    onEachFeature: (feature, layer) => {
      // Popup intentionally disabled in normal mode so OSINT tools,
      // distance measurement and object identification keep working.
      // A future "Suriyak information mode" can re-enable interaction.
    }
  }).addTo(layerState.suriyakLayer);
}

export function renderHeatmapLayer(layerState, points) {
  if (!layerState.heatmapLayer) return;

  const normalized = (points || [])
    .filter(point =>
      Number.isFinite(Number(point.lat)) &&
      Number.isFinite(Number(point.lng)) &&
      Number.isFinite(Number(point.weight))
    )
    .map(point => [
      Number(point.lat),
      Number(point.lng),
      Math.max(0.08, Math.min(1, Number(point.weight)))
    ]);

  layerState.heatmapLayer.setLatLngs(normalized);
}


function escapeDeepStrikeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function getDeepStrikeEventKey(item, index = 0) {
  if (item?.eventId) return String(item.eventId);
  if (item?.event_id) return String(item.event_id);

  const date = String(item?.date || 'nodate');
  const direction = String(item?.direction || 'unknown');
  const lat = Number(item?.lat ?? item?.latitude ?? 0).toFixed(5);
  const lng = Number(item?.lng ?? item?.longitude ?? 0).toFixed(5);

  return `${date}_${direction}_${lat}_${lng}_${index}`;
}

function getDeepStrikeDirectionColor(direction) {
  return String(direction || '').toUpperCase() === 'UA_RU'
    ? '#1565c0'
    : '#c1121f';
}

function getDeepStrikeDirectionLabel(direction, language = 'hu') {
  const isUaRu = String(direction || '').toUpperCase() === 'UA_RU';

  if (language === 'en') {
    return isUaRu ? 'Ukraine → Russia' : 'Russia → Ukraine';
  }

  return isUaRu ? 'Ukrajna → Oroszország' : 'Oroszország → Ukrajna';
}

function getDeepStrikeLocalizedValue(item, key, language = 'hu') {
  const suffix = language === 'en' ? 'En' : 'Hu';
  const snakeSuffix = language === 'en' ? '_en' : '_hu';

  const camel = item?.[`${key}${suffix}`];
  if (camel !== undefined && camel !== null && String(camel).trim()) {
    return String(camel).trim();
  }

  const snake = item?.[`${key}${snakeSuffix}`];
  if (snake !== undefined && snake !== null && String(snake).trim()) {
    return String(snake).trim();
  }

  const base = item?.[key];
  if (base !== undefined && base !== null) {
    return String(base).trim();
  }

  return '';
}

function getDeepStrikeLatLng(item) {
  const lat = Number(item?.lat ?? item?.latitude);
  const lng = Number(item?.lng ?? item?.longitude);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }

  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }

  return L.latLng(lat, lng);
}

function formatDeepStrikeDate(value, language = 'hu') {
  const raw = String(value || '').trim();
  if (!raw) return language === 'en' ? 'Unknown date' : 'Ismeretlen dátum';

  const parsed = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return raw;

  return new Intl.DateTimeFormat(
    language === 'en' ? 'en-GB' : 'hu-HU',
    {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: 'UTC'
    }
  ).format(parsed);
}

function ensureDeepStrikeUiState(layerState, eventKey, defaultLanguage = 'hu') {
  if (!layerState.deepStrikeUiState[eventKey]) {
    layerState.deepStrikeUiState[eventKey] = {
      language: defaultLanguage === 'en' ? 'en' : 'hu',
      expanded: false,
    };
  }

  return layerState.deepStrikeUiState[eventKey];
}

function createDeepStrikeLabelIcon(layerState, item, index, options = {}) {
  const eventKey = getDeepStrikeEventKey(item, index);
  const ui = ensureDeepStrikeUiState(
    layerState,
    eventKey,
    options.defaultLanguage || 'hu'
  );

  const language = ui.language;
  const color = getDeepStrikeDirectionColor(item.direction);
  const location =
    getDeepStrikeLocalizedValue(item, 'location', language) ||
    (language === 'en' ? 'Unknown location' : 'Ismeretlen helyszín');

  const strikeType =
    getDeepStrikeLocalizedValue(item, 'strikeType', language) ||
    getDeepStrikeLocalizedValue(item, 'strike_type', language) ||
    (language === 'en' ? 'Strike' : 'Támadás');

  const targetType =
    getDeepStrikeLocalizedValue(item, 'targetType', language) ||
    getDeepStrikeLocalizedValue(item, 'target_type', language) ||
    (language === 'en' ? 'Unknown target' : 'Ismeretlen célpont');

  const descriptionShort =
    getDeepStrikeLocalizedValue(item, 'descriptionShort', language) ||
    getDeepStrikeLocalizedValue(item, 'description_short', language) ||
    getDeepStrikeLocalizedValue(item, 'description', language) ||
    (language === 'en'
      ? 'No short description is available.'
      : 'Nem áll rendelkezésre rövid leírás.');

  const descriptionLong =
    getDeepStrikeLocalizedValue(item, 'descriptionLong', language) ||
    getDeepStrikeLocalizedValue(item, 'description_long', language) ||
    descriptionShort;

  const sourceUrl = String(item?.sourceUrl || item?.source_url || '').trim();
  const sourceText = language === 'en' ? 'Source' : 'Forrás';
  const detailsText = language === 'en' ? 'Details' : 'Részletek';
  const compactAction = ui.expanded ? '▲' : '▼';

  return L.divIcon({
    className: '',
    html: `
      <div
        class="deep-strike-card"
        data-deep-strike-key="${escapeDeepStrikeHtml(eventKey)}"
        style="
          width:220px;
          background:rgba(255,255,255,0.97);
          border:2px solid ${color};
          border-radius:9px;
          box-shadow:0 2px 9px rgba(0,0,0,0.26);
          color:#17202a;
          font-family:Inter,Arial,sans-serif;
          font-size:11px;
          line-height:1.32;
          overflow:hidden;
        "
      >
        <div style="
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:7px;
          padding:6px 7px 5px;
          background:${color}12;
          border-bottom:1px solid ${color}33;
        ">
          <div style="min-width:0;">
            <div style="font-weight:800;color:${color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${escapeDeepStrikeHtml(getDeepStrikeDirectionLabel(item.direction, language))}
            </div>
            <div style="font-size:9px;color:#596774;">
              ${escapeDeepStrikeHtml(formatDeepStrikeDate(item.date, language))}
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:3px;flex:0 0 auto;">
            <button
              type="button"
              data-ds-action="lang-hu"
              style="
                border:0;
                border-radius:4px;
                padding:2px 4px;
                background:${language === 'hu' ? color : '#edf1f4'};
                color:${language === 'hu' ? '#fff' : '#34495e'};
                font-size:9px;
                font-weight:800;
                cursor:pointer;
              "
            >HU</button>
            <button
              type="button"
              data-ds-action="lang-en"
              style="
                border:0;
                border-radius:4px;
                padding:2px 4px;
                background:${language === 'en' ? color : '#edf1f4'};
                color:${language === 'en' ? '#fff' : '#34495e'};
                font-size:9px;
                font-weight:800;
                cursor:pointer;
              "
            >EN</button>
          </div>
        </div>

        <div style="padding:6px 7px;">
          <div style="font-weight:800;font-size:12px;margin-bottom:3px;">
            ${escapeDeepStrikeHtml(location)}
          </div>

          <div style="color:#34495e;">
            <b>${escapeDeepStrikeHtml(strikeType)}</b>
            <span style="color:#8996a3;"> → </span>
            ${escapeDeepStrikeHtml(targetType)}
          </div>

          <div style="
            margin-top:5px;
            color:#465563;
            display:-webkit-box;
            -webkit-line-clamp:${ui.expanded ? 'unset' : '2'};
            -webkit-box-orient:vertical;
            overflow:${ui.expanded ? 'visible' : 'hidden'};
          ">
            ${escapeDeepStrikeHtml(ui.expanded ? descriptionLong : descriptionShort)}
          </div>

          ${
            ui.expanded && sourceUrl
              ? `
                <div style="margin-top:6px;">
                  <a
                    href="${escapeDeepStrikeHtml(sourceUrl)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-ds-action="source"
                    style="color:${color};font-weight:800;text-decoration:none;"
                  >${escapeDeepStrikeHtml(sourceText)} ↗</a>
                </div>
              `
              : ''
          }

          <button
            type="button"
            data-ds-action="expand"
            title="${escapeDeepStrikeHtml(detailsText)}"
            style="
              display:block;
              width:100%;
              margin-top:5px;
              padding:1px 4px;
              border:0;
              border-radius:4px;
              background:#f3f6f8;
              color:#52616f;
              font-size:10px;
              line-height:1.4;
              cursor:pointer;
            "
          >${compactAction}</button>
        </div>
      </div>
    `,
    iconSize: [220, ui.expanded ? 210 : 126],
    iconAnchor: [0, 63],
  });
}

function getDefaultDeepStrikeLabelLatLng(map, baseLatLng, index, direction) {
  const basePoint = map.latLngToContainerPoint(baseLatLng);
  const side = String(direction || '').toUpperCase() === 'UA_RU' ? 1 : -1;
  const row = index % 5;
  const x = 52 * side;
  const y = -60 + row * 28;
  const point = L.point(basePoint.x + x, basePoint.y + y);
  return map.containerPointToLatLng(point);
}

function bindDeepStrikeCardControls(layerState, label, item, index, options) {
  const element = label.getElement();
  if (!element) return;

  L.DomEvent.disableClickPropagation(element);
  L.DomEvent.disableScrollPropagation(element);

  const eventKey = getDeepStrikeEventKey(item, index);
  const ui = ensureDeepStrikeUiState(
    layerState,
    eventKey,
    options.defaultLanguage || 'hu'
  );

  const rebind = () => {
    label.setIcon(createDeepStrikeLabelIcon(layerState, item, index, options));
    window.setTimeout(() => {
      bindDeepStrikeCardControls(layerState, label, item, index, options);
    }, 0);
  };

  element.querySelectorAll('[data-ds-action]').forEach(control => {
    control.addEventListener('mousedown', event => {
      event.stopPropagation();
    });

    control.addEventListener('click', event => {
      const action = control.dataset.dsAction;

      if (action === 'source') {
        event.stopPropagation();
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      if (action === 'lang-hu') {
        ui.language = 'hu';
        rebind();
        return;
      }

      if (action === 'lang-en') {
        ui.language = 'en';
        rebind();
        return;
      }

      if (action === 'expand') {
        ui.expanded = !ui.expanded;
        rebind();
      }
    });
  });
}

function buildDeepStrikePopup(item, language = 'hu') {
  const color = getDeepStrikeDirectionColor(item.direction);
  const location =
    getDeepStrikeLocalizedValue(item, 'location', language) ||
    (language === 'en' ? 'Unknown location' : 'Ismeretlen helyszín');

  const region =
    getDeepStrikeLocalizedValue(item, 'region', language) ||
    (language === 'en' ? 'Unknown region' : 'Ismeretlen régió');

  const strikeType =
    getDeepStrikeLocalizedValue(item, 'strikeType', language) ||
    getDeepStrikeLocalizedValue(item, 'strike_type', language) ||
    (language === 'en' ? 'Strike' : 'Támadás');

  const targetType =
    getDeepStrikeLocalizedValue(item, 'targetType', language) ||
    getDeepStrikeLocalizedValue(item, 'target_type', language) ||
    (language === 'en' ? 'Unknown target' : 'Ismeretlen célpont');

  const description =
    getDeepStrikeLocalizedValue(item, 'descriptionLong', language) ||
    getDeepStrikeLocalizedValue(item, 'description_long', language) ||
    getDeepStrikeLocalizedValue(item, 'descriptionShort', language) ||
    getDeepStrikeLocalizedValue(item, 'description_short', language) ||
    getDeepStrikeLocalizedValue(item, 'description', language) ||
    '';

  const sourceUrl = String(item?.sourceUrl || item?.source_url || '').trim();

  return `
    <div style="min-width:230px;max-width:310px;">
      <div style="font-weight:800;color:${color};margin-bottom:4px;">
        ${escapeDeepStrikeHtml(getDeepStrikeDirectionLabel(item.direction, language))}
      </div>
      <div><b>${escapeDeepStrikeHtml(location)}</b></div>
      <div>${escapeDeepStrikeHtml(formatDeepStrikeDate(item.date, language))}</div>
      <div><b>${language === 'en' ? 'Region' : 'Régió'}:</b> ${escapeDeepStrikeHtml(region)}</div>
      <div><b>${language === 'en' ? 'Strike' : 'Támadás'}:</b> ${escapeDeepStrikeHtml(strikeType)}</div>
      <div><b>${language === 'en' ? 'Target' : 'Célpont'}:</b> ${escapeDeepStrikeHtml(targetType)}</div>
      ${description ? `<div style="margin-top:6px;">${escapeDeepStrikeHtml(description)}</div>` : ''}
      ${
        sourceUrl
          ? `<div style="margin-top:6px;"><a href="${escapeDeepStrikeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">${language === 'en' ? 'Source' : 'Forrás'} ↗</a></div>`
          : ''
      }
    </div>
  `;
}

function getSavedDeepStrikeLabelLatLng(layerState, eventKey, fallbackLatLng) {
  const saved = layerState.savedDeepStrikeLabelPositions[eventKey];

  if (
    saved &&
    Number.isFinite(Number(saved.lat)) &&
    Number.isFinite(Number(saved.lng))
  ) {
    return L.latLng(Number(saved.lat), Number(saved.lng));
  }

  return fallbackLatLng;
}

function rememberDeepStrikeLabelPosition(layerState, eventKey, latlng) {
  layerState.savedDeepStrikeLabelPositions[eventKey] = {
    lat: latlng.lat,
    lng: latlng.lng,
  };

  saveSavedJson(
    DEEP_STRIKE_LABEL_STORAGE_KEY,
    layerState.savedDeepStrikeLabelPositions
  );
}

function clearSavedDeepStrikeLabelPosition(layerState, eventKey) {
  delete layerState.savedDeepStrikeLabelPositions[eventKey];

  saveSavedJson(
    DEEP_STRIKE_LABEL_STORAGE_KEY,
    layerState.savedDeepStrikeLabelPositions
  );
}

export function renderDeepStrikesLayer(layerState, events = [], options = {}) {
  if (!layerState?.deepStrikesLayer || !layerState?.deepStrikeLabelsLayer) {
    return;
  }

  layerState.deepStrikesLayer.clearLayers();
  layerState.deepStrikeLabelsLayer.clearLayers();

  const showLabels = options.showLabels !== false;
  const defaultLanguage = options.defaultLanguage === 'en' ? 'en' : 'hu';

  const visibleEvents = (Array.isArray(events) ? events : [])
    .filter(item => {
      const latlng = getDeepStrikeLatLng(item);
      if (!latlng) return false;

      const direction = String(item?.direction || '').toUpperCase();
      if (options.showUaRu === false && direction === 'UA_RU') return false;
      if (options.showRuUa === false && direction === 'RU_UA') return false;

      const date = String(item?.date || '');
      if (options.startDate && date < options.startDate) return false;
      if (options.endDate && date > options.endDate) return false;

      return true;
    });

  visibleEvents.forEach((item, index) => {
    const baseLatLng = getDeepStrikeLatLng(item);
    if (!baseLatLng) return;

    const eventKey = getDeepStrikeEventKey(item, index);
    const color = getDeepStrikeDirectionColor(item.direction);

    const point = L.circleMarker(baseLatLng, {
      radius: 7,
      color: '#ffffff',
      weight: 2,
      fillColor: color,
      fillOpacity: 0.95,
      opacity: 1,
      bubblingMouseEvents: false,
    }).addTo(layerState.deepStrikesLayer);

    point.bindPopup(buildDeepStrikePopup(item, defaultLanguage));

    if (!showLabels) return;

    const defaultLabelLatLng = getDefaultDeepStrikeLabelLatLng(
      layerState.map,
      baseLatLng,
      index,
      item.direction
    );

    const labelLatLng = getSavedDeepStrikeLabelLatLng(
      layerState,
      eventKey,
      defaultLabelLatLng
    );

    const leader = L.polyline([baseLatLng, labelLatLng], {
      color,
      weight: 1.5,
      opacity: 0.62,
      dashArray: '4,4',
      interactive: false,
    }).addTo(layerState.deepStrikeLabelsLayer);

    const label = L.marker(labelLatLng, {
      draggable: true,
      interactive: true,
      keyboard: false,
      icon: createDeepStrikeLabelIcon(layerState, item, index, {
        defaultLanguage,
      }),
    }).addTo(layerState.deepStrikeLabelsLayer);

    label.on('add', () => {
      window.setTimeout(() => {
        bindDeepStrikeCardControls(
          layerState,
          label,
          item,
          index,
          { defaultLanguage }
        );
      }, 0);
    });

    label.on('drag', event => {
      leader.setLatLngs([baseLatLng, event.target.getLatLng()]);
    });

    label.on('dragend', event => {
      const newLatLng = event.target.getLatLng();
      rememberDeepStrikeLabelPosition(layerState, eventKey, newLatLng);
      leader.setLatLngs([baseLatLng, newLatLng]);
    });

    label.on('contextmenu', () => {
      clearSavedDeepStrikeLabelPosition(layerState, eventKey);
      label.setLatLng(defaultLabelLatLng);
      leader.setLatLngs([baseLatLng, defaultLabelLatLng]);
    });
  });

  layerState.lastDeepStrikePayload = {
    events: visibleEvents,
    options: {
      ...options,
      defaultLanguage,
    },
  };
}

export function resetAllSavedDeepStrikeLabels(layerState) {
  if (!layerState) return;

  layerState.savedDeepStrikeLabelPositions = {};
  saveSavedJson(
    DEEP_STRIKE_LABEL_STORAGE_KEY,
    layerState.savedDeepStrikeLabelPositions
  );

  if (layerState.lastDeepStrikePayload) {
    renderDeepStrikesLayer(
      layerState,
      layerState.lastDeepStrikePayload.events,
      layerState.lastDeepStrikePayload.options
    );
  }
}


export function createLayers(map) {
  const occupiedLayer = L.geoJSON(null, {
    style: () => getDeepStateOccupiedStyle(layerState)
  }).addTo(map);

  const frontlineLayer = L.geoJSON(null, {
    style: () => getDeepStateFrontlineStyle(layerState)
  }).addTo(map);

  const suriyakLayer = L.layerGroup();

  const deltaLayer = L.layerGroup().addTo(map);
  const historicalDeltaLayer = L.layerGroup().addTo(map);

  const borderLayer = L.geoJSON(null, {
    style: {
      color: '#34495e',
      weight: 2,
      fillOpacity: 0,
      opacity: 0.9,
      dashArray: '4,4'
    }
  }).addTo(map);

  const frontSectorLayer = L.layerGroup().addTo(map);
  const attackAxesLayer = L.layerGroup().addTo(map);
  const battleNodesLayer = L.layerGroup().addTo(map);
  const firmsLayer = L.layerGroup();
  const firmsHotspotLayer = L.layerGroup();
  const osintLayer = L.layerGroup();
  const osintHighlightLayer = L.layerGroup();
  const deepStrikesLayer = L.layerGroup();
  const deepStrikeLabelsLayer = L.layerGroup();
  const navalAttacksLayer = L.layerGroup();
  const navalAttackLabelsLayer = L.layerGroup();

  const heatmapLayer =
    typeof L.heatLayer === 'function'
      ? L.heatLayer([], {
          radius: 24,
          blur: 20,
          maxZoom: 9,
          minOpacity: 0.25
        })
      : null;

  const layerState = {
    map,
    occupiedLayer,
    frontlineLayer,
    suriyakLayer,
    deltaLayer,
    historicalDeltaLayer,
    borderLayer,
    frontSectorLayer,
    attackAxesLayer,
    battleNodesLayer,
    firmsLayer,
    firmsHotspotLayer,
    osintLayer,
    osintHighlightLayer,
    deepStrikesLayer,
    deepStrikeLabelsLayer,
    navalAttacksLayer,
    navalAttackLabelsLayer,
    heatmapLayer,
    satelliteContrastEnabled: false,
    lastSuriyakData: null,
    lastDeltaPayload: null,
    lastDeepStrikePayload: null,
    deepStrikeUiState: {},
    savedDeepStrikeLabelPositions: loadSavedJson(DEEP_STRIKE_LABEL_STORAGE_KEY),
    savedDeltaLabelPositions: loadSavedJson(DELTA_LABEL_STORAGE_KEY),
    savedFirmsBoxPositions: loadSavedJson(FIRMS_LABEL_STORAGE_KEY),
    savedOsintBoxPositions: loadSavedJson(OSINT_LABEL_STORAGE_KEY),
    savedAxisLabelPositions: loadSavedJson(AXIS_LABEL_STORAGE_KEY),
  };

  rebuildFrontSectorLayer(layerState);

  map.on('zoomend moveend resize', () => {
    if (layerState.lastDeltaPayload && map.hasLayer(layerState.deltaLayer)) {
      rebuildDeltaDynamicLayout(layerState);
    }
  });

  return layerState;
}

export function replaceOccupiedLayer(map, layerState, data) {
  layerState.occupiedLayer.clearLayers();
  layerState.occupiedLayer.addData(data);
}

export function replaceBorderLayer(map, layerState, data) {
  layerState.borderLayer.clearLayers();
  layerState.borderLayer.addData(data);
}

export function renderDeltaLayer(layerState, delta, currentDate, previousDate) {
  layerState.lastDeltaPayload = { delta, currentDate, previousDate };
  rebuildDeltaDynamicLayout(layerState);
}

export function renderFirmsLayer(layerState, points) {
  layerState.firmsLayer.clearLayers();

  points.forEach(point => {
    const colors = getCategoryColor(point.category);

    L.circleMarker([point.lat, point.lng], {
      radius: 5,
      color: colors.stroke,
      fillColor: colors.fill,
      fillOpacity: 0.75,
      weight: 1,
    }).bindPopup(`
      <b>FIRMS</b><br>
      <b>Category:</b> ${point.categoryLabel || 'Unknown'}<br>
      <b>Sector:</b> ${point.sectorName || 'Unknown sector'}<br>
      <b>Near:</b> ${point.nearestPlace || 'Unknown place'}<br>
      <b>Distance to front:</b> ${Number(point.distanceToFrontKm || 0).toFixed(1)} km<br>
      ${popupFromProps({
        acq_date: point.acq_date,
        acq_time: point.acq_time,
        confidence: point.confidence,
        frp: point.frp,
        source: point.source,
        satellite: point.satellite,
        daynight: point.daynight,
      })}
    `).addTo(layerState.firmsLayer);
  });
}

export function renderOsintLayer(layerState, points) {
  layerState.osintLayer.clearLayers();

  points.forEach(point => {
    const color = getOsintColor(point.sourceType);
    const categoryIcon = getOsintCategoryIcon(point.category);

    L.circleMarker([point.lat, point.lng], {
      radius: 5,
      color,
      fillColor: color,
      fillOpacity: 0.55,
      weight: 1,
    }).bindPopup(`
      <b>${point.sourceType || 'OSINT'}</b><br>
      <b>Title:</b> ${categoryIcon} ${point.title || 'Untitled'}<br>
      <b>Date:</b> ${point.date || 'Unknown'}<br>
      <b>Sector:</b> ${point.sectorName || 'Unknown sector'}<br>
      <b>Near:</b> ${point.nearestPlace || 'Unknown place'}<br>
      <b>Category:</b> ${categoryIcon} ${point.category || 'general military update'}<br>
      <b>Severity:</b> ${point.severity || 'LOW'}<br>
      ${point.url ? `<div><a href="${point.url}" target="_blank" rel="noopener noreferrer">Open source</a></div>` : ''}
    `).addTo(layerState.osintLayer);
  });
}



// Independent naval-attack layer. Coordinates are reference locations,
// not necessarily verified positions of the attacks.
function escapeNavalHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function navalShipIcon(military, approximate) {
  const color = military ? '#c62828' : '#ed8b23';
  const stroke = approximate ? '#ffffff' : '#263238';
  const dash = approximate ? 'stroke-dasharray="3 2"' : '';
  // Military and merchant vessels use different silhouettes.
  const silhouette = military
    ? '<path d="M5 19h30l-5 9H12zM15 19V12h11v7M19 12V7h3v5M10 19v-4h5"/>'
    : '<path d="M4 20h32l-6 9H11zM10 20v-7h7v7M18 20v-9h8v9M27 20v-6h5v6"/>';
  return L.divIcon({
    className: 'naval-ship-marker',
    iconSize: [42, 42],
    iconAnchor: [21, 21],
    popupAnchor: [0, -18],
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="42" height="42" viewBox="0 0 42 42" aria-hidden="true">
      <circle cx="21" cy="21" r="19" fill="${color}" fill-opacity="0.14" stroke="${color}" stroke-width="2" ${dash}/>
      <g transform="translate(1 2)" fill="${color}" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round">${silhouette}</g>
    </svg>`
  });
}

export function renderNavalAttacksLayer(layerState, events = [], options = {}) {
  const group = layerState.navalAttacksLayer;
  if (!group) return;
  group.clearLayers();
  const { startDate = null, endDate = null, vesselPurpose = '', confidence = '' } = options;
  for (const event of Array.isArray(events) ? events : []) {
    const lat = Number(event.lat ?? event.latitude);
    const lng = Number(event.lng ?? event.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;
    if (startDate && event.date < startDate) continue;
    if (endDate && event.date > endDate) continue;
    if (vesselPurpose && event.vesselPurpose !== vesselPurpose) continue;
    if (confidence && event.confidence !== confidence) continue;

    const military = event.vesselPurpose === 'Katonai';
    const approximate = event.coordinateIsApproximate !== false;
    const source = String(event.sourceUrl || '').trim();
    const safeSource = /^https?:\/\//i.test(source) ? escapeNavalHtml(source) : '';
    const row = (label, value) => value
      ? `<div><strong>${label}:</strong> ${escapeNavalHtml(value)}</div>` : '';
    const popup = `<div style="min-width:230px;max-width:320px;line-height:1.5">
      <strong style="font-size:15px">${escapeNavalHtml(event.shipName || 'Ismeretlen hajó')}</strong>
      ${row('Dátum', event.date)}
      ${row('Hajótípus', event.shipType)}
      ${row('Besorolás', event.vesselPurpose)}
      ${row('Flotta / kapcsolat', event.fleetClassification || event.russianConnection)}
      ${row('Helyszín', event.location)}
      ${row('Támadás', event.strikeType)}
      ${row('Elkövető', event.attribution)}
      ${row('Eredmény', event.outcome)}
      ${row('Bizonyosság', event.confidence)}
      ${row('Koordináta minősége', event.coordinateQuality)}
      ${event.notes ? row('Megjegyzés', event.notes) : ''}
      ${approximate ? '<div style="margin-top:6px;color:#9a5700"><strong>Figyelem:</strong> becsült/térségi referenciapont, nem igazolt támadási pozíció.</div>' : ''}
      ${safeSource ? `<div style="margin-top:8px"><a href="${safeSource}" target="_blank" rel="noopener noreferrer">Forrás megnyitása</a></div>` : ''}
    </div>`;
    L.marker([lat, lng], {
      icon: navalShipIcon(military, approximate),
      title: event.shipName || 'Hajó elleni támadás',
      riseOnHover: true
    }).bindPopup(popup, { maxWidth: 360 }).addTo(group);
  }
}

