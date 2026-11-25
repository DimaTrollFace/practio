import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { dayjs } from '@practio/dates';
import { type FindOptionsSelect, In, type SelectQueryBuilder } from 'typeorm';
import { checkIsForeignKeyViolation } from '../../shared/database/postgres-errors';
import { escapeLikePattern } from '../../shared/escape-like-pattern';
import { normalizeEmail } from '../../shared/normalize-email';
import { ClinicSettingsService } from '../clinic-settings/clinic-settings.service';
import {
  CreatePatientInput,
  ListPatientsQuery,
  Patient,
  PATIENT_ERROR_CODES,
  PatientErrorCode,
  PatientSortField,
  PatientsCreatedOnDate,
  PatientsCreatedPeriod,
  PatientSource,
  PatientsPage,
  SearchPatientsSourceQuery,
  UpdatePatientInput,
} from './patient';
import { PatientOrmEntity } from './patient.orm-entity';

// The characters a phone may hold (the request DTO's rule). A search made only
// of these is also matched against the phones' digits.
const PHONE_SEARCH = /^[+0-9 ()-]+$/;

// Columns per sort field. Each list ends before the id tie-breaker.
const SORT_COLUMNS: Record<PatientSortField, string[]> = {
  name: ['patient.lastName', 'patient.firstName', 'patient.middleName'],
  dateOfBirth: ['patient.dateOfBirth'],
  createdAt: ['patient.createdAt'],
};

// The columns a PatientSource is built from.
const SOURCE_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  middleName: true,
  dateOfBirth: true,
  phone: true,
} satisfies FindOptionsSelect<PatientOrmEntity>;

@Injectable()
export class PatientsService {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>,
    private readonly clinicSettings: ClinicSettingsService,
  ) {}

  // Joins the caller's transaction when one is active.
  private get patients() {
    return this.txHost.tx.getRepository(PatientOrmEntity);
  }

  async create(input: CreatePatientInput): Promise<Patient> {
    await this.assertBornByToday(input.dateOfBirth);

    try {
      const row = await this.patients.save(
        this.patients.create(toColumns(input)),
      );
      return toPatient(row);
    } catch (error) {
      throw toUnknownGender(error);
    }
  }

  async get(id: string): Promise<Patient> {
    const row = await this.findRowOrThrow(id);

    return toPatient(row);
  }

  // For other modules: null instead of an HTTP error.
  async findById(id: string): Promise<Patient | null> {
    const row = await this.patients.findOneBy({ id });

    return row ? toPatient(row) : null;
  }

  // The patients that exist among the ids, in no particular order.
  async findByIds(ids: readonly string[]): Promise<Patient[]> {
    if (ids.length === 0) return [];

    const rows = await this.patients.findBy({ id: In([...ids]) });

    return rows.map(toPatient);
  }

  async update(id: string, input: UpdatePatientInput): Promise<Patient> {
    await this.assertBornByToday(input.dateOfBirth);
    const row = await this.findRowOrThrow(id);
    Object.assign(row, toColumns(input));

    try {
      const saved = await this.patients.save(row);

      return toPatient(saved);
    } catch (error) {
      throw toUnknownGender(error);
    }
  }

  // A hard delete. The appointments foreign key refuses it while the patient
  // has any.
  // TODO: decide what happens to medical records once they exist.
  async remove(id: string): Promise<void> {
    try {
      const result = await this.patients.delete({ id });
      if (!result.affected) throw new NotFoundException('Patient not found.');
    } catch (error) {
      if (!checkIsForeignKeyViolation(error)) throw error;

      throw new ConflictException('This patient has appointments.');
    }
  }

  async list(query: ListPatientsQuery): Promise<PatientsPage> {
    const { search, genderId, limit, offset, orderBy, order } = query;
    const direction = order === 'desc' ? 'DESC' : 'ASC';

    const builder = this.patients.createQueryBuilder('patient');

    applySearch(builder, search);

    if (genderId)
      builder.andWhere('patient.genderId = :genderId', { genderId });

    applyOrder({ builder, orderBy, direction });

    const [rows, total] = await builder
      .skip(offset)
      .take(limit)
      .getManyAndCount();

    return { items: rows.map(toPatient), total, limit, offset };
  }

  // Select options: the first patients matching the search, by name.
  async searchSource(
    query: SearchPatientsSourceQuery,
  ): Promise<PatientSource[]> {
    const builder = this.patients
      .createQueryBuilder('patient')
      .select(Object.keys(SOURCE_SELECT).map((column) => `patient.${column}`));

    applySearch(builder, query.search);
    applyOrder({ builder, orderBy: 'name', direction: 'ASC' });

    const rows = await builder.take(query.limit).getMany();

    return rows.map(toPatientSource);
  }

  // Select options for the ids that exist, in no particular order.
  async findSourceByIds(ids: readonly string[]): Promise<PatientSource[]> {
    if (ids.length === 0) return [];

    const rows = await this.patients.find({
      select: SOURCE_SELECT,
      where: { id: In([...ids]) },
    });

    return rows.map(toPatientSource);
  }

  // How many patients were added on each clinic calendar day of the period,
  // by date; days without any are left out.
  async countCreatedByDay({
    from,
    to,
  }: PatientsCreatedPeriod): Promise<PatientsCreatedOnDate[]> {
    const { timeZone } = await this.clinicSettings.get();
    const clinicDate = '(patient.createdAt AT TIME ZONE :timeZone)::date';
    const rows = await this.patients
      .createQueryBuilder('patient')
      .select(`to_char(${clinicDate}, 'YYYY-MM-DD')`, 'date')
      .addSelect('COUNT(*)', 'count')
      .where(`${clinicDate} BETWEEN :from AND :to`)
      .setParameters({ timeZone, from, to })
      .groupBy(clinicDate)
      .orderBy(clinicDate, 'ASC')
      .getRawMany<{ date: string; count: string }>();

    // Postgres sends a count as a string (bigint).
    return rows.map((row) => ({ date: row.date, count: Number(row.count) }));
  }

  // "Today" is the clinic's calendar day, so the limit moves at its midnight.
  private async assertBornByToday(dateOfBirth: string | null | undefined) {
    if (!dateOfBirth) return;

    const { timeZone } = await this.clinicSettings.get();
    const today = dayjs().tz(timeZone).format('YYYY-MM-DD');
    // Both are YYYY-MM-DD, so string order is date order.
    if (dateOfBirth > today)
      throw patientBadRequest(
        PATIENT_ERROR_CODES.dateOfBirthFuture,
        'Date of birth cannot be in the future.',
      );
  }

  private async findRowOrThrow(id: string): Promise<PatientOrmEntity> {
    const row = await this.patients.findOneBy({ id });
    if (!row) throw new NotFoundException('Patient not found.');

    return row;
  }
}

