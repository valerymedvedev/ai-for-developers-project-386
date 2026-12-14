import { Injectable, Inject } from "@nestjs/common";
import { MeetingTypesApi } from "./generated/api";
import { MeetingTypesResponse, MeetingType } from "./generated/models";
import { withDatabase } from "./database";

export const databasePath = Symbol("databasePath");
export const owner = { name: "Александр Иванов", timeZone: "Europe/Moscow" };

@Injectable()
export class MeetingTypesService extends MeetingTypesApi {
  constructor(@Inject(databasePath) private readonly path: string) {
    super();
  }
  listMeetingTypes(): MeetingTypesResponse {
    return withDatabase(this.path, (db) => {
      const rows = db
        .prepare(`SELECT id,name,description,duration_minutes AS durationMinutes
 FROM meeting_types ORDER BY created_at,rowid`)
        .all();
      const meetingTypes = rows.map(({ id, name, durationMinutes, description }): MeetingType => ({
        id: String(id),
        name: String(name),
        durationMinutes: Number(durationMinutes),
        ...(description === null ? {} : { description: String(description) }),
      }));
      return { owner, meetingTypes };
    });
  }
}
