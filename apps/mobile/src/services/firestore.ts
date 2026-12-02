import firestore from '@react-native-firebase/firestore';
import type { Crop, CropTask, Expense, Harvest, Field, DiagnosisRecord } from '../types';

function stripUndefined<T extends Record<string, any>>(obj: T): Record<string, any> {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      result[key] = value;
    }
  }
  return result;
}

function toDateValue(val: any, fallback = new Date()): Date {
  if (!val) return fallback;
  if (val instanceof Date) return isNaN(val.getTime()) ? fallback : val;
  if (typeof val?.toDate === 'function') {
    const d = val.toDate();
    return d instanceof Date && !isNaN(d.getTime()) ? d : fallback;
  }
  const parsed = new Date(val);
  return isNaN(parsed.getTime()) ? fallback : parsed;
}

function toTimestamp(val: Date | string | null | undefined) {
  if (!val) return null;
  const date = val instanceof Date ? val : new Date(val);
  if (isNaN(date.getTime())) return null;
  return firestore.Timestamp.fromDate(date);
}

function serializeCalendar(calendar?: CropTask[]) {
  if (!Array.isArray(calendar)) return [];
  return calendar.map((task) => ({
    taskName: task.taskName,
    startDate: toTimestamp(task.startDate) ?? firestore.Timestamp.fromDate(new Date()),
    endDate: toTimestamp(task.endDate) ?? firestore.Timestamp.fromDate(new Date()),
    isCompleted: Boolean(task.isCompleted),
  }));
}

// ── Crops ──────────────────────────────────────────────────────
export async function getCrops(userId: string): Promise<Crop[]> {
  const snap = await firestore()
    .collection('users')
    .doc(userId)
    .collection('crops')
    .orderBy('plantedDate', 'desc')
    .get();
  return snap.docs.map((d) => {
    const raw = d.data();
    return {
      id: d.id,
      ...raw,
      plantedDate: raw.plantedDate ? toDateValue(raw.plantedDate) : null,
      harvestDate: raw.harvestDate ? toDateValue(raw.harvestDate) : null,
      notes: raw.notes ?? null,
      region: raw.region ?? null,
      calendar: (raw.calendar ?? []).map((task: any) => ({
        ...task,
        startDate: toDateValue(task.startDate),
        endDate: toDateValue(task.endDate),
        isCompleted: Boolean(task.isCompleted),
      })),
    };
  }) as Crop[];
}

export async function addCrop(
  userId: string,
  data: Omit<Crop, 'id'>
): Promise<string> {
  const payload = stripUndefined({
    name: data.name,
    status: data.status,
    plantedDate: toTimestamp(data.plantedDate),
    harvestDate: toTimestamp(data.harvestDate),
    notes: data.notes ?? null,
    region: data.region ?? null,
    calendar: serializeCalendar(data.calendar),
  });
  const ref = await firestore()
    .collection('users')
    .doc(userId)
    .collection('crops')
    .add(payload);
  return ref.id;
}

export async function updateCrop(
  userId: string,
  cropId: string,
  data: Partial<Omit<Crop, 'id'>>
): Promise<void> {
  const updateData: Record<string, any> = stripUndefined({ ...data });
  if ('plantedDate' in data) {
    updateData.plantedDate = toTimestamp(data.plantedDate);
  }
  if ('harvestDate' in data) {
    updateData.harvestDate = toTimestamp(data.harvestDate);
  }
  if ('calendar' in data && data.calendar) {
    updateData.calendar = serializeCalendar(data.calendar);
  }
  await firestore()
    .collection('users')
    .doc(userId)
    .collection('crops')
    .doc(cropId)
    .update(updateData);
}

export async function deleteCrop(userId: string, cropId: string): Promise<void> {
  await firestore()
    .collection('users')
    .doc(userId)
    .collection('crops')
    .doc(cropId)
    .delete();
}

// ── Expenses ─────────────────────────────────────────────────
export async function getExpenses(userId: string): Promise<Expense[]> {
  const snap = await firestore()
    .collection('users')
    .doc(userId)
    .collection('expenses')
    .orderBy('date', 'desc')
    .get();
  return snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    date: d.data().date?.toDate() ?? new Date(),
  })) as Expense[];
}

export async function addExpense(
  userId: string,
  data: Omit<Expense, 'id'>
): Promise<string> {
  const payload = stripUndefined({
    ...data,
    date: firestore.Timestamp.fromDate(toDateValue(data.date)),
  });
  const ref = await firestore()
    .collection('users')
    .doc(userId)
    .collection('expenses')
    .add(payload);
  return ref.id;
}

