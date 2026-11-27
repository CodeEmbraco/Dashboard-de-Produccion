export const getFormattedDate = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const SHIFT_HOURS = {
  '1': [6, 14, 8],
  '2': [14, 23, 9],
  '3': [23, 6, 7]
};

export const getCurrentShift = () => {
  const now = new Date();
  const totalMinutes = now.getHours() * 60 + now.getMinutes();
  // Turno 1 (D): 07:00 (420m) a 15:29 (929m)
  if (totalMinutes >= 420 && totalMinutes < 930) return '1';
  // Turno 2 (E): 15:30 (930m) a 23:29 (1409m)
  if (totalMinutes >= 930 && totalMinutes < 1410) return '2';
  // Turno 3 (F): 23:30 (1410m) a 06:59 (419m)
  return '3';
};

export const generateHourSlots = (shiftId) => {
  const shift = SHIFT_HOURS[shiftId];
  if (!shift) return [];

  const [start, , totalHours] = shift;
  const slots = [];
  let currentHour = start;
  for (let i = 0; i < totalHours; i++) {
    const nextHour = (currentHour + 1) % 24;
    const startStr = String(currentHour).padStart(2, '0') + ':00';
    const endStr = String(nextHour).padStart(2, '0') + ':00';
    slots.push(`${startStr}-${endStr}`);
    currentHour = nextHour;
  }
  return slots;
};

export const horaSlotFormatter = (hora) => {
  const siguienteHoraInt = hora === 23 ? 0 : hora + 1;
  const horaString = hora < 10 ? `0${hora}:00` : `${hora}:00`;
  const siguienteHoraString = siguienteHoraInt < 10 ? `0${siguienteHoraInt}:00` : `${siguienteHoraInt}:00`;
  return `${horaString} - ${siguienteHoraString}`;
};

export const getMetaPorHoraIndividual = (startHour, shiftId, metaBase) => {
  return metaBase;
};