// Narrows the rows to those matching the search; no search keeps them all.
function applySearch(
  builder: SelectQueryBuilder<PatientOrmEntity>,
  search: string | undefined,
): void {
  if (!search) return;

  // A name matches in any of the orders people type it in. concat_ws
  // skips a missing middle name. The search arrives with its whitespace
  // collapsed (ListPatientsQueryDto, SearchPatientsSourceQueryDto).
  const conditions = [
    `concat_ws(' ', patient.last_name, patient.first_name, patient.middle_name) ILIKE :pattern`,
    `concat_ws(' ', patient.first_name, patient.middle_name, patient.last_name) ILIKE :pattern`,
    `(patient.first_name || ' ' || patient.last_name) ILIKE :pattern`,
    'patient.email ILIKE :pattern',
  ];
  const parameters: Record<string, string> = {
    pattern: `%${escapeLikePattern(search)}%`,
  };

  // Phones are stored as typed, so compare digits only: "0671234567"
  // finds "+380 67 123 4567".
  const digits = search.replace(/\D/g, '');
  if (PHONE_SEARCH.test(search) && digits) {
    conditions.push(
      `regexp_replace(patient.phone, '[^0-9]', '', 'g') LIKE :digits`,
    );
    parameters.digits = `%${digits}%`;
  }

  builder.andWhere(`(${conditions.join(' OR ')})`, parameters);
}

function applyOrder({
  builder,
  orderBy,
  direction,
}: {
  builder: SelectQueryBuilder<PatientOrmEntity>;
  orderBy: PatientSortField;
  direction: 'ASC' | 'DESC';
}): void {
  // Unknown values sort last in both directions.
  SORT_COLUMNS[orderBy].forEach((column, index) => {
    if (index === 0) {
      builder.orderBy(column, direction, 'NULLS LAST');
      return;
    }
    builder.addOrderBy(column, direction, 'NULLS LAST');
  });
  // Rows with equal sort values keep a fixed order across pages.
  builder.addOrderBy('patient.id', direction);
}

// The fields given, as they are stored. Undefined ones are left out, so an
// update keeps them.
function toColumns(input: UpdatePatientInput): Partial<PatientOrmEntity> {
  const { email, ...rest } = input;
  const columns: Partial<PatientOrmEntity> = { ...rest };
  if (email !== undefined) {
    columns.email = toStoredEmail(email);
  }

  return Object.fromEntries(
    Object.entries(columns).filter(([, value]) => value !== undefined),
  );
}

// null (or an empty string) clears the email as given.
function toStoredEmail(email: string | null): string | null {
  if (!email) return email;

  return normalizeEmail(email);
}

// The gender foreign key refused the row: no gender has that id.
function toUnknownGender(error: unknown): unknown {
  return checkIsForeignKeyViolation(error)
    ? patientBadRequest(PATIENT_ERROR_CODES.genderNotFound, 'Gender not found.')
    : error;
}

// Nest's usual 400 body plus `code`, which says which field is wrong.
function patientBadRequest(
  code: PatientErrorCode,
  message: string,
): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    error: 'Bad Request',
    message,
    code,
  });
}

function toPatient(row: PatientOrmEntity): Patient {
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    middleName: row.middleName,
    dateOfBirth: row.dateOfBirth,
    genderId: row.genderId,
    phone: row.phone,
    email: row.email,
    address: row.address,
    notes: row.notes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toPatientSource(row: PatientOrmEntity): PatientSource {
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    middleName: row.middleName,
    dateOfBirth: row.dateOfBirth,
    phone: row.phone,
  };
}
