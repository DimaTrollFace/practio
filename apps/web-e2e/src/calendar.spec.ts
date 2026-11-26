import { randomBytes } from 'node:crypto';
import { expect, type Locator, type Page } from '@playwright/test';
import {
  deleteSeededPatient,
  deleteSeededUser,
  findAppointment,
  findPatientAppointmentIds,
  seedAppointment,
  seedPatient,
  seedUser,
  seedWorkingHours,
  type SeededPatient,
  type SeededUser,
} from '@practio/testing-db';
import { database, signedInTest as test } from './fixtures';

// An admin may book, move and set working hours.
test.use({ sessionRole: 'admin' });
// One worker in order, so the file costs one login (see session.spec.ts).
test.describe.configure({ mode: 'default' });

const DAY_MS = 24 * 60 * 60 * 1000;

// A day next week: every slot on it is still ahead, whatever the clinic's
// time zone and the time the suite runs.
const DATE = new Date(Date.now() + 7 * DAY_MS).toISOString().slice(0, 10);

interface CalendarData {
  anna: SeededUser;
  boris: SeededUser;
  patient: SeededPatient;
}

let data: CalendarData;

// Two nurses working 09:00–18:00 on `DATE`, and a patient. Only these two get
// columns (`e=` in the URL), so the employees of other test files stay out.
// Columns follow last names, and one tag keeps Anna's before Boris's.
test.beforeEach(async () => {
  const tag = randomBytes(4).toString('hex');
  const anna = await seedUser(database, {
    role: 'nurse',
    firstName: 'Anna',
    lastName: `Nurse${tag}A`,
  });
  const boris = await seedUser(database, {
    role: 'nurse',
    firstName: 'Boris',
    lastName: `Nurse${tag}B`,
  });
  const patient = await seedPatient(database, { lastName: `Patient${tag}` });

  for (const nurse of [anna, boris]) {
    await seedWorkingHours(database, {
      employeeId: nurse.id,
      date: DATE,
      startTime: '09:00',
      endTime: '18:00',
    });
  }

  data = { anna, boris, patient };
});

// The patient first: their appointments would block deleting the nurses.
test.afterEach(async () => {
  await deleteSeededPatient(database, { patientId: data.patient.id });
  await deleteSeededUser(database, data.anna.id);
  await deleteSeededUser(database, data.boris.id);
});

const columnId = (nurse: SeededUser) => `${DATE}:${nurse.id}`;

/** The cell of `nurse`'s column on `DATE` that starts at `time` (`HH:mm`). */
function cell(
  page: Page,
  { nurse, time }: { nurse: SeededUser; time: string },
) {
  const position = `[data-resource-id="${columnId(nurse)}"][data-start="${time}"]`;

  return page.getByTestId('calendar-cell').and(page.locator(position));
}

function appointmentCard(page: Page, appointmentId: string) {
  return page
    .getByTestId('calendar-appointment')
    .and(page.locator(`[data-appointment-id="${appointmentId}"]`));
}

/** `locator`'s box on screen; throws when it has none. */
async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('The element is not on screen');

  return box;
}

/**
 * Where `locator` sits from `anchor`, in whole pixels. Both scroll together,
 * so the offset holds while the calendar scrolls.
 */
async function offsetFrom({
  locator,
  anchor,
}: {
  locator: Locator;
  anchor: Locator;
}) {
  const box = await boxOf(locator);
  const anchorBox = await boxOf(anchor);
  const x = Math.round(box.x - anchorBox.x);
  const y = Math.round(box.y - anchorBox.y);

  return { x, y };
}

/** Opens the calendar on `DATE`'s week with only this test's two nurses. */
async function openCalendar(page: Page) {
  const { anna, boris } = data;

  await page.goto(`/calendar?w=${DATE}&e=${anna.id}&e=${boris.id}`);
  await expect(cell(page, { nurse: data.anna, time: '09:00' })).toBeVisible();
}

/**
 * Drags `card` so its top-left corner lands on `target`'s. The calendar drops
 * by the event's top edge and horizontal centre, so this picks `target`.
 * Keep both on screen together: a browser may drop mouse events outside the
 * window (Firefox does), and the drag would never end.
 */
async function drag(
  page: Page,
  { card, target }: { card: Locator; target: Locator },
) {
  await target.scrollIntoViewIfNeeded();
  await card.scrollIntoViewIfNeeded();
  const from = await boxOf(card);
  const to = await boxOf(target);

  const startX = from.x + from.width / 2;
  const startY = from.y + from.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  // A first small move starts the drag (the mouse sensor waits for 1px).
  await page.mouse.move(startX + 4, startY + 4, { steps: 2 });
  await page.mouse.move(startX + to.x - from.x, startY + to.y - from.y, {
    steps: 12,
  });
  await page.mouse.up();
}