export async function deleteExpense(
  userId: string,
  expenseId: string
): Promise<void> {
  await firestore()
    .collection('users')
    .doc(userId)
    .collection('expenses')
    .doc(expenseId)
    .delete();
}

export async function updateExpense(
  userId: string,
  expenseId: string,
  data: Partial<Omit<Expense, 'id'>>
): Promise<void> {
  const updateData = stripUndefined({ ...data });
  if (data.date) {
    updateData.date = firestore.Timestamp.fromDate(toDateValue(data.date));
  }
  await firestore()
    .collection('users')
    .doc(userId)
    .collection('expenses')
    .doc(expenseId)
    .update(updateData);
}


// ── Harvests ──────────────────────────────────────────────────
export async function getHarvests(userId: string): Promise<Harvest[]> {
  const snap = await firestore()
    .collection('users')
    .doc(userId)
    .collection('harvests')
    .orderBy('harvestDate', 'desc')
    .get();
  return snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    harvestDate: d.data().harvestDate?.toDate() ?? new Date(),
  })) as Harvest[];
}

export async function addHarvest(
  userId: string,
  data: Omit<Harvest, 'id'>
): Promise<string> {
  const payload = stripUndefined({
    ...data,
    harvestDate: firestore.Timestamp.fromDate(toDateValue(data.harvestDate)),
  });
  const ref = await firestore()
    .collection('users')
    .doc(userId)
    .collection('harvests')
    .add(payload);
  return ref.id;
}

export async function updateHarvest(
  userId: string,
  harvestId: string,
  data: Partial<Omit<Harvest, 'id'>>
): Promise<void> {
  const updateData = stripUndefined({ ...data });
  if (data.harvestDate) {
    updateData.harvestDate = firestore.Timestamp.fromDate(toDateValue(data.harvestDate));
  }
  await firestore()
    .collection('users')
    .doc(userId)
    .collection('harvests')
    .doc(harvestId)
    .update(updateData);
}

export async function deleteHarvest(
  userId: string,
  harvestId: string
): Promise<void> {
  await firestore()
    .collection('users')
    .doc(userId)
    .collection('harvests')
    .doc(harvestId)
    .delete();
}


// ── Fields ────────────────────────────────────────────────────
export async function getFields(userId: string): Promise<Field[]> {
  const snap = await firestore()
    .collection('users')
    .doc(userId)
    .collection('fields')
    .get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Field[];
}

export async function addField(
  userId: string,
  data: Omit<Field, 'id'>
): Promise<string> {
  const ref = await firestore()
    .collection('users')
    .doc(userId)
    .collection('fields')
    .add(stripUndefined(data));
  return ref.id;
}

export async function deleteField(
  userId: string,
  fieldId: string
): Promise<void> {
  await firestore()
    .collection('users')
    .doc(userId)
    .collection('fields')
    .doc(fieldId)
    .delete();
}

export async function updateField(
  userId: string,
  fieldId: string,
  data: Partial<Omit<Field, 'id'>>
): Promise<void> {
  await firestore()
    .collection('users')
    .doc(userId)
    .collection('fields')
    .doc(fieldId)
    .update(stripUndefined(data));
}


// ── Diagnosis Records ─────────────────────────────────────────
export async function getDiagnosisHistory(
  userId: string
): Promise<DiagnosisRecord[]> {
  const snap = await firestore()
    .collection('users')
    .doc(userId)
    .collection('diagnoses')
    .orderBy('timestamp', 'desc')
    .limit(50)
    .get();
  return snap.docs.map((d) => {
    const raw = d.data();
    return {
      id: d.id,
      ...raw,
      timestamp: toDateValue(raw.timestamp),
      geolocation: raw.geolocation ?? { latitude: 0, longitude: 0 },
    };
  }) as DiagnosisRecord[];
}

export async function addDiagnosisRecord(
  userId: string,
  data: Omit<DiagnosisRecord, 'id'>
): Promise<string> {
  const payload = stripUndefined({
    ...data,
    timestamp: firestore.Timestamp.fromDate(toDateValue(data.timestamp)),
  });
  const ref = await firestore()
    .collection('users')
    .doc(userId)
    .collection('diagnoses')
    .add(payload);
  return ref.id;
}
