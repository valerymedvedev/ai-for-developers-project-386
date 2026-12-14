import "@typespec/http";

using TypeSpec.Http;

@service(#{ title: "Call Calendar" })
namespace CallCalendar;

model Health {
  status: "ok";
}

@tag("Health")
@get
@route("/api/health")
op health(): Health;

model Owner {
  name: string;
  timeZone: string;
}

model MeetingType {
  @minLength(1) @maxLength(64) @pattern("^[a-z0-9]+(-[a-z0-9]+)*$")
  id: string;
  @minLength(1) @maxLength(100)
  name: string;
  @maxLength(1000)
  description?: string;
  @minValue(15) @maxValue(120)
  durationMinutes: int32;
}

model MeetingTypesResponse {
  owner: Owner;
  meetingTypes: MeetingType[];
}

enum ErrorCode {
  VALIDATION_ERROR,
  MEETING_TYPE_ID_TAKEN,
  MEETING_TYPE_NOT_FOUND,
  INTERNAL_ERROR,
  SERVICE_UNAVAILABLE,
}

model FieldError {
  field: string;
  message: string;
}

model ApiError {
  code: ErrorCode;
  message: string;
  errors?: FieldError[];
}

@error
model Failure<Status extends int32> {
  @statusCode status: Status;
  @body error: ApiError;
}

@tag("MeetingTypes")
@get
@route("/api/meeting-types")
op listMeetingTypes(): MeetingTypesResponse | Failure<400> | Failure<500> | Failure<503>;

model CreateMeetingTypeRequest {
  ...MeetingType;
}

@tag("MeetingTypes")
@post
@route("/api/meeting-types")
op createMeetingType(@body input: CreateMeetingTypeRequest): {
  @statusCode status: 201;
  @body result: MeetingType;
} | Failure<400> | Failure<409> | Failure<500> | Failure<503>;

enum SlotStatus {
  AVAILABLE,
  BUSY,
  INSUFFICIENT_TIME,
}

enum InsufficientTimeReason {
  NEXT_BOOKING,
  END_OF_DAY,
}

model Slot {
  startAt: utcDateTime;
  status: SlotStatus;
  /** Present only for INSUFFICIENT_TIME. */
  reason?: InsufficientTimeReason;
}

model BusyInterval {
  startAt: utcDateTime;
  endAt: utcDateTime;
}

model AvailabilityDay {
  date: plainDate;
  @minValue(0) @maxValue(36)
  availableCount: int32;
  @minItems(36) @maxItems(36)
  slots: Slot[];
  busyIntervals: BusyInterval[];
}

model AvailabilityResponse {
  meetingTypeId: string;
  timeZone: string;
  @minValue(15) @maxValue(120)
  durationMinutes: int32;
  slotStepMinutes: 15;
  @minItems(14) @maxItems(14)
  days: AvailabilityDay[];
}

@tag("Availability")
@get
@route("/api/meeting-types/{id}/availability")
op getMeetingTypeAvailability(@path id: string): AvailabilityResponse | Failure<400> | Failure<404> | Failure<500> | Failure<503>;