test('books an appointment from a free cell', async ({ page }) => {
  await openCalendar(page);
  const { anna, patient } = data;

  await test.step('open the dialog from the cell', async () => {
    const free = cell(page, { nurse: anna, time: '09:00' });
    await free.hover();
    await free.getByTestId('calendar-cell-create').click();
    await expect(page.getByTestId('appointment-form-dialog')).toBeVisible();
  });

  await test.step('pick the patient and save', async () => {
    await page
      .getByTestId('appointment-patient')
      .locator('input')
      .fill(patient.lastName);
    await page.locator(`[data-option="${patient.id}"]`).click();
    await page.getByTestId('appointment-form-submit').click();
    await expect(page.getByTestId('appointment-form-dialog')).toHaveCount(0);
  });

  // The cell gave the employee, the day and the times.
  const findIds = () =>
    findPatientAppointmentIds(database, { patientId: patient.id });
  await expect.poll(findIds).toHaveLength(1);
  const [appointmentId] = await findIds();
  const stored = await findAppointment(database, { appointmentId });
  expect(stored).toMatchObject({
    employeeId: anna.id,
    date: DATE,
    startTime: '09:00',
    endTime: '09:30',
  });
  await expect(appointmentCard(page, appointmentId)).toBeVisible();
});

test('moves an appointment to another employee and time by dragging it', async ({
  page,
}) => {
  const { anna, boris, patient } = data;
  const appointmentId = await seedAppointment(database, {
    patientId: patient.id,
    employeeId: anna.id,
    date: DATE,
    startTime: '10:00',
    endTime: '10:30',
  });
  await openCalendar(page);

  await drag(page, {
    card: appointmentCard(page, appointmentId),
    target: cell(page, { nurse: boris, time: '11:00' }),
  });

  // Saved with its new employee and time, the length kept.
  await expect
    .poll(() => findAppointment(database, { appointmentId }))
    .toMatchObject({
      employeeId: boris.id,
      startTime: '11:00',
      endTime: '11:30',
    });
});

test('refuses a drop outside working hours', async ({ page }) => {
  const { anna, boris, patient } = data;
  const appointmentId = await seedAppointment(database, {
    patientId: patient.id,
    employeeId: anna.id,
    date: DATE,
    startTime: '10:00',
    endTime: '10:30',
  });
  await openCalendar(page);
  const card = appointmentCard(page, appointmentId);
  // The card's own cell: the card sits on it before and after.
  const ownCell = cell(page, { nurse: anna, time: '10:00' });
  const placing = { locator: card, anchor: ownCell };
  await card.scrollIntoViewIfNeeded();
  const before = await offsetFrom(placing);

  // Boris starts at 09:00. Near the card, so both stay on screen.
  await drag(page, {
    card,
    target: cell(page, { nurse: boris, time: '08:30' }),
  });

  // A refused drop sends nothing and the card goes back; an accepted one
  // would have moved it at once.
  await expect.poll(() => offsetFrom(placing)).toEqual(before);
  expect(await findAppointment(database, { appointmentId })).toMatchObject({
    employeeId: anna.id,
    startTime: '10:00',
  });
});

test('keeps the time of a cancelled appointment bookable', async ({ page }) => {
  const { anna, patient } = data;
  const appointmentId = await seedAppointment(database, {
    patientId: patient.id,
    employeeId: anna.id,
    date: DATE,
    startTime: '12:00',
    endTime: '12:30',
    status: 'cancelled',
  });
  await openCalendar(page);
  const slot = cell(page, { nurse: anna, time: '12:00' });
  const card = appointmentCard(page, appointmentId);
  await slot.scrollIntoViewIfNeeded();

  // The cancelled card keeps to the right half; the left half books the slot.
  const slotBox = await boxOf(slot);
  const cardBox = await boxOf(card);
  const slotMiddle = Math.round(slotBox.x + slotBox.width / 2);
  expect(Math.round(cardBox.x)).toBeGreaterThanOrEqual(slotMiddle - 1);

  await slot.hover({ position: { x: 10, y: 10 } });
  await slot
    .getByTestId('calendar-cell-create')
    .click({ position: { x: 10, y: 10 } });
  await expect(page.getByTestId('appointment-form-dialog')).toBeVisible();
});
