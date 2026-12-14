import { Configuration, MeetingTypesApi } from "./generated";
const api = new MeetingTypesApi(new Configuration({ basePath: "" }));
export function listMeetingTypes(signal: AbortSignal) {
  return api.listMeetingTypes({ signal });
}
