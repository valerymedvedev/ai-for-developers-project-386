import {
  BadRequestException,
  ConflictException,
  Injectable,
  Inject,
  NotFoundException,
} from "@nestjs/common";
import { BookingsApi } from "./generated/api";
import { Booking, ApiError, CreateBookingRequest, MeetingTypeSummary } from "./generated/models";
import { type DatabaseSync } from "node:sqlite";
import { withDatabase } from "./database";
import { bookingWindow, localDate, step, minute } from "./calendar";
import { databasePath } from "./meeting-types.service";

@Injectable()
export class BookingsService extends BookingsApi {
  constructor(@Inject(databasePath) private readonly path: string) {
    super();
  }

  createBooking(key: string, input: CreateBookingRequest): Booking {
    // RFC 3339 allows leap seconds that Unix timestamps cannot represent.
    const start = Date.parse(input.startAt);
    if (!Number.isFinite(start)) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Некорректное время начала",
      } satisfies ApiError);
    }
    return withDatabase(this.path, (db) => {
      db.exec("BEGIN IMMEDIATE");
      try {
        const booking = confirmBooking(db, key.toLowerCase(), input, start);
        db.exec("COMMIT");
        return booking;
      } catch (error) {
        if (db.isTransaction) db.exec("ROLLBACK");
        throw error;
      }
    });
  }
}

function confirmBooking(
  db: DatabaseSync,
  key: string,
  input: CreateBookingRequest,
  start: number,
): Booking {
  const { meetingTypeId, guestName, guestEmail } = input;
  const previous = db
    .prepare(
      "SELECT id,meeting_type_id,start_at,end_at,guest_name,guest_email FROM bookings WHERE idempotency_key=?",
    )
    .get(key);
  if (
    previous &&
    (previous.meeting_type_id !== meetingTypeId ||
      previous.start_at !== start ||
      previous.guest_name !== guestName ||
      previous.guest_email !== guestEmail)
  ) {
    throw new ConflictException({
      code: "IDEMPOTENCY_KEY_REUSED",
      message: "Ключ уже использован с другими данными",
    } satisfies ApiError);
  }
  const meetingType = db
    .prepare("SELECT id,name,duration_minutes AS durationMinutes FROM meeting_types WHERE id=?")
    .get(meetingTypeId) as MeetingTypeSummary | undefined;
  if (!meetingType)
    throw new NotFoundException({
      code: "MEETING_TYPE_NOT_FOUND",
      message: "Тип встречи не найден",
    } satisfies ApiError);
  const details = { meetingType, startAt: new Date(start).toISOString(), guestName, guestEmail };
  if (previous)
    return {
      ...details,
      id: Number(previous.id),
      endAt: new Date(Number(previous.end_at)).toISOString(),
    };
  const now = Date.now();
  const date = localDate.format(start);
  const day = bookingWindow(now).find((day) => day.date === date);
  if (!day)
    throw new BadRequestException({
      code: "DATE_OUT_OF_RANGE",
      message: "Дата вне окна записи",
    } satisfies ApiError);
  const end = start + meetingType.durationMinutes * minute;
  if (start < day.open || (start - day.open) % step !== 0 || end > day.close)
    throw new BadRequestException({
      code: "INVALID_START_TIME",
      message: "Выберите другое время начала",
    } satisfies ApiError);
  if (
    db.prepare("SELECT 1 FROM bookings WHERE start_at < ? AND end_at > ? LIMIT 1").get(end, start)
  )
    throw new ConflictException({
      code: "SLOT_TAKEN",
      message: "Это время уже занято",
    } satisfies ApiError);
  const { lastInsertRowid } = db
    .prepare(`INSERT INTO bookings
      (meeting_type_id,start_at,end_at,guest_name,guest_email,idempotency_key,created_at)
      VALUES (?,?,?,?,?,?,?)`)
    .run(meetingTypeId, start, end, guestName, guestEmail, key, now);
  return { ...details, id: Number(lastInsertRowid), endAt: new Date(end).toISOString() };
}
